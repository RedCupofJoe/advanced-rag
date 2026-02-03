#!/bin/bash
# Helper script to extract service URLs from OpenShift Routes

NAMESPACE=${1:-advanced-rag}
DOCLING_NAMESPACE=${2:-docling-serve}

echo "# Service URLs for OpenShift cluster"
echo "# Copy these to manifests/deployment.yaml ConfigMap"
echo ""

echo "vector-gateway-url: \"https://$(oc get route vector-gateway -n $NAMESPACE -o jsonpath='{.spec.host}' 2>/dev/null || echo 'UPDATE-ME')\""
echo "plan-service-url: \"https://$(oc get route plan-service -n $NAMESPACE -o jsonpath='{.spec.host}' 2>/dev/null || echo 'UPDATE-ME')\""
echo "chunker-service-url: \"https://$(oc get route chunker-service -n $NAMESPACE -o jsonpath='{.spec.host}' 2>/dev/null || echo 'UPDATE-ME')\""
echo "embedding-service-url: \"https://$(oc get route embedding-service -n $NAMESPACE -o jsonpath='{.spec.host}' 2>/dev/null || echo 'UPDATE-ME')\""
echo "docling-url: \"https://$(oc get route docling-serve -n $DOCLING_NAMESPACE -o jsonpath='{.spec.host}' 2>/dev/null || echo 'UPDATE-ME')\""

