#!/bin/sh
# Puts the TravelCloud upstreams and routes into APISIX through the Admin API (stored in etcd).
# Runs inside the cluster as the Job apisix-routes. Fixed IDs, so re-running updates in place.
set -eu
ADMIN=${ADMIN_URL:-http://apisix-admin:9180}/apisix/admin
SVC=travelcloud.svc.cluster.local

put() {
  echo "PUT $1"
  curl -sS --fail-with-body -X PUT "$ADMIN/$1" -H "X-API-KEY: $ADMIN_KEY" -H 'Content-Type: application/json' -d "$2"
  echo
}

# upstream <service> <port> <health path>: active health checks drop a failing node.
# pass_host node: the request carries Host <service>.travelcloud.svc.cluster.local, not the browser's
# localhost:8080. APISIX's Istio sidecar picks the route (mTLS, canary) by that Host; with any other
# Host it would pass the request on in plain text, which the services' STRICT mTLS refuses.
# The web app still sees the browser's host in X-Forwarded-Host.
upstream() {
  put "upstreams/$1" "$(printf '{
    "type": "roundrobin",
    "nodes": {"%s.%s:%s": 1},
    "pass_host": "node",
    "timeout": {"connect": 3, "send": 15, "read": 15},
    "checks": {"active": {"http_path": "%s", "host": "%s.%s",
      "healthy": {"interval": 5, "successes": 1},
      "unhealthy": {"interval": 2, "http_failures": 2, "tcp_failures": 2, "timeouts": 2}}}
  }' "$1" "$SVC" "$2" "$3" "$1" "$SVC")"
}
# shortcut: one node per upstream (the Service ClusterIP), so the check sees the Service, not each pod;
# switch to APISIX kubernetes service discovery if per-pod balancing is needed.

upstream agency-service 3001 /health/ready
upstream package-service 3002 /health/ready
upstream booking-service 3003 /health/ready
upstream web 3000 /login

# /api/v1/packages/x -> /packages/x on the service.
REWRITE='"proxy-rewrite": {"regex_uri": ["^/api/v1/(.*)", "/$1"]}'
# Edge auth: agency-service checks the bearer token (/auth/me); anything but 2xx is returned as is (401).
# The services still check the token themselves.
AUTH="\"forward-auth\": {\"uri\": \"http://agency-service.$SVC:3001/auth/me\", \"request_headers\": [\"Authorization\"], \"timeout\": 3000}"
# Login/register are public, so they get a per-client limit against password guessing.
LIMIT='"limit-count": {"count": 20, "time_window": 60, "key_type": "var", "key": "remote_addr", "rejected_code": 429, "policy": "local"}'

# Every request starts a SkyWalking trace here; the sw8 header carries it to the services.
# On each route, not as a global rule: APISIX 3.21 skips a global rule it loads from etcd at startup
# (traces stopped after every APISIX restart until the rule was written again).
TRACE='"skywalking": {"sample_ratio": 1}'

# route <id> <upstream> <uris JSON> <methods JSON, or null for all> <plugins>
route() {
  methods=""; [ "$4" = null ] || methods="\"methods\": $4,"
  put "routes/$1" "{\"name\": \"$1\", \"uris\": $3, $methods \"upstream_id\": \"$2\", \"plugins\": {$5, $TRACE}}"
}

route auth             agency-service  '["/api/v1/auth/*"]'                         null                             "$REWRITE, $LIMIT"
route agencies         agency-service  '["/api/v1/agencies", "/api/v1/agencies/*"]' null                             "$REWRITE, $AUTH"
route packages-public  package-service '["/api/v1/packages", "/api/v1/packages/*"]' '["GET"]'                        "$REWRITE"
route packages-mine    package-service '["/api/v1/packages/mine"]'                  '["GET"]'                        "$REWRITE, $AUTH"
route packages-write   package-service '["/api/v1/packages", "/api/v1/packages/*"]' '["POST", "PATCH", "PUT", "DELETE"]' "$REWRITE, $AUTH"
# Customers book without an account; listing and confirming bookings needs an agency token.
route bookings-create  booking-service '["/api/v1/bookings"]'                       '["POST"]'                       "$REWRITE"
route bookings-manage  booking-service '["/api/v1/bookings", "/api/v1/bookings/*"]' '["GET", "PATCH"]'               "$REWRITE, $AUTH"

# Any other /api path (internal/*, health/*, unknown) stops here with 404 instead of reaching the web app.
put routes/api-not-found '{"name": "api-not-found", "uri": "/api/*",
  "plugins": {"fault-injection": {"abort": {"http_status": 404, "body": "{\"error\":\"Not Found\"}\n"}}, '"$TRACE"'}}'
put routes/web '{"name": "web", "uri": "/*", "upstream_id": "web", "plugins": {'"$TRACE"'}}'

# The earlier global rule would trace each request twice next to the route plugin; 404 if already gone.
echo "DELETE global_rules/tracing"
curl -sS -o /dev/null -w '%{http_code}\n' -X DELETE "$ADMIN/global_rules/tracing" -H "X-API-KEY: $ADMIN_KEY"

echo "routes ok"
