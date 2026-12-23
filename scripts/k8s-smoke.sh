#!/usr/bin/env bash
# Smoke test for the kind deployment. Run scripts/k8s-up.sh first.
# Goes through http://localhost:8080 (APISIX) like a browser. Step 6 stops PostgreSQL for a few seconds.
set -euo pipefail
cd "$(dirname "$0")/.."
WEB=${WEB_URL:-http://localhost:8080}
k() { kubectl --context kind-travelcloud "$@"; }
app() { k -n travelcloud "$@"; }
sql() { k -n data exec postgres-0 -- psql -U travelcloud -d travelcloud -tAc "$1"; }
step() { printf '\n== %s\n' "$1"; }
fail() { echo "FAIL: $1"; exit 1; }
status() { curl -s -m 5 -o /dev/null -w '%{http_code}' "$1" || true; }
# "true" or "false": does the Service currently send traffic to the package-service pod?
endpoint_ready() { app get endpointslices -l kubernetes.io/service-name=package-service -o jsonpath='{.items[0].endpoints[0].conditions.ready}'; }

step "1. every pod is Ready"
app wait --for=condition=Ready pod -l 'app,app!=db-migrate' --timeout=60s >/dev/null || fail "app pods"
k -n data wait --for=condition=Ready pod -l app --timeout=60s >/dev/null || fail "data pods"
k -n data get pods; app get pods

step "2. only the APISIX gateway is reachable from outside the cluster"
exposed=$(k get svc -A -o jsonpath='{range .items[?(@.spec.type!="ClusterIP")]}{.metadata.name} {end}')
echo "exposed: $exposed"; [ "$exposed" = "apisix-gateway " ] || fail "unexpected exposed services"

step "3. pages and API respond"
for path in / /packages /login '/api/v1/packages?limit=1'; do
  code=$(status "$WEB$path"); echo "$code $path"; [ "$code" = 200 ] || fail "$path"
done

step "4. cluster DNS and service-to-service calls (from the booking pod)"
app exec deploy/booking-service -- node -e '
  const dns = require("node:dns/promises");
  (async () => {
    for (const h of ["package-service", "postgres.data", "redis.data"]) console.log(h, "->", (await dns.lookup(h)).address);
    const r = await fetch(process.env.PACKAGE_SERVICE_URL + "/health/ready");
    console.log("package-service", r.status);
    if (!r.ok) process.exit(1);
  })().catch((e) => { console.error(e.message); process.exit(1); });'

step "5. booking flow, tenant isolation and notifications"
since=$(sql "SELECT now()")
AGENCY_API=$WEB/api/v1 PACKAGE_API=$WEB/api/v1 BOOKING_API=$WEB/api/v1 \
  node --test tests/tenant-isolation/api.test.mjs
sent=0
for _ in $(seq 1 15); do
  # The worker creates its table when it first starts.
  sent=$(sql "SELECT count(*) FROM notifications.notification_logs WHERE status='SENT' AND created_at >= '$since'")
  [ "$sent" -gt 0 ] && break; sleep 2
done
echo "sent notifications since test start: $sent"; [ "$sent" -gt 0 ] || fail "no notification sent"

step "6. database outage: unready pod leaves the Service, data survives the new pod"
before=$(sql 'SELECT count(*) FROM public."Agency"')
uid=$(k -n data get pod postgres-0 -o jsonpath='{.metadata.uid}')
# The v1 pod's app container by name: since Phase 6 there is a v2 pod and an istio-proxy container.
restarts() { app get pod -l app=package-service,version=v1 -o jsonpath='{.items[0].status.containerStatuses[?(@.name=="package-service")].restartCount}'; }
r0=$(restarts)
trap 'k -n data scale statefulset/postgres --replicas=1 >/dev/null' EXIT
echo "package-service endpoint ready: $(endpoint_ready)"
k -n data scale statefulset/postgres --replicas=0 >/dev/null
for _ in $(seq 1 30); do [ "$(endpoint_ready)" = false ] && break; sleep 1; done
echo "with PostgreSQL stopped:        $(endpoint_ready)"; [ "$(endpoint_ready)" = false ] || fail "unready pod still gets traffic"
k -n data scale statefulset/postgres --replicas=1 >/dev/null
k -n data rollout status statefulset/postgres --timeout=90s >/dev/null
for _ in $(seq 1 30); do [ "$(endpoint_ready)" = true ] && break; sleep 1; done
echo "with PostgreSQL back:           $(endpoint_ready)"; [ "$(endpoint_ready)" = true ] || fail "package-service did not recover"
[ "$(restarts)" = "$r0" ] || fail "package-service restarted; only readiness should fail"
after=$(sql 'SELECT count(*) FROM public."Agency"')
[ "$uid" != "$(k -n data get pod postgres-0 -o jsonpath='{.metadata.uid}')" ] || fail "postgres pod was not replaced"
echo "agencies before=$before after=$after (new postgres pod)"; [ "$before" -gt 0 ] && [ "$before" = "$after" ] || fail "data lost"

step "7. rolling update of package-service drops no request"
app wait --for=condition=Ready pod -l 'app,app!=db-migrate' --timeout=60s >/dev/null
log=$(mktemp)
( while :; do status "$WEB/api/v1/packages?limit=1"; echo; sleep 0.1; done ) > "$log" & poller=$!
trap 'kill $poller 2>/dev/null || true' EXIT
app rollout restart deploy/package-service >/dev/null
app rollout status deploy/package-service --timeout=90s
# The old pod is still shutting down after the rollout reports success; keep polling until it is gone.
for _ in $(seq 1 40); do [ "$(app get pod -l app=package-service,version=v1 --no-headers | wc -l)" -eq 1 ] && break; sleep 1; done
kill $poller; wait $poller 2>/dev/null || true
total=$(grep -c . "$log"); bad=$(grep -vc '^200$' "$log" || true)
echo "requests=$total failed=$bad"; sort "$log" | uniq -c
[ "$total" -gt 20 ] && [ "$bad" -eq 0 ] || fail "requests failed during the rollout"

printf '\nK8S SMOKE OK\n'
