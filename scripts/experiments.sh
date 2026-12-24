#!/usr/bin/env bash
# Phase 7 experiment matrix through the gateway (k6 in Docker, no install needed):
#   A mesh off / no fault   B mesh on / no fault
#   C mesh off / delay      D mesh on / delay
#   E mesh off / error      F mesh on / error
# The fault lives inside package-service (FAULT env), so both mesh states face the same failure:
#   delay = FAULT_DELAY_MS (2500) on FAULT_PERCENT (50) % of requests, error = 503 on 30 % of requests.
# Usage: scripts/experiments.sh [runs...]     default: A C E B D F (mesh switched once)
#   REPEATS=3 DURATION=2m WARMUP=30s          ~55 min for the full matrix
# Output: docs/evidence/phase-7/<run>-<n>.json (summary) and .csv.gz (every request), then a results table.
set -euo pipefail
cd "$(dirname "$0")/.."
REPEATS=${REPEATS:-3} DURATION=${DURATION:-2m} WARMUP=${WARMUP:-30s}
DELAY_PERCENT=${DELAY_PERCENT:-50} ERROR_PERCENT=${ERROR_PERCENT:-30} FAULT_DELAY_MS=${FAULT_DELAY_MS:-2500}
K6_IMAGE=grafana/k6:2.4.0
OUT=docs/evidence/phase-7
export DURATION RUN= LABEL= SUMMARY= # passed into the k6 container with -e
k() { kubectl --context kind-travelcloud "$@"; }
mkdir -p "$OUT"
RUNS=("$@"); [ ${#RUNS[@]} -gt 0 ] || RUNS=(A C E B D F)

# Docker Desktop reaches the kind NodePort (localhost:8080) on the host as host.docker.internal.
k6() {
  MSYS_NO_PATHCONV=1 docker run --rm -i \
    -v "$(pwd -W 2>/dev/null || pwd):/work" -w /work \
    -e BASE_URL=http://host.docker.internal:8080 -e DURATION -e RUN -e LABEL -e SUMMARY \
    "$K6_IMAGE" run --quiet "$@" tests/performance/k6/travelcloud.js
}

set_fault() { # <none|delay|error>: both package-service Deployments (v1 and the v2 canary)
  local env=(FAULT- FAULT_PERCENT- FAULT_DELAY_MS-)
  [ "$1" = delay ] && env=(FAULT=delay FAULT_PERCENT="$DELAY_PERCENT" FAULT_DELAY_MS="$FAULT_DELAY_MS")
  [ "$1" = error ] && env=(FAULT=error FAULT_PERCENT="$ERROR_PERCENT")
  for d in package-service package-service-v2; do k -n travelcloud set env "deploy/$d" "${env[@]}" >/dev/null; done
  for d in package-service package-service-v2; do k -n travelcloud rollout status "deploy/$d" --timeout=180s; done
}

mesh_now=""
docker pull -q "$K6_IMAGE" >/dev/null
for RUN in "${RUNS[@]}"; do
  case $RUN in
    A) mesh=off fault=none ;; B) mesh=on fault=none ;;
    C) mesh=off fault=delay ;; D) mesh=on fault=delay ;;
    E) mesh=off fault=error ;; F) mesh=on fault=error ;;
    *) echo "unknown run $RUN (A-F)"; exit 2 ;;
  esac
  LABEL="mesh $mesh / fault $fault"
  printf '\n==== %s: %s\n' "$RUN" "$LABEL"
  [ "$mesh_now" = "$mesh" ] || { scripts/mesh.sh "$mesh"; mesh_now=$mesh; }
  set_fault "$fault"
  # Warm-up: JIT, connection pools and Envoy clusters settle before anything is measured.
  DURATION=$WARMUP RUN=warmup SUMMARY= k6 >/dev/null
  for n in $(seq "$REPEATS"); do
    SUMMARY="$OUT/$RUN-$n.json" k6 --out "csv=$OUT/$RUN-$n.csv.gz"
  done
done
set_fault none

node tests/performance/report.mjs "$OUT" | tee "$OUT/results.md"
echo "Mesh is $mesh_now now; scripts/mesh.sh on restores the Phase 6 state."
