import axios from 'axios';
import { API_CONFIG } from '../config';

// Create axios instance with default config
const createClient = (baseURL) => {
  const client = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Add auth token if configured
  if (API_CONFIG.AUTH_TOKEN) {
    client.defaults.headers.common['Authorization'] = `Bearer ${API_CONFIG.AUTH_TOKEN}`;
    client.defaults.headers.common['X-API-Key'] = API_CONFIG.AUTH_TOKEN;
  }

  return client;
};

// API clients for each service
export const vectorGateway = createClient(API_CONFIG.VECTOR_GATEWAY_URL);
export const planService = createClient(API_CONFIG.PLAN_SERVICE_URL);
export const chunkerService = createClient(API_CONFIG.CHUNKER_SERVICE_URL);
export const embeddingService = createClient(API_CONFIG.EMBEDDING_SERVICE_URL);
export const doclingService = createClient(API_CONFIG.DOCLING_URL);

// Vector Gateway API
export const vectorGatewayAPI = {
  // Search
  search: async (query, collection, topK = 5, contextWindow = 0, filters = null) => {
    const response = await vectorGateway.post('/search', {
      query,
      collection,
      top_k: topK,
      context_window: contextWindow,
      filters,
    });
    return response.data;
  },

  // Upsert documents
  upsert: async (documents, collection) => {
    const response = await vectorGateway.post('/upsert', {
      documents,
      collection,
    });
    return response.data;
  },

  // List collections
  listCollections: async () => {
    const response = await vectorGateway.get('/collections');
    return response.data;
  },

  // Get collection stats
  getCollectionStats: async (collectionName) => {
    const response = await vectorGateway.get(`/collections/${collectionName}/stats`);
    return response.data;
  },

  // Health check
  health: async () => {
    const response = await vectorGateway.get('/healthz');
    return response.data;
  },
};

// Plan Service API
export const planServiceAPI = {
  generatePlan: async (text, meta = {}) => {
    const response = await planService.post('/plan', {
      text,
      meta,
    });
    return response.data;
  },

  health: async () => {
    const response = await planService.get('/healthz');
    return response.data;
  },
};

// Chunker Service API
export const chunkerServiceAPI = {
  chunk: async (text, plan, meta = {}) => {
    const response = await chunkerService.post('/chunk', {
      text,
      plan,
      meta,
    });
    return response.data;
  },

  health: async () => {
    const response = await chunkerService.get('/healthz');
    return response.data;
  },
};

// Embedding Service API
export const embeddingServiceAPI = {
  embed: async (texts, model = null) => {
    const response = await embeddingService.post('/embed', {
      texts,
      model,
    });
    return response.data;
  },

  health: async () => {
    const response = await embeddingService.get('/healthz');
    return response.data;
  },
};

// Docling Service API
export const doclingServiceAPI = {
  convertFile: async (file, toFormats = ['md']) => {
    const formData = new FormData();
    formData.append('files', file);
    formData.append('from_formats', 'pdf');
    formData.append('to_formats', toFormats.join(','));

    const response = await doclingService.post('/v1/convert/file/async', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getStatus: async (taskId) => {
    const response = await doclingService.get(`/v1/status/poll/${taskId}`);
    return response.data;
  },

  getResult: async (taskId) => {
    const response = await doclingService.get(`/v1/result/${taskId}`);
    return response.data;
  },
};

