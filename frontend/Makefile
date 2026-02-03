.PHONY: build push deploy all clean

# OpenShift registry and namespace
REGISTRY ?= $(shell oc registry info)
NAMESPACE ?= advanced-rag
IMAGE_NAME ?= rag-frontend
IMAGE_TAG ?= latest
IMAGE ?= $(REGISTRY)/$(NAMESPACE)/$(IMAGE_NAME):$(IMAGE_TAG)

# Build the container image
# For OpenShift, read URLs from ConfigMap and pass as build args
build:
	@echo "Building frontend container image..."
	@echo "Reading service URLs from ConfigMap..."
	@VECTOR_URL=$$(oc get configmap rag-frontend-config -n $(NAMESPACE) -o jsonpath='{.data.vector-gateway-url}' 2>/dev/null || echo ""); \
	PLAN_URL=$$(oc get configmap rag-frontend-config -n $(NAMESPACE) -o jsonpath='{.data.plan-service-url}' 2>/dev/null || echo ""); \
	CHUNKER_URL=$$(oc get configmap rag-frontend-config -n $(NAMESPACE) -o jsonpath='{.data.chunker-service-url}' 2>/dev/null || echo ""); \
	EMBEDDING_URL=$$(oc get configmap rag-frontend-config -n $(NAMESPACE) -o jsonpath='{.data.embedding-service-url}' 2>/dev/null || echo ""); \
	DOCLING_URL=$$(oc get configmap rag-frontend-config -n $(NAMESPACE) -o jsonpath='{.data.docling-url}' 2>/dev/null || echo ""); \
	AUTH_TOKEN=$$(oc get secret rag-frontend-secrets -n $(NAMESPACE) -o jsonpath='{.data.auth-token}' 2>/dev/null | base64 -d 2>/dev/null || echo ""); \
	podman build --platform linux/amd64 \
		--build-arg VITE_VECTOR_GATEWAY_URL="$$VECTOR_URL" \
		--build-arg VITE_PLAN_SERVICE_URL="$$PLAN_URL" \
		--build-arg VITE_CHUNKER_SERVICE_URL="$$CHUNKER_URL" \
		--build-arg VITE_EMBEDDING_SERVICE_URL="$$EMBEDDING_URL" \
		--build-arg VITE_DOCLING_URL="$$DOCLING_URL" \
		--build-arg VITE_AUTH_TOKEN="$$AUTH_TOKEN" \
		-t $(IMAGE_NAME):$(IMAGE_TAG) -f Containerfile .

# Push to OpenShift registry
push: build
	@echo "Pushing image to OpenShift registry..."
	podman tag $(IMAGE_NAME):$(IMAGE_TAG) $(IMAGE)
	podman push --tls-verify=false $(IMAGE)

# Deploy to OpenShift
deploy:
	@echo "Deploying frontend to OpenShift..."
	oc apply -f manifests/deployment.yaml -n $(NAMESPACE)
	oc rollout status deployment/rag-frontend -n $(NAMESPACE) --timeout=120s

# Full pipeline: build, push, deploy
all: push deploy

# Update ConfigMap with cluster URLs
update-config:
	@echo "Updating ConfigMap with cluster URLs..."
	@read -p "Enter your OpenShift cluster domain (e.g., apps.cluster-mqwwr.mqwwr.sandbox1259.opentlc.com): " CLUSTER_DOMAIN; \
	oc patch configmap rag-frontend-config -n $(NAMESPACE) --type merge -p "{\"data\":{\"vector-gateway-url\":\"https://vector-gateway-advanced-rag.$$CLUSTER_DOMAIN\",\"plan-service-url\":\"https://plan-service-advanced-rag.$$CLUSTER_DOMAIN\",\"chunker-service-url\":\"https://chunker-service-advanced-rag.$$CLUSTER_DOMAIN\",\"embedding-service-url\":\"https://embedding-service-advanced-rag.$$CLUSTER_DOMAIN\",\"docling-url\":\"https://docling-serve-docling-serve.$$CLUSTER_DOMAIN\"}}"

# Get the frontend route URL
route:
	@oc get route rag-frontend -n $(NAMESPACE) -o jsonpath='{.spec.host}' && echo

# Get all service URLs from cluster
get-urls:
	@./scripts/get-cluster-urls.sh $(NAMESPACE)

# Clean up
clean:
	@echo "Cleaning up..."
	oc delete deployment,service,route,configmap,secret rag-frontend -n $(NAMESPACE) --ignore-not-found=true

