#!/usr/bin/env bash
# Phase 5 checks: SkyWalking sees a booking end to end. Run scripts/k8s-up.sh first.
# Talks to OAP through a temporary port-forward on localhost:12800; the UI stays private.
set -euo pipefail
cd "$(dirname "$0")/.."
k() { kubectl --context "${KUBE_CONTEXT:-kind-travelcloud}" "$@"; }
step() { printf '\n== %s\n' "$1"; }

step "1. SkyWalking pods are Ready"
k -n observability wait --for=condition=Ready pod -l 'component in (oap,ui)' --timeout=120s >/dev/null
k -n observability get pods

step "2. trace, topology, errors and data checks (OAP GraphQL)"
# The test registers an agency through /api/v1/auth, which allows 20 requests a minute. Right after
# apisix-smoke.sh (whose last step uses that limit up) wait for the window to pass.
for _ in $(seq 1 35); do
  code=$(curl -s -m 5 -o /dev/null -w '%{http_code}' -X POST "${GATEWAY_URL:-http://localhost:8080}/api/v1/auth/login" -H 'Content-Type: application/json' -d '{}')
  [ "$code" != 429 ] && break; echo "login rate limit still active, waiting..."; sleep 2
done
k -n observability port-forward svc/skywalking-skywalking-helm-oap 12800:12800 >/dev/null & pf=$!
trap 'kill $pf 2>/dev/null' EXIT
for _ in $(seq 1 20); do curl -s -m 2 -o /dev/null http://localhost:12800/graphql && break; sleep 1; done
# Secret values to look for in the spans; read from the cluster, never printed.
app_secrets=$(k -n travelcloud get secret -o name | grep -m1 '/app-secrets-')
value() { k -n travelcloud get "$app_secrets" -o "jsonpath={.data.$1}" | base64 -d; }
SECRET_VALUES="$(value JWT_SECRET),$(value INTERNAL_API_KEY)" \
  OAP_URL=http://localhost:12800 GATEWAY_URL=${GATEWAY_URL:-http://localhost:8080} \
  node --test --test-concurrency=1 tests/observability/skywalking.test.mjs

step "3. trace ids in the logs"
k -n travelcloud logs deploy/booking-service --tail=300 | grep -v 'trace=-' | grep -m2 'trace=' || echo "(no booking-service log line with a trace id; it logs only startup and errors)"
k -n travelcloud logs deploy/notification-worker --tail=300 | grep -v 'trace=-' | grep -m2 'trace=' || echo "(no worker line with a trace id)"

printf '\nSKYWALKING SMOKE OK\n'
echo "UI: kubectl -n observability port-forward svc/skywalking-skywalking-helm-ui 8081:80, then http://localhost:8081"
echo "    user admin, password in infrastructure/skywalking/.env.ui. Screenshot the trace and topology for docs/evidence/phase-5/."
