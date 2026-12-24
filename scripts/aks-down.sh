#!/usr/bin/env bash
# Deletes everything scripts/aks-up.sh made: the resource group (AKS, ACR, disks, public IP) and AKS's
# node resource group with it, so billing stops. The database on AKS is lost. kind is not touched.
set -euo pipefail
cd "$(dirname "$0")/.."
. infrastructure/azure/.env.azure
az group show -n "$RG" --query "{name:name, location:location}" -o tsv
read -r -p "Delete resource group $RG and everything in it? Type the name to confirm: " answer
[ "$answer" = "$RG" ] || { echo "not deleted"; exit 1; }
az group delete -n "$RG" --yes # waits until it is gone (~5-10 min)
kubectl config delete-context aks-travelcloud 2>/dev/null || true
echo "deleted. Check nothing is left: az group list -o table"
