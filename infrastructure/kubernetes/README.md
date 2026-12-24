# Local Kubernetes (kind)

Needs Docker Desktop, `kind`, `kubectl`, `helm`, Node.js and Bash (Git Bash on Windows). Run from the repo root:

```bash
docker compose -f infrastructure/docker/compose.yaml stop   # optional, frees memory; keeps its data
scripts/k8s-up.sh                                           # build, create cluster, deploy, APISIX
scripts/k8s-smoke.sh                                        # check the app
scripts/apisix-smoke.sh                                     # check the gateway (phase 4)
```

Then open http://localhost:8080 (the APISIX gateway). Run `scripts/k8s-up.sh` again after a code change.

| Path | What it holds |
|---|---|
| `kind-config.yaml` | One-node cluster; localhost:8080 maps to NodePort 30080 (APISIX) |
| `base/` | Namespaces, PostgreSQL, Redis, migration Job, services, web |
| `overlays/local/` | Secrets from `.env.postgres` and `.env.app` |
| `../apisix/values.yaml` | Helm values for APISIX 3.21 (chart 3.1.0) with etcd |
| `../apisix/routes.sh` | Upstreams and routes, written to the Admin API by the Job `apisix-routes` |

- `travelcloud` namespace: the applications. `data` namespace: PostgreSQL and Redis. `apisix` namespace: gateway and etcd.
- Every Service except `apisix-gateway` is ClusterIP. The Admin API (`apisix-admin`, port 9180) is cluster-only and its key
  is in the Secret `apisix-admin-credentials`.
- The two env files are created with random values on the first run and are gitignored.
  `POSTGRES_PASSWORD` only takes effect on an empty volume, so do not change it later.
- This database is separate from the Compose one and starts empty.

```bash
kubectl config use-context kind-travelcloud
kubectl get pods -n travelcloud
kubectl logs -n travelcloud deploy/booking-service
kubectl logs -n travelcloud job/db-migrate --all-containers
kubectl logs -n apisix deploy/apisix                        # gateway access log
kubectl logs -n apisix job/apisix-routes                    # route setup
kind delete cluster --name travelcloud                      # removes the cluster and its data
```

## Gateway routes (APISIX)

| Path | Service | Edge auth | Notes |
|---|---|---|---|
| `/api/v1/auth/*` | agency-service | none | 20 requests/min per client, then 429 |
| `/api/v1/agencies/*` | agency-service | token | |
| `/api/v1/packages/*` GET | package-service | none | `/api/v1/packages/mine` needs a token |
| `/api/v1/packages/*` POST, PATCH, PUT, DELETE | package-service | token | |
| `/api/v1/bookings` POST | booking-service | none | customers book without an account |
| `/api/v1/bookings/*` GET, PATCH | booking-service | token | |
| any other `/api/*` | none | | 404 from the gateway |
| `/*` | web | | |

APISIX strips `/api/v1` before forwarding. "Token" means `forward-auth`: APISIX asks agency-service `/auth/me` with the
request's `Authorization` header and returns its 401 if the token is missing or invalid. The services still check tokens.

## Tracing (SkyWalking)

`scripts/k8s-up.sh` installs SkyWalking into the `observability` namespace. Check it with `scripts/skywalking-smoke.sh`.

| Part | Version | Notes |
|---|---|---|
| Helm chart `apache/skywalking-helm` | 5.0.0 | [`../skywalking/values.yaml`](../skywalking/values.yaml) |
| OAP | 11.0.0 | 1 replica, `-Xmx1g` |
| Horizon UI | horizon-1.0.1 | login `admin`, password in `infrastructure/skywalking/.env.ui` (gitignored) |
| BanyanDB (storage) | 0.11.3 | standalone, 2Gi PVC |
| Node agent `skywalking-backend-js` | 0.9.0 | agency, package, booking: `src/tracing.ts`, first import of `main.ts` |
| Python agent `apache-skywalking` | 1.3.0 | notification worker and API: `app/tracing.py` |
| APISIX `skywalking` plugin | APISIX 3.21 | on every route (APISIX 3.21 skips a global rule after a restart), every request starts a trace |

How a booking trace is joined up:
- APISIX starts the trace and passes it on in the `sw8` header.
- The Node agent patches `http`, `pg` and `ioredis`. It has no `fetch` plugin, so booking-service's call to
  package-service goes through `traced()` in `src/tracing.ts`, which adds the `sw8` header.
