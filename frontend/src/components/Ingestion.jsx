import { useState, useEffect } from 'react';
import {
  doclingServiceAPI,
  planServiceAPI,
  chunkerServiceAPI,
  vectorGatewayAPI,
} from '../api/client';

function Ingestion() {
  const [file, setFile] = useState(null);
  const [collection, setCollection] = useState('');
  const [collections, setCollections] = useState([]);
  const [status, setStatus] = useState('idle'); // idle, converting, planning, chunking, embedding, done
  const [progress, setProgress] = useState({
    step: '',
    message: '',
    data: null,
  });
  const [error, setError] = useState(null);
  const [plan, setPlan] = useState(null);
  const [chunks, setChunks] = useState(null);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      const data = await vectorGatewayAPI.listCollections();
      setCollections(data.collections || []);
      if (data.collections && data.collections.length > 0 && !collection) {
        setCollection(data.collections[0]);
      }
    } catch (err) {
      console.error('Failed to load collections:', err);
    }
  };

  const pollDoclingStatus = async (taskId, maxWait = 300000) => {
    const start = Date.now();
    while (Date.now() - start < maxWait) {
      try {
        const statusData = await doclingServiceAPI.getStatus(taskId);
        const taskStatus = statusData.task_status || statusData.status;

        if (taskStatus === 'success') {
          return await doclingServiceAPI.getResult(taskId);
        } else if (taskStatus === 'failure') {
          throw new Error('Document conversion failed');
        }
        // Wait before polling again
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (err) {
        if (err.message === 'Document conversion failed') {
          throw err;
        }
        // Continue polling on other errors
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
    throw new Error('Document conversion timed out');
  };

  const extractMarkdown = (result) => {
    if (typeof result === 'string') return result;
    if (result.md) return result.md;
    if (result.markdown) return result.markdown;
    if (result.content) return result.content;
    if (result.document?.md) return result.document.md;
    return JSON.stringify(result);
  };

  const handleIngest = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    setError(null);
    setStatus('converting');
    setProgress({ step: 'Converting', message: 'Converting PDF to Markdown...', data: null });
    setPlan(null);
    setChunks(null);

    try {
      // Step 1: Convert PDF to Markdown
      const convertResult = await doclingServiceAPI.convertFile(file, ['md']);
      const taskId = convertResult.task_id;
      setProgress({ step: 'Converting', message: `Task ID: ${taskId}. Polling for completion...`, data: null });

      const result = await pollDoclingStatus(taskId);
      const markdown = extractMarkdown(result);
      setProgress({ step: 'Converting', message: `Converted ${markdown.length} characters`, data: markdown });

      // Step 2: Generate chunking plan
      setStatus('planning');
      setProgress({ step: 'Planning', message: 'Generating chunking plan...', data: null });
      const sample = markdown.substring(0, 8000);
      const planData = await planServiceAPI.generatePlan(sample, {
        file_name: file.name,
        mime_type: file.type || 'application/pdf',
      });
      setPlan(planData.plan);
      setProgress({
        step: 'Planning',
        message: `Plan generated (${planData.latency_ms}ms)`,
        data: planData,
      });

      // Step 3: Chunk the text
      setStatus('chunking');
      setProgress({ step: 'Chunking', message: 'Chunking document...', data: null });
      const chunksData = await chunkerServiceAPI.chunk(markdown, planData.plan, {
        file_name: file.name,
        file_path: `/documents/${file.name}`,
      });
      setChunks(chunksData);
      setProgress({
        step: 'Chunking',
        message: `Created ${chunksData.length} chunks`,
        data: chunksData,
      });

      // Step 4: Embed and store
      setStatus('embedding');
      setProgress({ step: 'Embedding', message: 'Embedding and storing chunks...', data: null });

      const documents = chunksData.map((chunk, idx) => ({
        doc_id: chunk.chunk_id,
        text: chunk.text,
        metadata: {
          file_name: chunk.file_name || file.name,
          chunk_index: chunk.chunk_index !== undefined ? chunk.chunk_index : idx,
          created_at_ts: chunk.created_at ? new Date(chunk.created_at).getTime() / 1000 : Math.floor(Date.now() / 1000),
          page: chunk.page || -1,
          section: chunk.section || '',
          mime_type: file.type || 'application/pdf',
        },
      }));

      // Upsert in batches
      const batchSize = 50;
      let totalInserted = 0;
      for (let i = 0; i < documents.length; i += batchSize) {
        const batch = documents.slice(i, i + batchSize);
        const upsertResult = await vectorGatewayAPI.upsert(batch, collection || undefined);
        totalInserted += upsertResult.inserted;
        setProgress({
          step: 'Embedding',
          message: `Stored ${totalInserted}/${documents.length} chunks...`,
          data: { inserted: totalInserted, total: documents.length },
        });
      }

      setStatus('done');
      setProgress({
        step: 'Done',
        message: `Successfully ingested ${totalInserted} chunks into collection "${collection || 'default'}"`,
        data: { inserted: totalInserted, total: documents.length },
      });
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Ingestion failed');
      setStatus('idle');
      console.error('Ingestion error:', err);
    }
  };

  return (
    <div className="px-4 py-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Document Ingestion</h2>

        <form onSubmit={handleIngest} className="space-y-4">
          <div>
            <label htmlFor="file" className="block text-sm font-medium text-gray-700 mb-2">
              PDF Document
            </label>
            <input
              id="file"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {file && (
              <p className="mt-1 text-sm text-gray-500">
                Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>

          <div>
            <label htmlFor="collection" className="block text-sm font-medium text-gray-700 mb-2">
              Collection
            </label>
            <div className="flex gap-2">
              <select
                id="collection"
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Default Collection</option>
                {collections.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={loadCollections}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Refresh
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!file || status !== 'idle' && status !== 'done'}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'idle' && 'Ingest Document'}
            {status === 'converting' && 'Converting...'}
            {status === 'planning' && 'Planning...'}
            {status === 'chunking' && 'Chunking...'}
            {status === 'embedding' && 'Embedding...'}
            {status === 'done' && 'Ingest Another Document'}
          </button>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Progress */}
        {status !== 'idle' && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Progress</h3>
            <div className="space-y-4">
              {/* Progress Steps */}
              <div className="flex items-center space-x-4">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  status === 'converting' || status === 'planning' || status === 'chunking' || status === 'embedding' || status === 'done'
                    ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {status !== 'idle' && status !== 'converting' ? '✓' : '1'}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">Convert PDF to Markdown</div>
                  {progress.step === 'Converting' && (
                    <div className="text-sm text-gray-500">{progress.message}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  status === 'planning' || status === 'chunking' || status === 'embedding' || status === 'done'
                    ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {status !== 'idle' && status !== 'converting' && status !== 'planning' ? '✓' : '2'}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">Generate Chunking Plan</div>
                  {progress.step === 'Planning' && (
                    <div className="text-sm text-gray-500">{progress.message}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  status === 'chunking' || status === 'embedding' || status === 'done'
                    ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {status !== 'idle' && status !== 'converting' && status !== 'planning' && status !== 'chunking' ? '✓' : '3'}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">Chunk Document</div>
                  {progress.step === 'Chunking' && (
                    <div className="text-sm text-gray-500">{progress.message}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  status === 'embedding' || status === 'done'
                    ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {status === 'done' ? '✓' : '4'}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">Embed & Store</div>
                  {progress.step === 'Embedding' && (
                    <div className="text-sm text-gray-500">{progress.message}</div>
                  )}
                  {progress.step === 'Done' && (
                    <div className="text-sm text-green-600 font-medium">{progress.message}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Plan Details */}
            {plan && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Chunking Plan</h4>
                <pre className="text-xs text-gray-700 overflow-auto">
                  {JSON.stringify(plan, null, 2)}
                </pre>
              </div>
            )}

            {/* Chunks Preview */}
            {chunks && (
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">
                  Chunks Preview ({chunks.length} total)
                </h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {chunks.slice(0, 5).map((chunk, idx) => (
                    <div key={chunk.chunk_id || idx} className="p-3 bg-gray-50 rounded text-sm">
                      <div className="font-medium text-gray-700 mb-1">
                        Chunk {chunk.chunk_index !== undefined ? chunk.chunk_index : idx}
                      </div>
                      <div className="text-gray-600 text-xs">
                        {chunk.text.substring(0, 150)}
                        {chunk.text.length > 150 && '...'}
                      </div>
                    </div>
                  ))}
                  {chunks.length > 5 && (
                    <div className="text-xs text-gray-500 text-center py-2">
                      ... and {chunks.length - 5} more chunks
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Ingestion;

