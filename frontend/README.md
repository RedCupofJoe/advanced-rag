# Advanced RAG Frontend

A modern React frontend for the Advanced RAG pipeline, providing a GUI-driven demo of document ingestion, search, and collection management capabilities.

## Features

- **Document Ingestion**: Upload PDF documents and watch them go through the complete RAG pipeline:
  - PDF to Markdown conversion (via docling-serve)
  - LLM-generated chunking plan
  - Text chunking
  - Embedding and vector store insertion

- **RAG Search**: Query your ingested documents with:
  - Hybrid search (dense vectors + BM25)
  - Configurable top-k results
  - Context window for surrounding chunks
  - Metadata filters (file name, pattern, MIME type)
  - Reranking support

- **Collection Management**: 
  - List all collections
  - View collection statistics
  - See file names and MIME types

- **Service Status**: Monitor health of all microservices

## Prerequisites

- Node.js 18+ and npm/yarn
- Running Advanced RAG backend services (see main README)

## Installation

```bash
cd frontend
npm install
```

## Configuration

### Local Development

Create a `.env` file in the `frontend` directory:

```env
VITE_VECTOR_GATEWAY_URL=http://localhost:8005
VITE_PLAN_SERVICE_URL=http://localhost:8000
VITE_CHUNKER_SERVICE_URL=http://localhost:8080
VITE_EMBEDDING_SERVICE_URL=http://localhost:8002
VITE_DOCLING_URL=http://localhost:5001
VITE_AUTH_TOKEN=your-auth-token-if-needed
```

### OpenShift Deployment

For OpenShift deployments, service URLs are configured via ConfigMap. The frontend is built with these URLs baked in at build time.

1. **Update the ConfigMap** in `manifests/deployment.yaml` with your cluster domain:
   ```yaml
   data:
     vector-gateway-url: "https://vector-gateway-advanced-rag.apps.YOUR-CLUSTER-DOMAIN"
     plan-service-url: "https://plan-service-advanced-rag.apps.YOUR-CLUSTER-DOMAIN"
     # ... etc
   ```

2. **Or use the Makefile** to update after deployment:
   ```bash
   make update-config
   ```

The ConfigMap values are injected as environment variables during the container build process.

## Development

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Build for Production

### Local Build

```bash
npm run build
```

The built files will be in the `dist` directory, ready to be served by any static file server.

### OpenShift Deployment

The frontend is containerized and can be deployed to OpenShift using the provided manifests.

#### Prerequisites

- `oc` CLI logged into your OpenShift cluster
- `podman` or `docker` for building images
- Backend services already deployed (vector-gateway, plan-service, etc.)

#### Quick Deploy

```bash
# Build, push, and deploy in one command
make all

# Or step by step:
make build    # Build container image
make push     # Push to OpenShift registry
make deploy   # Deploy to cluster
```

#### Update Service URLs

Get service URLs from your cluster:

```bash
# Get all service URLs automatically
make get-urls

# Or interactive update
make update-config

# Or manually edit the ConfigMap
oc edit configmap rag-frontend-config -n advanced-rag
```

#### Get Frontend URL

```bash
make route
# Output: https://rag-frontend-advanced-rag.apps.your-cluster.com
```

#### Manual Deployment

```bash
# 1. Update ConfigMap in manifests/deployment.yaml with your cluster URLs
# 2. Build and push image
podman build --platform linux/amd64 -t rag-frontend:latest -f Containerfile .
REGISTRY=$(oc registry info)
podman tag rag-frontend:latest $REGISTRY/advanced-rag/rag-frontend:latest
podman push --tls-verify=false $REGISTRY/advanced-rag/rag-frontend:latest

# 3. Deploy
oc apply -f manifests/deployment.yaml -n advanced-rag
oc rollout status deployment/rag-frontend -n advanced-rag

# 4. Get route
oc get route rag-frontend -n advanced-rag
```

## Usage

### Document Ingestion

1. Navigate to the "Document Ingestion" page
2. Select a PDF file
3. Choose a collection (or use default)
4. Click "Ingest Document"
5. Watch the progress as the document goes through:
   - PDF conversion
   - Plan generation
   - Chunking
   - Embedding and storage

### Search

1. Navigate to the "Search" page
2. Enter your query
3. Configure:
   - Collection to search
   - Number of results (top-k)
   - Context window for surrounding chunks
   - Optional metadata filters
4. Click "Search"
5. View results with scores, metadata, and surrounding context

### Collections

1. Navigate to the "Collections" page
2. View all available collections
3. Click on a collection to see:
   - Total document count
   - List of files
   - MIME types

### Service Status

1. Navigate to the "Service Status" page
2. View health status of all services
3. Status auto-refreshes every 30 seconds

## Architecture

- **React 18** with functional components and hooks
- **React Router** for navigation
- **Axios** for HTTP requests
- **Tailwind CSS** for styling
- **Vite** for build tooling

## Project Structure

```
frontend/
├── src/
│   ├── api/
│   │   └── client.js          # API client for all services
│   ├── components/
│   │   ├── Search.jsx         # Search interface
│   │   ├── Ingestion.jsx      # Document ingestion
│   │   ├── Collections.jsx    # Collection management
│   │   └── Status.jsx         # Service health status
│   ├── config.js              # Configuration
│   ├── App.jsx                # Main app with routing
│   ├── main.jsx               # Entry point
│   └── index.css              # Global styles
├── index.html
├── package.json
├── vite.config.js
└── tailwind.config.js
```

## Troubleshooting

### CORS Issues

In OpenShift, CORS should be handled by the backend services. If you encounter CORS errors:

1. **Verify backend services allow CORS** - The frontend will be accessed via OpenShift Route
2. **Check service URLs** - Ensure ConfigMap has correct cluster domain
3. **For local development** - Use the proxy in `vite.config.js` (configured for `/api`)

### OpenShift Deployment Issues

**Image build fails:**
- Ensure you're building for `linux/amd64` platform
- Check that all dependencies are in `package.json`

**ConfigMap not working:**
- Environment variables are baked into the build at container build time
- Rebuild the image after updating ConfigMap values
- Or use a runtime config approach (see below)

**Services not accessible:**
- Verify backend services are deployed and have Routes
- Check that Routes are in the same namespace or cross-namespace access is configured
- Verify ConfigMap URLs match actual Route hostnames

**Runtime Configuration (Alternative):**

If you need to change URLs without rebuilding, you can use a runtime config approach:

1. Create a `config.js` file served by nginx
2. Load it in the React app at runtime
3. Update the ConfigMap and restart pods (no rebuild needed)

This requires modifying the nginx config and adding a config endpoint.

### Service Connection Errors

- Verify all services are running
- Check service URLs in `.env` file
- Ensure services are accessible from your browser
- Check browser console for detailed error messages

### Authentication

If your services require authentication, set `VITE_AUTH_TOKEN` in your `.env` file. The token will be sent as both `Authorization: Bearer <token>` and `X-API-Key: <token>` headers.

## License

MIT License - see main project LICENSE file

