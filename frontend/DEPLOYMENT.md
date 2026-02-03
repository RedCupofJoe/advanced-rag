# OpenShift Deployment Guide

This guide walks you through deploying the React frontend to an OpenShift AI cluster.

## Prerequisites

- OpenShift cluster access with `oc` CLI configured
- Backend services already deployed (vector-gateway, plan-service, chunker-service, etc.)
- `podman` or `docker` for building container images

## Quick Start

```bash
cd frontend

# 1. Update ConfigMap with your cluster domain
# Edit manifests/deployment.yaml and update the ConfigMap URLs

# 2. Deploy everything
make all
```

## Step-by-Step Deployment

### 1. Update Service URLs

**Option A: Automatic (Recommended)**

Get service URLs automatically from your cluster:

```bash
make get-urls
```

This will output the URLs. Copy them into `manifests/deployment.yaml` ConfigMap section.

**Option B: Manual**

Edit `manifests/deployment.yaml` and update the ConfigMap with your OpenShift cluster domain:

```yaml
data:
  vector-gateway-url: "https://vector-gateway-advanced-rag.apps.YOUR-CLUSTER-DOMAIN"
  plan-service-url: "https://plan-service-advanced-rag.apps.YOUR-CLUSTER-DOMAIN"
  chunker-service-url: "https://chunker-service-advanced-rag.apps.YOUR-CLUSTER-DOMAIN"
  embedding-service-url: "https://embedding-service-advanced-rag.apps.YOUR-CLUSTER-DOMAIN"
  docling-url: "https://docling-serve-docling-serve.apps.YOUR-CLUSTER-DOMAIN"
```

To find your cluster domain manually:
```bash
oc get route vector-gateway -n advanced-rag -o jsonpath='{.spec.host}'
# Extract the domain part (everything after the service name)
```

### 2. Create ConfigMap and Secret (if not exists)

```bash
oc apply -f manifests/deployment.yaml -n advanced-rag
```

### 3. Update ConfigMap (if needed)

```bash
# Interactive update
make update-config

# Or manually
oc edit configmap rag-frontend-config -n advanced-rag
```

### 4. Build Container Image

The Makefile will automatically read URLs from the ConfigMap:

```bash
make build
```

Or manually with specific URLs:

```bash
podman build --platform linux/amd64 \
  --build-arg VITE_VECTOR_GATEWAY_URL="https://vector-gateway-advanced-rag.apps.YOUR-DOMAIN" \
  --build-arg VITE_PLAN_SERVICE_URL="https://plan-service-advanced-rag.apps.YOUR-DOMAIN" \
  --build-arg VITE_CHUNKER_SERVICE_URL="https://chunker-service-advanced-rag.apps.YOUR-DOMAIN" \
  --build-arg VITE_EMBEDDING_SERVICE_URL="https://embedding-service-advanced-rag.apps.YOUR-DOMAIN" \
  --build-arg VITE_DOCLING_URL="https://docling-serve-docling-serve.apps.YOUR-DOMAIN" \
  -t rag-frontend:latest -f Containerfile .
```

### 5. Push to OpenShift Registry

```bash
make push
```

Or manually:

```bash
REGISTRY=$(oc registry info)
podman tag rag-frontend:latest $REGISTRY/advanced-rag/rag-frontend:latest
podman push --tls-verify=false $REGISTRY/advanced-rag/rag-frontend:latest
```

### 6. Deploy to Cluster

```bash
make deploy
```

Or manually:

```bash
oc apply -f manifests/deployment.yaml -n advanced-rag
oc rollout status deployment/rag-frontend -n advanced-rag --timeout=120s
```

### 7. Get Frontend URL

```bash
make route
```

Or:

```bash
oc get route rag-frontend -n advanced-rag
```

## Updating Service URLs

If you need to change service URLs after deployment:

1. **Update ConfigMap:**
   ```bash
   oc patch configmap rag-frontend-config -n advanced-rag --type merge -p '{
     "data": {
       "vector-gateway-url": "https://new-url"
     }
   }'
   ```

2. **Rebuild and redeploy:**
   ```bash
   make all
   ```

## Troubleshooting

### Build fails with "ConfigMap not found"

Create the ConfigMap first:
```bash
oc apply -f manifests/deployment.yaml -n advanced-rag
```

### CORS errors

Ensure backend services allow requests from the frontend domain. The frontend will be at:
```
https://rag-frontend-advanced-rag.apps.YOUR-DOMAIN
```

Backend services should allow CORS from this origin.

### Image pull errors

Ensure you're logged into the OpenShift registry:
```bash
oc registry login
```

### Service URLs not working

1. Verify backend Routes exist:
   ```bash
   oc get routes -n advanced-rag
   ```

2. Test backend URLs directly:
   ```bash
   curl https://vector-gateway-advanced-rag.apps.YOUR-DOMAIN/healthz
   ```

3. Check ConfigMap values match actual Route hostnames:
   ```bash
   oc get configmap rag-frontend-config -n advanced-rag -o yaml
   ```

## Architecture Notes

- **Build-time configuration**: Service URLs are baked into the JavaScript bundle at build time
- **No runtime config**: To change URLs, you must rebuild the container image
- **Static serving**: Frontend is served as static files by nginx
- **Health checks**: `/healthz` endpoint for OpenShift health probes

## Scaling

To scale the frontend:

```bash
oc scale deployment rag-frontend --replicas=3 -n advanced-rag
```

The frontend is stateless and can be scaled horizontally.

