#!/usr/bin/env bash
# Deploys TravelCloud to a local kind cluster, then opens it on http://localhost:8080.
#   scripts/k8s-up.sh            # build images, load them, deploy
#   SKIP_BUILD=1 scripts/k8s-up.sh   # reuse the :dev images already built
# Safe to re-run: it updates the running deployment and keeps the database.
# Stop the Compose stack first if memory is tight. Remove everything (data too) with:
#   kind delete cluster --name travelcloud
set -euo pipefail
cd "$(dirname "$0")/.."
K8S=infrastructure/kubernetes
LOCAL=$K8S/overlays/local
k() { kubectl --context kind-travelcloud "$@"; }
step() { printf '\n== %s\n' "$1"; }
IMAGES=(agency-service package-service booking-service migrate-agency migrate-package migrate-booking notification web)

step "secrets"
random() { node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"; }
umask 077
[ -f $LOCAL/.env.postgres ] || echo "POSTGRES_PASSWORD=$(random)" > $LOCAL/.env.postgres
[ -f $LOCAL/.env.app ] || printf 'APP_DB_PASSWORD=%s\nJWT_SECRET=%s\nINTERNAL_API_KEY=%s\n' "$(random)" "$(random)" "$(random)" > $LOCAL/.env.app
echo "ok (values not shown)"

if [ -z "${SKIP_BUILD:-}" ]; then
  step "build images"
  pids=()
  for s in agency package booking; do
    f=(-q -f infrastructure/docker/nest.Dockerfile services/$s-service)
    # One after the other per service: both targets share the npm ci layer.
    { docker build -t travelcloud-$s-service:dev "${f[@]}" && docker build -t travelcloud-migrate-$s:dev --target migrate "${f[@]}"; } & pids+=($!)
  done
  docker build -q -t travelcloud-notification:dev services/notification-service & pids+=($!)
  docker build -q -t travelcloud-web:dev apps/web & pids+=($!)
  for p in "${pids[@]}"; do wait "$p"; done
fi

step "cluster"
kind get clusters 2>/dev/null | grep -qx travelcloud || kind create cluster --config $K8S/kind-config.yaml --wait 120s
k get nodes

step "load images into the cluster"
kind load docker-image --name travelcloud $(printf 'travelcloud-%s:dev ' "${IMAGES[@]}")
# Public images too, so the node does not download them again. Saved for one platform,
# because "kind load docker-image" fails on multi-platform images.
PUBLIC=(postgres:17-alpine redis:7-alpine)
for i in "${PUBLIC[@]}"; do docker image inspect "$i" >/dev/null 2>&1 || docker pull -q "$i"; done
archive=$(mktemp -d)/public.tar
docker save --platform "linux/$(docker version --format '{{.Server.Arch}}')" -o "$archive" "${PUBLIC[@]}"
kind load image-archive "$archive" --name travelcloud
rm -r "$(dirname "$archive")"

step "apply manifests"
k delete job db-migrate -n travelcloud --ignore-not-found
k apply -k $LOCAL

step "wait for the databases and migrations"
k rollout status statefulset/postgres -n data --timeout=180s
k rollout status statefulset/redis -n data --timeout=180s
k wait --for=condition=complete job/db-migrate -n travelcloud --timeout=180s

step "wait for the services"
# Pods that started before the database wait in crash back-off, and running pods do not notice
# a rebuilt :dev image. A restart covers both.
k rollout restart deployment -n travelcloud
for d in $(k get deploy -n travelcloud -o name); do k rollout status "$d" -n travelcloud --timeout=180s; done
k get pods -n data
k get pods -n travelcloud

printf '\nReady: http://localhost:8080\n'
