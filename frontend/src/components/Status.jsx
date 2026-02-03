import { useState, useEffect } from 'react';
import {
  vectorGatewayAPI,
  planServiceAPI,
  chunkerServiceAPI,
  embeddingServiceAPI,
} from '../api/client';

function Status() {
  const [services, setServices] = useState({
    vectorGateway: { status: 'unknown', data: null, error: null },
    planService: { status: 'unknown', data: null, error: null },
    chunkerService: { status: 'unknown', data: null, error: null },
    embeddingService: { status: 'unknown', data: null, error: null },
  });
  const [loading, setLoading] = useState(false);

  const checkService = async (name, healthCheck) => {
    try {
      const data = await healthCheck();
      return { status: 'healthy', data, error: null };
    } catch (err) {
      return {
        status: 'unhealthy',
        data: null,
        error: err.response?.data?.detail || err.message || 'Health check failed',
      };
    }
  };

  const checkAllServices = async () => {
    setLoading(true);
    const results = await Promise.all([
      checkService('vectorGateway', vectorGatewayAPI.health),
      checkService('planService', planServiceAPI.health),
      checkService('chunkerService', chunkerServiceAPI.health),
      checkService('embeddingService', embeddingServiceAPI.health),
    ]);

    setServices({
      vectorGateway: results[0],
      planService: results[1],
      chunkerService: results[2],
      embeddingService: results[3],
    });
    setLoading(false);
  };

  useEffect(() => {
    checkAllServices();
    // Auto-refresh every 30 seconds
    const interval = setInterval(checkAllServices, 30000);
    return () => clearInterval(interval);
  }, []);

  const ServiceCard = ({ name, service }) => {
    const statusColors = {
      healthy: 'bg-green-50 border-green-200',
      unhealthy: 'bg-red-50 border-red-200',
      unknown: 'bg-gray-50 border-gray-200',
    };

    const statusText = {
      healthy: 'Healthy',
      unhealthy: 'Unhealthy',
      unknown: 'Unknown',
    };

    const statusIcon = {
      healthy: '✓',
      unhealthy: '✗',
      unknown: '?',
    };

    return (
      <div className={`border rounded-lg p-4 ${statusColors[service.status]}`}>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${
              service.status === 'healthy' ? 'text-green-700' :
              service.status === 'unhealthy' ? 'text-red-700' :
              'text-gray-700'
            }`}>
              {statusText[service.status]}
            </span>
            <span className={`text-xl ${
              service.status === 'healthy' ? 'text-green-600' :
              service.status === 'unhealthy' ? 'text-red-600' :
              'text-gray-600'
            }`}>
              {statusIcon[service.status]}
            </span>
          </div>
        </div>

        {service.error && (
          <div className="mt-2 text-sm text-red-700">
            Error: {service.error}
          </div>
        )}

        {service.data && (
          <div className="mt-2 space-y-1">
            {Object.entries(service.data).map(([key, value]) => (
              <div key={key} className="text-sm text-gray-600">
                <span className="font-medium">{key}:</span>{' '}
                <span className="text-gray-900">
                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="px-4 py-6">
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Service Status</h2>
          <button
            onClick={checkAllServices}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Refresh'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ServiceCard name="Vector Gateway" service={services.vectorGateway} />
          <ServiceCard name="Plan Service" service={services.planService} />
          <ServiceCard name="Chunker Service" service={services.chunkerService} />
          <ServiceCard name="Embedding Service" service={services.embeddingService} />
        </div>

        <div className="mt-6 text-sm text-gray-500">
          Status is automatically refreshed every 30 seconds. Click "Refresh" to check immediately.
        </div>
      </div>
    </div>
  );
}

export default Status;

