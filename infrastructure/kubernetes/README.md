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
