#!/usr/bin/env bash
# Phase 6 checks: sidecars, mTLS, v1/v2 subsets, the 90/10 canary and fault injection.
# Run scripts/k8s-up.sh first (it installs Istio and downloads istioctl into .tools/).
set -euo pipefail
cd "$(dirname "$0")/.."
GW=${GATEWAY_URL:-http://localhost:8080}
ISTIOCTL=.tools/istio-1.32.2/istioctl # same version as scripts/k8s-up.sh
k() { kubectl --context "${KUBE_CONTEXT:-kind-travelcloud}" "$@"; }
istioctl() { "$ISTIOCTL" --context "${KUBE_CONTEXT:-kind-travelcloud}" "$@"; }
step() { printf '\n== %s\n' "$1"; }
fail() { echo "FAIL: $1"; exit 1; }
apisix_pod() { k -n apisix get pod -l app.kubernetes.io/name=apisix --sort-by=.metadata.creationTimestamp -o jsonpath='{.items[-1:].metadata.name}'; }

step "1. istiod is ready and every app pod has an Envoy sidecar"
k -n istio-system rollout status deploy/istiod --timeout=120s
# A native sidecar (Kubernetes 1.29+) is listed under initContainers, a classic one under containers.
# Pods that are shutting down (deletionTimestamp set, e.g. the pre-Istio APISIX pod right after a
# rollout) are skipped.
sidecars() { k -n "$1" get pods "${@:2}" -o jsonpath='{range .items[*]}{.metadata.name}|{.metadata.deletionTimestamp}|{.spec.containers[*].name} {.spec.initContainers[*].name}{"\n"}{end}'; }
{ sidecars travelcloud -l 'app,app!=db-migrate'; sidecars apisix -l app.kubernetes.io/name=apisix; } | while IFS='|' read -r pod deleting names; do
  [ -n "$deleting" ] && { echo "skip     $pod (shutting down)"; continue; }
  case " $names " in *" istio-proxy "*) echo "sidecar  $pod" ;; *) fail "no istio-proxy in $pod" ;; esac
done

step "2. istioctl: proxies in sync, no configuration problems"
istioctl proxy-status
istioctl analyze -n travelcloud

step "3. mTLS is STRICT: mesh pods get through, a pod outside the mesh does not"
k -n travelcloud exec deploy/booking-service -- node -e '
  fetch("http://package-service:3002/health/ready").then((r) => { console.log("from booking-service (in mesh):", r.status); process.exit(r.ok ? 0 : 1); },
    (e) => { console.error(e.message); process.exit(1); });' || fail "in-mesh call failed"
# Plain HTTP from namespace default (no sidecar); the curl image is already on the node.
out=$(k -n default run mtls-probe --rm -i --restart=Never --image=curlimages/curl:8.11.1 --command -- \
  curl -s -m 5 -o /dev/null -w '%{http_code}\n' http://package-service.travelcloud:3002/health/ready 2>/dev/null || true)
code=$(printf '%s\n' "$out" | head -1)
echo "from outside the mesh (plain text): ${code:-none}"
[ "$code" = 000 ] || fail "plain-text call was answered ($code)"
istioctl x describe pod "$(k -n travelcloud get pod -l app=package-service,version=v1 -o jsonpath='{.items[0].metadata.name}')" -n travelcloud | grep -iE 'mtls|subset|VirtualService|DestinationRule' || true

step "4. v1 and v2 subsets select pods by their version label"
k -n travelcloud get pods -l app=package-service -L version
for v in v1 v2; do
  [ -n "$(k -n travelcloud get pods -l app=package-service,version=$v --field-selector=status.phase=Running -o name)" ] || fail "no running $v pod"
done

step "5. canary: about 90/10 through the gateway"
N=${CANARY_REQUESTS:-400} GW=$GW node -e '
  (async () => {
    const n = Number(process.env.N), count = {};
    for (let i = 0; i < n; i++) {
      const r = await fetch(`${process.env.GW}/api/v1/packages?limit=1`);
      await r.arrayBuffer();
      const v = r.status === 200 ? r.headers.get("x-app-version") ?? "none" : `status ${r.status}`;
      count[v] = (count[v] ?? 0) + 1;
    }
    const share = (count.v2 ?? 0) / n;
    console.log(`requests=${n}`, count, `v2 share=${(share * 100).toFixed(1)}%`);
    // 400 requests at 10%: 40 expected, standard deviation 6. 5-15% is about +-3.3 sigma.
    if ((count.v1 ?? 0) + (count.v2 ?? 0) !== n || share < 0.05 || share > 0.15) process.exit(1);
  })().catch((e) => { console.error(e.message); process.exit(1); });' || fail "canary split out of range"

step "6. fault injection (only for requests with an x-fault header)"
read -r code secs < <(curl -s -o /dev/null -w '%{http_code} %{time_total}\n' -H 'x-fault: delay' "$GW/api/v1/packages?limit=1")
echo "x-fault: delay -> $code after ${secs}s"
[ "$code" = 200 ] && awk "BEGIN{exit !($secs >= 3)}" || fail "expected 200 after at least 3s"
code=$(curl -s -o /dev/null -w '%{http_code}' -H 'x-fault: abort' "$GW/api/v1/packages?limit=1")
echo "x-fault: abort -> $code"; [ "$code" = 503 ] || fail "expected 503"
code=$(curl -s -o /dev/null -w '%{http_code}' "$GW/api/v1/packages?limit=1")
echo "no header      -> $code"; [ "$code" = 200 ] || fail "normal traffic affected"

step "7. resilience policy is programmed in the gateway's Envoy (package-service clusters)"
cfg=$(istioctl proxy-config cluster "$(apisix_pod)" -n apisix --fqdn package-service.travelcloud.svc.cluster.local -o json)
for key in '"outlierDetection"' '"circuitBreakers"' '"maxConnections": 100' '"consecutive5xx": 5'; do
  printf '%-28s %s cluster(s)\n' "$key" "$(grep -c "$key" <<<"$cfg" || true)"
  grep -q "$key" <<<"$cfg" || fail "$key missing"
done
istioctl proxy-config cluster "$(apisix_pod)" -n apisix --fqdn package-service.travelcloud.svc.cluster.local

printf '\nISTIO SMOKE OK\n'
