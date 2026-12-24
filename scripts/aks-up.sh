#!/usr/bin/env bash
# Phase 8: TravelCloud on AKS (Azure for Students limits: 6 vCPU per region, allowed regions only).
#   az login, then: scripts/aks-up.sh        -> https://<label>.<region>.cloudapp.azure.com
# Creates (once) resource group, ACR Basic and a 1-node AKS cluster, pushes the images with a new tag,
# then deploys exactly what scripts/k8s-up.sh deploys on kind, plus a Let's Encrypt certificate.
# Safe to re-run. It costs money while it exists: scripts/aks-down.sh deletes everything.
set -euo pipefail
cd "$(dirname "$0")/.."
step() { printf '\n== %s\n' "$1"; }
CTX=aks-travelcloud
AZ_ENV=infrastructure/azure/.env.azure # gitignored: the generated names, so re-runs reuse the same resources

# Unique names (ACR and the DNS label are global), made once.
if [ ! -f $AZ_ENV ]; then
  id=$(node -e "console.log(require('crypto').randomBytes(3).toString('hex'))")
  printf 'LOCATION=%s\nRG=rg-travelcloud\nAKS=aks-travelcloud\nACR=travelcloud%s\nDNS_LABEL=travelcloud-%s\nVM_SIZE=%s\n' \
    "${LOCATION:-indiasouthcentral}" "$id" "$id" "${VM_SIZE:-Standard_B4as_v2}" > $AZ_ENV
fi
# shellcheck disable=SC1090
. $AZ_ENV
DOMAIN=$DNS_LABEL.$LOCATION.cloudapp.azure.com

step "Azure: resource group, ACR, AKS in $LOCATION (AKS takes ~5-10 min the first time)"
az account show --query "{subscription:name, state:state}" -o tsv
for p in Microsoft.ContainerService Microsoft.ContainerRegistry Microsoft.Network Microsoft.Compute; do
  az provider register --namespace $p --wait -o none
done
az group create -n "$RG" -l "$LOCATION" -o none
az acr show -n "$ACR" -o none 2>/dev/null || az acr create -g "$RG" -n "$ACR" --sku Basic -o none
# 1 x 4 vCPU / 16 GB: leaves 2 of the 6 vCPU for the extra node AKS adds during an upgrade.
# Overlay pod CIDR 10.244.0.0/16, same as kind, so the APISIX Admin API allow list fits both.
az aks show -g "$RG" -n "$AKS" -o none 2>/dev/null || az aks create -g "$RG" -n "$AKS" -l "$LOCATION" \
  --tier free --node-count 1 --node-vm-size "$VM_SIZE" --node-osdisk-size 64 \
  --network-plugin azure --network-plugin-mode overlay --pod-cidr 10.244.0.0/16 \
  --attach-acr "$ACR" --ssh-access disabled -o none
# Adds context aks-travelcloud but keeps the current kubectl context (kind stays the default).
prev=$(kubectl config current-context 2>/dev/null || true)
az aks get-credentials -g "$RG" -n "$AKS" --context $CTX --overwrite-existing -o none
[ -z "$prev" ] || kubectl config use-context "$prev" >/dev/null
kubectl --context $CTX get nodes

step "deploy (scripts/k8s-up.sh against AKS)"
az acr login -n "$ACR"
KUBE_CONTEXT=$CTX OVERLAY=aks REGISTRY=$ACR.azurecr.io TAG=${TAG:-$(date +%Y%m%d-%H%M%S)} \
  APISIX_VALUES=infrastructure/azure/apisix-values.yaml DNS_LABEL=$DNS_LABEL scripts/k8s-up.sh

step "public address"
k() { kubectl --context $CTX "$@"; }
for _ in $(seq 60); do
  ip=$(k -n apisix get svc apisix-gateway -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
  [ -n "$ip" ] && curl -s -m 5 -o /dev/null "http://$DOMAIN/login" && break
  sleep 5
done
[ -n "$ip" ] || { echo "FAIL: no public IP on apisix-gateway"; exit 1; }
echo "$ip  $DOMAIN"

step "HTTPS (Let's Encrypt)"
if curl -s -m 10 -o /dev/null "https://$DOMAIN/login"; then
  echo "valid certificate already in place"
else
  k -n apisix create configmap acme-config --from-literal=DOMAIN="$DOMAIN" \
    --from-literal=ACME_SERVER="${ACME_SERVER:-letsencrypt}" --dry-run=client -o yaml | k apply -f -
  k -n apisix delete job apisix-tls --ignore-not-found
  k apply -f infrastructure/azure/tls-job.yaml
  # Until it succeeds or fails (kubectl wait would sit out the whole timeout on a failure).
  for _ in $(seq 100); do [ -n "$(k -n apisix get job apisix-tls -o jsonpath='{.status.succeeded}{.status.failed}')" ] && break; sleep 3; done
  [ "$(k -n apisix get job apisix-tls -o jsonpath='{.status.succeeded}')" = 1 ] || { k -n apisix logs job/apisix-tls --tail=20; exit 1; }
  k -n apisix logs job/apisix-tls | grep -E '^(PUT|DELETE) '
  for _ in $(seq 10); do curl -s -m 10 -o /dev/null "https://$DOMAIN/login" && break; sleep 3; done
fi

step "check"
for path in /login /api/v1/packages?limit=1 /api/v1/agencies/current; do
  printf '%s %s\n' "$(curl -s -m 10 -o /dev/null -w '%{http_code}' "https://$DOMAIN$path")" "$path"
done
cat <<EOF

Ready: https://$DOMAIN   (expect 200, 200, 401 above)
Checks: KUBE_CONTEXT=$CTX GATEWAY_URL=https://$DOMAIN scripts/istio-smoke.sh   (and apisix-/skywalking-smoke.sh)
SkyWalking UI: kubectl --context $CTX -n observability port-forward svc/skywalking-skywalking-helm-ui 8081:80
When done: scripts/aks-down.sh (deletes the resource group, so billing stops)
EOF
