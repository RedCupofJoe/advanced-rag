import { useState, useEffect } from 'react';
import { vectorGatewayAPI } from '../api/client';

function Collections() {
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await vectorGatewayAPI.listCollections();
      setCollections(data.collections || []);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Failed to load collections');
      console.error('Failed to load collections:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCollectionStats = async (collectionName) => {
    try {
      setLoading(true);
      setError(null);
      const data = await vectorGatewayAPI.getCollectionStats(collectionName);
      setStats(data.stats);
      setSelectedCollection(collectionName);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Failed to load collection stats');
      console.error('Failed to load collection stats:', err);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 py-6">
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Collections</h2>
          <button
            onClick={loadCollections}
            disabled={loading}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Collections List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Available Collections ({collections.length})
            </h3>
            {loading && collections.length === 0 ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : collections.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No collections found. Ingest a document to create one.
              </div>
            ) : (
              <div className="space-y-2">
                {collections.map((collection) => (
                  <button
                    key={collection}
                    onClick={() => loadCollectionStats(collection)}
                    className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                      selectedCollection === collection
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium text-gray-900">{collection}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Collection Stats */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Collection Statistics</h3>
            {selectedCollection ? (
              stats ? (
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-2">Collection Name</div>
                    <div className="text-lg font-semibold text-gray-900">{stats.name}</div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-2">Total Documents</div>
                    <div className="text-2xl font-bold text-gray-900">{stats.row_count.toLocaleString()}</div>
                  </div>

                  {stats.file_names && stats.file_names.length > 0 && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm font-medium text-gray-700 mb-2">
                        Files ({stats.file_names.length})
                      </div>
                      <div className="space-y-1 max-h-64 overflow-y-auto">
                        {stats.file_names.map((fileName, idx) => (
                          <div key={idx} className="text-sm text-gray-600 bg-white px-2 py-1 rounded">
                            {fileName}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {stats.mime_types && stats.mime_types.length > 0 && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm font-medium text-gray-700 mb-2">
                        MIME Types ({stats.mime_types.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {stats.mime_types.map((mimeType, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                          >
                            {mimeType}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  {loading ? 'Loading stats...' : 'Failed to load stats'}
                </div>
              )
            ) : (
              <div className="text-center py-8 text-gray-500">
                Select a collection to view statistics
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Collections;

