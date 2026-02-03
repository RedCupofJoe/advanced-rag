// Configuration for API endpoints
// In OpenShift, these are injected via ConfigMap/Secret as environment variables
// For local development, use .env file or defaults

// Helper to get service URL - handles both OpenShift Routes and local development
const getServiceUrl = (envVar, defaultUrl) => {
  // In OpenShift, Vite env vars are available at build time
  // For runtime config, we can also check window.__RAG_CONFIG__ if needed
  return import.meta.env[envVar] || window.__RAG_CONFIG__?.[envVar] || defaultUrl;
};

export const API_CONFIG = {
  // Base URLs for services
  // In OpenShift: Set via ConfigMap (VITE_* env vars are baked into build)
  // For local dev: Use .env file or defaults
  VECTOR_GATEWAY_URL: getServiceUrl('VITE_VECTOR_GATEWAY_URL', 'http://localhost:8005'),
  PLAN_SERVICE_URL: getServiceUrl('VITE_PLAN_SERVICE_URL', 'http://localhost:8000'),
  CHUNKER_SERVICE_URL: getServiceUrl('VITE_CHUNKER_SERVICE_URL', 'http://localhost:8080'),
  EMBEDDING_SERVICE_URL: getServiceUrl('VITE_EMBEDDING_SERVICE_URL', 'http://localhost:8002'),
  DOCLING_URL: getServiceUrl('VITE_DOCLING_URL', 'http://localhost:5001'),
  
  // Optional auth token (from Secret in OpenShift)
  AUTH_TOKEN: import.meta.env.VITE_AUTH_TOKEN || window.__RAG_CONFIG__?.VITE_AUTH_TOKEN || null,
}

