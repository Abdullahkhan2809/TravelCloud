#!/usr/bin/env bash
# Deploys TravelCloud, Istio, the APISIX gateway and SkyWalking to a local kind cluster: http://localhost:8080.
#   scripts/k8s-up.sh            # build images, load them, deploy
#   SKIP_BUILD=1 scripts/k8s-up.sh   # reuse the :dev images already built
# scripts/aks-up.sh runs this against AKS with KUBE_CONTEXT, OVERLAY=aks, REGISTRY and TAG (images pushed to
# ACR instead of loaded into kind), APISIX_VALUES and DNS_LABEL.
# Safe to re-run: it updates the running deployment and keeps the database.
# Stop the Compose stack first if memory is tight. Remove everything (data too) with:
#   kind delete cluster --name travelcloud
set -euo pipefail
cd "$(dirname "$0")/.."
K8S=infrastructure/kubernetes
CTX=${KUBE_CONTEXT:-kind-travelcloud}
LOCAL=$K8S/overlays/${OVERLAY:-local}
k() { kubectl --context "$CTX" "$@"; }
TAG=${TAG:-dev}
step() { printf '\n== %s\n' "$1"; }
IMAGES=(agency-service package-service booking-service migrate-agency migrate-package migrate-booking notification web)
ISTIO_VERSION=1.32.2 # keep in step with infrastructure/istio/istio.yaml and scripts/istio-smoke.sh
ISTIOCTL=.tools/istio-$ISTIO_VERSION/istioctl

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

if [ -n "${REGISTRY:-}" ]; then
  step "push images to $REGISTRY (tag $TAG)"
  for i in "${IMAGES[@]}"; do
    docker tag "travelcloud-$i:dev" "$REGISTRY/travelcloud-$i:$TAG" && docker push -q "$REGISTRY/travelcloud-$i:$TAG"
  done
fi

if [ "$CTX" = kind-travelcloud ]; then
step "cluster"
kind get clusters 2>/dev/null | grep -qx travelcloud || kind create cluster --config $K8S/kind-config.yaml --wait 120s
k get nodes

step "load images into the cluster"
kind load docker-image --name travelcloud $(printf 'travelcloud-%s:dev ' "${IMAGES[@]}")
# Public images too, so the node does not download them again. Saved for one platform,
# because "kind load docker-image" fails on multi-platform images.
# Keep these tags in step with infrastructure/{apisix,skywalking}/values.yaml and the chart versions below.
# curlimages/curl:latest is hardcoded by the SkyWalking chart (its wait-for-banyandb init container).
PUBLIC=(postgres:17-alpine redis:7-alpine apache/apisix:3.21.0-ubuntu bitnamilegacy/etcd:latest busybox:1.28
  curlimages/curl:8.11.1 curlimages/curl:latest apache/skywalking-oap-server:11.0.0 apache/skywalking-ui:horizon-1.0.1
  apache/skywalking-banyandb:0.11.3 istio/pilot:$ISTIO_VERSION istio/proxyv2:$ISTIO_VERSION)
