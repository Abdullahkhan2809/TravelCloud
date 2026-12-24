#!/usr/bin/env bash
# Phase 4 checks for the APISIX gateway on kind. Run scripts/k8s-up.sh first.
# Step 5 restarts APISIX and etcd. Step 6 uses up the login rate limit for one minute, so it runs last.
set -euo pipefail
cd "$(dirname "$0")/.."
GW=${GATEWAY_URL:-http://localhost:8080}
API=$GW/api/v1
k() { kubectl --context "${KUBE_CONTEXT:-kind-travelcloud}" "$@"; }
step() { printf '\n== %s\n' "$1"; }
fail() { echo "FAIL: $1"; exit 1; }
# expect <code> <method> <path> [curl args...]
expect() {
  local want=$1 method=$2 url=$3; shift 3
  local got; got=$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X "$method" "$@" "$url" || true)
  echo "$got $method ${url#"$GW"}"; [ "$got" = "$want" ] || fail "expected $want"
}
# Logs of the newest APISIX pod: after an upgrade the old one may still be terminating.
apisix_logs() { k -n apisix logs "$(k -n apisix get pod -l app.kubernetes.io/name=apisix -o name --sort-by=.metadata.creationTimestamp | tail -1)" -c apisix "$@"; }
json() { curl -s -m 10 -H 'Content-Type: application/json' "$@"; }

step "1. each route reaches its service"
slug=gw-$(date +%s)
token=$(json -X POST "$API/auth/register" -d "{\"agencyName\":\"Gateway $slug\",\"agencySlug\":\"$slug\",\"ownerName\":\"Gateway Test\",\"email\":\"$slug@example.com\",\"password\":\"password123\"}" |
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const t=JSON.parse(s).accessToken;if(!t)process.exit(1);console.log(t)})') ||
  fail "register through /api/v1/auth"
auth=(-H "Authorization: Bearer $token")
expect 200 GET "$API/agencies/current" "${auth[@]}"      # agency-service
expect 200 GET "$API/packages?limit=1"                   # package-service, public
expect 200 GET "$API/packages/mine?limit=1" "${auth[@]}" # package-service, protected
expect 200 GET "$API/bookings?limit=1" "${auth[@]}"      # booking-service
expect 200 GET "$GW/login"                               # web

step "2. unknown and internal routes return 404"
expect 404 GET "$API/nope"
expect 404 GET "$API/health/ready"
expect 404 POST "$API/internal/packages/00000000-0000-0000-0000-000000000000/reserve"
expect 404 GET "$GW/api/packages/health/ready"

step "3. protected routes need a valid token"
expect 401 GET "$API/agencies/current"
expect 401 GET "$API/bookings"
expect 401 POST "$API/packages" -H 'Content-Type: application/json' -d '{}'
expect 401 GET "$API/packages/mine" -H 'Authorization: Bearer not-a-token'
# Rejected at the gateway: 401 with no upstream address ("- - -"), so the request never reached a service.
# --tail, not --since: the kind node's clock can lag the log timestamps.
sleep 4 # APISIX buffers the access log and writes it every 3s (flush=3 in nginx.conf)
echo "requests rejected by forward-auth at the gateway (recent access log):"
apisix_logs --tail=100 | grep '/api/v1/' | grep -c '" 401 [0-9]* [0-9.]* "-" "[^"]*" - - -' || fail "no gateway 401 in the APISIX access log"

step "4. the Admin API is private"
expect 404 GET "$GW/apisix/admin/routes"
code=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:9180/apisix/admin/routes || true)
echo "$code localhost:9180"; [ "$code" = 000 ] || fail "admin port answers on the host"
type=$(k -n apisix get svc apisix-admin -o jsonpath='{.spec.type}')
echo "apisix-admin Service: $type"; [ "$type" = ClusterIP ] || fail "admin Service is $type"

step "5. routes survive an APISIX and etcd restart (read back from etcd, Job not re-run)"
k -n apisix delete pod -l app.kubernetes.io/name=etcd --wait=true >/dev/null
k -n apisix rollout status statefulset/apisix-etcd --timeout=180s
k -n apisix rollout restart deploy/apisix >/dev/null
k -n apisix rollout status deploy/apisix --timeout=180s
for _ in $(seq 1 30); do [ "$(curl -s -m 3 -o /dev/null -w '%{http_code}' "$API/packages?limit=1")" = 200 ] && break; sleep 2; done
expect 200 GET "$API/packages?limit=1"
expect 200 GET "$API/agencies/current" "${auth[@]}"

step "6. rate limit on login returns 429 after 20 requests a minute"
codes=$(for _ in $(seq 1 25); do
  curl -s -m 10 -o /dev/null -w '%{http_code}\n' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"email":"nobody@example.com","password":"wrong-password"}'
done | sort | uniq -c)
echo "$codes"; grep -q ' 429$' <<<"$codes" || fail "no 429"

step "access log sample"
apisix_logs --tail=50 | grep '/api/v1/' | tail -3

printf '\nAPISIX SMOKE OK\n'
