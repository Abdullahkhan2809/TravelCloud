#!/usr/bin/env bash
# Phase 7: turn the Istio sidecars on or off for TravelCloud and APISIX, for the mesh on/off runs.
#   scripts/mesh.sh off   # plain HTTP between APISIX and the services, no Envoy anywhere
#   scripts/mesh.sh on    # back to the Phase 6 state (scripts/k8s-up.sh also restores it)
# istiod and the Istio policies stay installed; without sidecars nothing enforces them.
set -euo pipefail
k() { kubectl --context kind-travelcloud "$@"; }
case "${1:-}" in
  on)  ns_label=istio-injection=enabled; pod_label=true ;;
  off) ns_label=istio-injection-;        pod_label=false ;;
  *)   echo "usage: $0 on|off"; exit 2 ;;
esac

k label namespace travelcloud "$ns_label" --overwrite
# APISIX asks for its sidecar with a pod label (infrastructure/apisix/values.yaml); flip it in place.
k -n apisix patch deployment apisix --type merge \
  -p "{\"spec\":{\"template\":{\"metadata\":{\"labels\":{\"sidecar.istio.io/inject\":\"$pod_label\"}}}}}"
k -n travelcloud rollout restart deployment
for d in $(k -n travelcloud get deploy -o name); do k -n travelcloud rollout status "$d" --timeout=180s; done
k -n apisix rollout status deployment/apisix --timeout=180s

# Wait for the old pods to go, so every pod that is left is on the new setting.
want=$([ "$1" = on ] && echo yes || echo no)
for _ in $(seq 60); do
  pods=$(k get pods -n travelcloud -l 'app,app!=db-migrate' -o jsonpath='{range .items[*]}{.metadata.name} {.spec.initContainers[*].name} {.spec.containers[*].name}{"\n"}{end}'
         k get pods -n apisix -l app.kubernetes.io/name=apisix -o jsonpath='{range .items[*]}{.metadata.name} {.spec.initContainers[*].name} {.spec.containers[*].name}{"\n"}{end}')
  wrong=$(echo "$pods" | awk -v want="$want" '{has = / istio-proxy( |$)/ ? "yes" : "no"} has != want {print $1}')
  [ -z "$wrong" ] && { echo "mesh $1: $(echo "$pods" | wc -l) pods"; exit 0; }
  sleep 3
done
echo "FAIL: still on the old setting: $wrong"; exit 1
