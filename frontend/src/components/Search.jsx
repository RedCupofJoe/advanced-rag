import { useState, useEffect } from 'react';
import { vectorGatewayAPI } from '../api/client';

function Search() {
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState('');
  const [topK, setTopK] = useState(5);
  const [contextWindow, setContextWindow] = useState(0);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [collections, setCollections] = useState([]);
  const [filters, setFilters] = useState({
    file_name: '',
    file_pattern: '',
    mime_type: '',
  });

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

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const searchFilters = {};
      if (filters.file_name) searchFilters.file_name = filters.file_name;
      if (filters.file_pattern) searchFilters.file_pattern = filters.file_pattern;
      if (filters.mime_type) searchFilters.mime_type = filters.mime_type;

      const data = await vectorGatewayAPI.search(
        query,
        collection || undefined,
        topK,
        contextWindow,
        Object.keys(searchFilters).length > 0 ? searchFilters : null
      );
      setResults(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Search failed');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 py-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">RAG Search</h2>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <label htmlFor="query" className="block text-sm font-medium text-gray-700 mb-2">
              Search Query
            </label>
            <textarea
              id="query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter your search query..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="collection" className="block text-sm font-medium text-gray-700 mb-2">
                Collection
              </label>
              <select
                id="collection"
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Default</option>
                {collections.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="topK" className="block text-sm font-medium text-gray-700 mb-2">
                Top K Results
              </label>
              <input
                id="topK"
                type="number"
                min="1"
                max="100"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value) || 5)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="contextWindow" className="block text-sm font-medium text-gray-700 mb-2">
                Context Window
              </label>
              <input
                id="contextWindow"
                type="number"
                min="0"
                max="10"
                value={contextWindow}
                onChange={(e) => setContextWindow(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Filters (Optional)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="file_name" className="block text-sm font-medium text-gray-700 mb-2">
                  File Name
                </label>
                <input
                  id="file_name"
                  type="text"
                  value={filters.file_name}
                  onChange={(e) => setFilters({ ...filters, file_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Exact file name"
                />
              </div>
              <div>
                <label htmlFor="file_pattern" className="block text-sm font-medium text-gray-700 mb-2">
                  File Pattern
                </label>
                <input
                  id="file_pattern"
                  type="text"
                  value={filters.file_pattern}
                  onChange={(e) => setFilters({ ...filters, file_pattern: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., DMC-*"
                />
              </div>
              <div>
                <label htmlFor="mime_type" className="block text-sm font-medium text-gray-700 mb-2">
                  MIME Type
                </label>
                <input
                  id="mime_type"
                  type="text"
                  value={filters.mime_type}
                  onChange={(e) => setFilters({ ...filters, mime_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., application/pdf"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="mt-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Results ({results.count} found)
              </h3>
              <div className="text-sm text-gray-500">
                Backend: {results.backend} | Collection: {results.collection} | 
                Latency: {results.latency_ms}ms {results.reranked && '| Reranked'}
              </div>
            </div>

            <div className="space-y-4">
              {results.hits && results.hits.length > 0 ? (
                results.hits.map((hit, index) => (
                  <div key={hit.doc_id || index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium text-gray-900">#{index + 1}</span>
                          <span className="text-sm text-gray-500">
                            Score: {(hit.score * 100).toFixed(2)}%
                          </span>
                          {hit.metadata?.file_name && (
                            <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                              {hit.metadata.file_name}
                            </span>
                          )}
                        </div>
                        <p className="text-gray-700 whitespace-pre-wrap">{hit.text}</p>
                      </div>
                    </div>

                    {/* Metadata */}
                    {hit.metadata && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="text-xs text-gray-500 space-y-1">
                          {hit.metadata.chunk_index !== undefined && (
                            <div>Chunk Index: {hit.metadata.chunk_index}</div>
                          )}
                          {hit.metadata.page !== undefined && hit.metadata.page >= 0 && (
                            <div>Page: {hit.metadata.page}</div>
                          )}
                          {hit.metadata.section && (
                            <div>Section: {hit.metadata.section}</div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Surrounding Chunks */}
                    {hit.surrounding_chunks && hit.surrounding_chunks.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Surrounding Context ({hit.surrounding_chunks.length} chunks)
                        </h4>
                        <div className="space-y-2">
                          {hit.surrounding_chunks.map((chunk, idx) => (
                            <div key={idx} className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                              <span className="font-medium">Chunk {chunk.chunk_index}:</span>{' '}
                              {chunk.text.substring(0, 200)}
                              {chunk.text.length > 200 && '...'}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No results found
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Search;