# Only the ones the node does not have yet: the SkyWalking images are large.
missing=()
for i in "${PUBLIC[@]}"; do
  ref=docker.io/$i; [[ $i == */* ]] || ref=docker.io/library/$i
  docker exec travelcloud-control-plane crictl inspecti "$ref" >/dev/null 2>&1 || missing+=("$i")
done
if [ ${#missing[@]} -gt 0 ]; then
  for i in "${missing[@]}"; do docker image inspect "$i" >/dev/null 2>&1 || docker pull -q "$i"; done
  archive=$(mktemp -d)/public.tar
  docker save --platform "linux/$(docker version --format '{{.Server.Arch}}')" -o "$archive" "${missing[@]}"
  kind load image-archive "$archive" --name travelcloud
  rm -r "$(dirname "$archive")"
fi
fi # kind only

step "Istio $ISTIO_VERSION (istiod, sidecars in namespace travelcloud)"
if [ ! -x "$ISTIOCTL" ]; then
  # The official istioctl release, checked against its published sha256, kept in gitignored .tools/.
  case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*) pkg=win-amd64.zip ;;
    Darwin) pkg=osx-$(uname -m | sed 's/x86_64/amd64/').tar.gz ;;
    *) pkg=linux-amd64.tar.gz ;;
  esac
  file=istioctl-$ISTIO_VERSION-$pkg
  mkdir -p "$(dirname $ISTIOCTL)"
  ( cd "$(dirname $ISTIOCTL)"
    curl -sSfLO "https://github.com/istio/istio/releases/download/$ISTIO_VERSION/$file"
    curl -sSfLO "https://github.com/istio/istio/releases/download/$ISTIO_VERSION/$file.sha256"
    sha256sum -c "$file.sha256"
    case $file in *.zip) unzip -oq "$file" ;; *) tar -xzf "$file" ;; esac
    rm "$file" "$file.sha256" )
fi
$ISTIOCTL install --context "$CTX" -y -f infrastructure/istio/istio.yaml

step "apply manifests"
# Phase 6 added "version" to package-service's selector, which Kubernetes cannot change in place:
# replace the old Deployment once.
if [ "$(k -n travelcloud get deploy package-service -o jsonpath='{.spec.selector.matchLabels.version}' 2>/dev/null)" = "" ]; then
  k -n travelcloud delete deploy package-service --ignore-not-found
fi
k delete job db-migrate -n travelcloud --ignore-not-found
# On AKS the travelcloud-*:dev images become $REGISTRY/travelcloud-*:$TAG; on kind this changes nothing.
k kustomize $LOCAL | sed -E "s#image: (travelcloud-[a-z-]+):dev#image: ${REGISTRY:+$REGISTRY/}\1:$TAG#" | k apply -f -
k apply -f infrastructure/istio/mesh.yaml

step "wait for the databases and migrations"
k rollout status statefulset/postgres -n data --timeout=180s
k rollout status statefulset/redis -n data --timeout=180s
k wait --for=condition=complete job/db-migrate -n travelcloud --timeout=180s

step "wait for the services"
# Pods that started before the database wait in crash back-off, and running pods do not notice
# a rebuilt :dev image. A restart covers both.
k rollout restart deployment -n travelcloud
for d in $(k get deploy -n travelcloud -o name); do k rollout status "$d" -n travelcloud --timeout=180s; done

step "SkyWalking (OAP, Horizon UI, BanyanDB)"
# One UI login, "admin", with a random password kept in a gitignored file; only its argon2id hash
# goes into the cluster. Read the password with: cat infrastructure/skywalking/.env.ui
UI_ENV=infrastructure/skywalking/.env.ui
[ -f $UI_ENV ] || echo "SW_UI_PASSWORD=$(random)" > $UI_ENV
users=$(PW=$(sed -n 's/^SW_UI_PASSWORD=//p' $UI_ENV) node -e '
  const c = require("crypto"), b = (x) => x.toString("base64").replace(/=+$/, "");
  const salt = c.randomBytes(16);
  const tag = c.argon2Sync("argon2id", { message: process.env.PW, nonce: salt, parallelism: 4, tagLength: 32, memory: 65536, passes: 3 });
  console.log(JSON.stringify([{ username: "admin", passwordHash: `$argon2id$v=19$m=65536,t=3,p=4$${b(salt)}$${b(tag)}`, roles: ["admin"] }]));')
k create namespace observability --dry-run=client -o yaml | k apply -f - >/dev/null
k -n observability create secret generic horizon-users --from-literal=HORIZON_AUTH_LOCAL_USERS="$users" \
  --dry-run=client -o yaml | k apply -f - >/dev/null
helm upgrade --install skywalking oci://registry-1.docker.io/apache/skywalking-helm --version 5.0.0 \
  --kube-context "$CTX" -n observability -f infrastructure/skywalking/values.yaml --wait --timeout 10m

step "APISIX gateway and etcd"
apisix_extra=()
[ -n "${APISIX_VALUES:-}" ] && apisix_extra+=(-f "$APISIX_VALUES")
[ -n "${DNS_LABEL:-}" ] && apisix_extra+=(--set "service.annotations.service\.beta\.kubernetes\.io/azure-dns-label-name=$DNS_LABEL")
helm repo list 2>/dev/null | grep -q '^apisix ' || helm repo add apisix https://apache.github.io/apisix-helm-chart
helm upgrade --install apisix apisix/apisix --version 3.1.0 --kube-context "$CTX" \
  -n apisix --create-namespace -f infrastructure/apisix/values.yaml "${apisix_extra[@]}" --wait --timeout 5m
k delete job apisix-routes -n apisix --ignore-not-found
k apply -k infrastructure/apisix
k wait --for=condition=complete job/apisix-routes -n apisix --timeout=120s
k get pods -n data
k get pods -n travelcloud
k get pods -n apisix
k get pods -n observability

[ "$CTX" = kind-travelcloud ] && printf '\nReady: http://localhost:8080\n'
echo "SkyWalking UI: kubectl --context $CTX -n observability port-forward svc/skywalking-skywalking-helm-ui 8081:80"
echo '  then http://localhost:8081, user admin, password in infrastructure/skywalking/.env.ui'
