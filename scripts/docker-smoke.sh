#!/usr/bin/env bash
# Smoke test for the Compose stack. From the repo root, after creating infrastructure/docker/.env:
#   scripts/docker-smoke.sh            # uses images already built
#   BUILD=1 scripts/docker-smoke.sh    # rebuild first
# Goes through the web app only (http://localhost:3000/api/*), like the browser does.
set -euo pipefail
cd "$(dirname "$0")/.."
DC=(docker compose -f infrastructure/docker/compose.yaml)
WEB=${WEB_URL:-http://localhost:3000}
sql() { "${DC[@]}" exec -T postgres psql -U travelcloud -d travelcloud -tAc "$1"; }
step() { printf '\n== %s\n' "$1"; }

step "start stack and wait for health checks"
"${DC[@]}" up -d ${BUILD:+--build} --wait --wait-timeout 300
"${DC[@]}" ps -a --format 'table {{.Service}}\t{{.State}}\t{{.Status}}'

step "only the web app is published to the host"
exposed=$("${DC[@]}" ps --format '{{.Service}} {{.Ports}}' | grep -- '->' | cut -d' ' -f1 | sort -u | tr '\n' ' ')
[ "$exposed" = "web " ] || { echo "FAIL: published services: $exposed"; exit 1; }
echo "ok: $exposed"

step "web pages and API proxy respond"
for path in / /packages /login /api/packages/health/ready /api/agency/health/ready /api/bookings/health/ready; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$WEB$path")
  echo "$code $path"; [ "$code" = 200 ] || exit 1
done

step "booking flow and tenant isolation through the proxy"
since=$(sql "SELECT now()")
AGENCY_API=$WEB/api/agency PACKAGE_API=$WEB/api/packages BOOKING_API=$WEB/api/bookings \
  node --test tests/tenant-isolation/api.test.mjs

step "notification worker consumed the booking events"
for _ in $(seq 1 15); do
  sent=$(sql "SELECT count(*) FROM notifications.notification_logs WHERE status='SENT' AND created_at >= '$since'")
  [ "$sent" -gt 0 ] && break; sleep 2
done
echo "sent notifications since test start: $sent"; [ "$sent" -gt 0 ] || exit 1

step "PostgreSQL data survives a restart"
before=$(sql 'SELECT count(*) FROM public."Agency"')
"${DC[@]}" restart postgres
"${DC[@]}" up -d --wait --wait-timeout 120 >/dev/null
after=$(sql 'SELECT count(*) FROM public."Agency"')
echo "agencies before=$before after=$after"; [ "$before" -gt 0 ] && [ "$before" = "$after" ] || exit 1

printf '\nSMOKE OK\n'