- The booking event carries `sw8` as an extra Redis Stream field; the worker continues the trace from it.
- Log lines carry `trace=<id>` (Nest `TraceLogger`, Python `TraceIdFilter`).
- Agents start only when `SW_AGENT_COLLECTOR_BACKEND_SERVICES` is set (ConfigMap `tracing-config`), so Compose,
  `npm run start:dev` and the tests run without them.
- Not sent: SQL parameters, request bodies, Python log shipping (the console email provider logs emails).

```bash
kubectl -n observability port-forward svc/skywalking-skywalking-helm-ui 8081:80   # UI on http://localhost:8081
cat infrastructure/skywalking/.env.ui                                             # UI password
```

## Service mesh (Istio)

Istio 1.32.2, `minimal` profile (istiod only; APISIX stays the entry point). `scripts/k8s-up.sh`
downloads `istioctl` into `.tools/` (checked against its sha256), installs
[istio.yaml](../istio/istio.yaml) and applies [mesh.yaml](../istio/mesh.yaml).

| What | Where |
|---|---|
| Sidecars | namespace `travelcloud` (label `istio-injection=enabled`) and the APISIX pod; not `data`, `observability`, the migration Job |
| mTLS | `PeerAuthentication` STRICT in `travelcloud`: plain-text calls from outside the mesh are refused |
| Resilience | `DestinationRule`s for agency, package, booking: connection-pool limits, outlier detection |
| Canary | `package-service` (v1) and `package-service-v2`, same image, `APP_VERSION` sets the `x-app-version` header; `VirtualService` sends 90/10 |
| Timeouts, retries | GET: 5s, 2 retries also on 5xx. Writes: 10s, retried only if the request never reached the pod |
| Fault injection | header `x-fault: delay` (3s) or `x-fault: abort` (503); requests without it are not touched |

APISIX's sidecar handles only its outbound calls (inbound 9080/9180 and etcd 2379 bypass Envoy, so the
rate limit and Admin API allow list still see the client IP). APISIX upstreams use `pass_host: node`,
because Envoy chooses the mesh route by Host.

Checks: `scripts/istio-smoke.sh`.

## Experiments (Phase 7)

`scripts/experiments.sh` runs runs A–F (mesh off/on × no fault/delay/error) with k6 in Docker
(`grafana/k6:2.4.0`, nothing to install) against the gateway: 20 VUs reading packages and 2 VUs booking,
for 2 min per repeat, 3 repeats each, after a 30 s warm-up. Each run starts with a new agency and a 1000-seat package.

| Piece | How |
|---|---|
| Mesh off/on | `scripts/mesh.sh off\|on`: namespace label and APISIX pod label, then a restart; Istio stays installed |
| Fault | inside package-service, so both mesh states get the same failure: `FAULT=delay` (2.5 s on 50 % of requests) or `FAULT=error` (503 on 30 %); `/health` is not affected |
| Results | `docs/evidence/phase-7/<run>-<n>.json` (P50/P95/P99, RPS, errors per scenario), `results.md` (median of the repeats); raw `*.csv.gz` stays local (gitignored, large) |

The script leaves the mesh in the state of the last run (on by default) and switches the fault off.

## AKS (Phase 8)

`az login`, then `scripts/aks-up.sh`; `scripts/aks-down.sh` deletes it all (billing stops).

| What | How |
|---|---|
| Azure | resource group `rg-travelcloud`, ACR Basic, AKS free tier, 1 × `Standard_B4as_v2` (Azure for Students: 6 vCPU per region, 5 allowed regions; `indiasouthcentral` has the small sizes). Generated names in gitignored `infrastructure/azure/.env.azure` |
| Deploy | `scripts/k8s-up.sh` with `KUBE_CONTEXT=aks-travelcloud OVERLAY=aks REGISTRY TAG`: images are pushed to ACR with a timestamp tag, everything else (Istio, SkyWalking, APISIX, routes) is the kind setup |
| Entry | APISIX Service `LoadBalancer` with an Azure DNS label, `externalTrafficPolicy: Local` (client IP for the login rate limit) — `infrastructure/azure/apisix-values.yaml` |
| HTTPS | `infrastructure/azure/tls-job.yaml`: acme.sh gets a Let's Encrypt certificate over HTTP-01 (a temporary APISIX route sends the challenge to the Job) and stores it as an APISIX SSL object. No auto-renewal (90 days) |
| Data | PostgreSQL and Redis stay in the cluster on Azure Disks; no managed database, no Blob Storage (budget) |

Checks against AKS: `KUBE_CONTEXT=aks-travelcloud GATEWAY_URL=https://<domain> scripts/istio-smoke.sh` (same for apisix-/skywalking-smoke).
