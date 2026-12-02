# TravelCloud — Implementation Roadmap

**Goal:** Deliver a working multi-tenant travel agency SaaS and progressively deploy it as a cloud-native system using Docker, Kubernetes, APISIX, SkyWalking, Istio, and AKS.

**Suggested duration:** 10–12 weeks for a student MVP, depending on prior experience and available lab time. Cloud deployment and troubleshooting can extend this.

---

## 0. Project rules and working strategy

### Build in this order

1. Functional application and tenant isolation.
2. Docker Compose.
3. Local Kubernetes.
4. APISIX + etcd.
5. SkyWalking.
6. Istio.
7. Controlled experiments.
8. AKS deployment and final report.

Do not start with AKS or Istio. First make the booking workflow work locally.

### Definition of done for every phase

A phase is complete only when:
- The implementation is committed to Git.
- A repeatable setup command exists.
- Tests pass.
- Screenshots/logs or measured output are saved in `docs/evidence/` or the report.
- The README explains how to reproduce the result.

## 1. Prerequisites and learning checklist

| Topic | Learn before implementation | Resource |
|---|---|---|
| TypeScript / NestJS | Modules, controllers, providers, guards, DTO validation | https://docs.nestjs.com/ |
| Next.js | App Router, server/client components, API client patterns | https://nextjs.org/docs |
| FastAPI | Routers, Pydantic, dependency injection, lifespan | https://fastapi.tiangolo.com/ |
| PostgreSQL | Schema design, indexes, transactions, RLS | https://www.postgresql.org/docs/ |
| Redis | Data types, Streams or queue basics, TTL | https://redis.io/docs/latest/ |
| Docker | Images, layers, networks, volumes, Compose | https://docs.docker.com/ |
| Kubernetes | Pods, Deployments, Services, ConfigMaps, Secrets, probes, HPA | https://kubernetes.io/docs/tutorials/ |
| APISIX | Routes, upstreams, plugins, etcd, Ingress Controller | https://apisix.apache.org/docs/ |
| SkyWalking | OAP, UI, agents, OTLP, trace context | https://skywalking.apache.org/docs/ |
| Istio | Sidecars, mTLS, VirtualService, DestinationRule, fault injection | https://istio.io/latest/docs/ |
| AKS | ACR, cluster deployment, identities, networking | https://learn.microsoft.com/azure/aks/ |
| k6 | VUs, thresholds, checks, latency percentiles | https://grafana.com/docs/k6/latest/ |

## 2. Week-by-week plan

## Phase 0 — Repository and design baseline

**Estimated time:** 2–3 days

Tasks:
- [ ] Create the `travelcloud` Git repository.
- [ ] Add `apps/web` and four service directories.
- [ ] Add `docs/ARCHITECTURE.md`, `PROJECT_STRUCTURE.md`, and this roadmap.
- [ ] Decide API naming, UUID format, UTC timestamps, and error response format.
- [ ] Define service ownership and database schemas.
- [ ] Define tenant identity and authorization approach.
- [ ] Create `.gitignore` and `.env.example`.
- [ ] Create GitHub issues or a task board for each milestone.

Deliverables:
- Approved architecture.
- Monorepo skeleton.
- Initial README and setup instructions.

Acceptance:
- No credentials committed.
- Service boundaries and ownership are documented.
- A new developer can understand how the repository is organized.

## Phase 1 — Functional SaaS and microservices

**Estimated time:** 2–3 weeks

### 1A. Agency Service
- [ ] Implement agency registration and profile.
- [ ] Implement tenant and member records.
- [ ] Implement roles: platform admin, agency admin, agency staff.
- [ ] Implement authentication integration or local development JWT issuer.
- [ ] Include tenant ID in verified identity context.
- [ ] Add migrations and health endpoints.

### 1B. Package Service
- [ ] Implement package create/read/update/delete.
- [ ] Implement destinations and itinerary.
- [ ] Implement price, currency, travel dates, capacity, publication status.
- [ ] Add tenant ownership checks.
- [ ] Add public listing restricted to published packages.
- [ ] Add migrations and health endpoints.

### 1C. Booking Service
- [ ] Implement booking creation and listing.
- [ ] Implement allowed status transitions.
- [ ] Validate package state/availability through Package Service.
- [ ] Add idempotency key to prevent duplicate submissions.
- [ ] Add tenant ownership checks for agency booking views.
- [ ] Add migrations and health endpoints.

### 1D. Notification Service
- [ ] Create FastAPI application.
- [ ] Implement health endpoints.
- [ ] Implement Redis queue/stream consumer.
- [ ] Consume booking-created events.
- [ ] Implement console email provider for local development.
- [ ] Add retry/backoff and dead-letter handling appropriate to the chosen queue.
- [ ] Record delivery attempts.

### 1E. Frontend integration
- [ ] Connect Next.js login and agency dashboard.
- [ ] Build package management pages.
- [ ] Build public package listing and details.
- [ ] Build customer booking flow.
- [ ] Build agency booking management page.
- [ ] Show notification/booking status.

### Tenant-isolation tests
- [ ] Create at least two tenants.
- [ ] Create data under Tenant A and Tenant B.
- [ ] Verify Tenant A cannot read, edit, or delete Tenant B records.
- [ ] Test manipulated IDs and list filters.
- [ ] Add PostgreSQL RLS as defense in depth.
- [ ] Verify the application DB role cannot bypass RLS.

Phase 1 acceptance:
- A complete agency-to-package-to-customer-booking workflow works.
- Notification is asynchronous.
- Tenant isolation tests pass.
- Each service owns its data and migrations.

## Phase 2 — Docker and Docker Compose

**Estimated time:** 4–6 days

Prerequisites:
- Working services.
- Docker Engine/Desktop and Compose plugin.
- Environment variable configuration.

Tasks:
- [ ] Add a Dockerfile to Next.js and every backend service.
- [ ] Use multi-stage builds where useful.
- [ ] Add `.dockerignore`.
- [ ] Create `infrastructure/docker/compose.yaml`.
- [ ] Add PostgreSQL with a persistent volume.
- [ ] Add Redis with health check.
- [ ] Add application health checks.
- [ ] Configure internal Compose networking.
- [ ] Add database migration command/job.
- [ ] Add startup/readiness behavior; do not rely only on `depends_on`.
- [ ] Verify services use Compose DNS names, not container `localhost`.
- [ ] Add a smoke-test script.

Example commands from repository root (adjust paths and package scripts to the actual implementation):

```bash
docker compose -f infrastructure/docker/compose.yaml config
docker compose -f infrastructure/docker/compose.yaml build
docker compose -f infrastructure/docker/compose.yaml up -d
docker compose -f infrastructure/docker/compose.yaml ps
docker compose -f infrastructure/docker/compose.yaml logs -f
docker compose -f infrastructure/docker/compose.yaml down
```

To remove containers and volumes during a deliberate clean reset:
```bash
docker compose -f infrastructure/docker/compose.yaml down -v
```
**Warning:** `down -v` deletes the Compose database volume and its local data.

Tests:
- [ ] All containers become healthy.
- [ ] Frontend can reach APIs.
- [ ] Booking flow works through local API endpoints.
- [ ] Restarting containers does not erase PostgreSQL data.
- [ ] Notification worker consumes a queued event.
- [ ] Service containers are not unnecessarily exposed to the host.

Deliverable:
- Reproducible local Compose environment.

## Phase 3 — Local Kubernetes with kind

**Estimated time:** 1 week

Prerequisites:
- Docker.
- kubectl.
- kind.
- Basic Kubernetes concepts.

Install tools using their official installation guides. Then create a cluster:

```bash
kind create cluster --name travelcloud
kubectl cluster-info --context kind-travelcloud
kubectl get nodes
```

Tasks:
- [ ] Create `travelcloud` and `data` namespaces.
- [ ] Create ConfigMaps and Secrets.
- [ ] Create PostgreSQL and Redis deployments/stateful workloads for local learning.
- [ ] Create a Deployment and ClusterIP Service for each app.
- [ ] Add liveness and readiness probes.
- [ ] Add resource requests and limits.
- [ ] Add persistent storage for local stateful components.
- [ ] Build images and load them into kind.
- [ ] Apply manifests using Kustomize or a consistent Helm approach.
- [ ] Test internal DNS and service-to-service requests.
- [ ] Configure frontend access locally using port-forward or a local ingress approach.
- [ ] Test pod restart and rolling update.

Example workflow:

```bash
docker build -t travelcloud-agency:dev services/agency-service
kind load docker-image travelcloud-agency:dev --name travelcloud
kubectl apply -k infrastructure/kubernetes/overlays/local
kubectl get pods -A
kubectl get services -n travelcloud
kubectl logs -n travelcloud deploy/agency-service
```

Tests:
- [ ] All expected pods become Ready.
- [ ] Services resolve through Kubernetes DNS.
- [ ] Pod restart does not lose database data.
- [ ] App-to-app calls work.
- [ ] Readiness probe removes an unready pod from service endpoints.

Deliverable:
- TravelCloud deployed to local Kubernetes without APISIX/Istio initially.

## Phase 4 — APISIX and etcd

**Estimated time:** 4–6 days

Prerequisites:
- Working Kubernetes deployment.
- Understanding of gateway routes and upstreams.
- APISIX and Ingress Controller installation docs.

Tasks:
- [ ] Deploy APISIX using a supported Helm chart/version.
- [ ] Deploy etcd in the configuration mode required by the selected APISIX setup.
- [ ] Keep APISIX Admin API private.
- [ ] Store admin credentials in Kubernetes Secrets.
- [ ] Configure `/api/v1/agencies/*`.
- [ ] Configure `/api/v1/packages/*`.
- [ ] Configure `/api/v1/bookings/*`.
- [ ] Configure rate limiting for a selected public route.
- [ ] Configure authentication policy.
- [ ] Configure upstream health checks and access logging.
- [ ] Ensure browser traffic enters through APISIX.
- [ ] Remove public exposure of backend service ports.

Tests:
- [ ] Each route reaches the correct service.
- [ ] Unknown route returns expected 404.
- [ ] Rate limit returns HTTP 429 after configured threshold.
- [ ] Unauthenticated protected request is rejected.
- [ ] Admin API is not reachable from the public entry point.
- [ ] etcd-backed configuration survives the intended restart/redeployment test.

Deliverable:
- One controlled external API entry point.

## Phase 5 — SkyWalking observability

**Estimated time:** 1 week

Prerequisites:
- All services reachable in Kubernetes.
- Basic understanding of traces, spans, metrics, and context propagation.
- Version compatibility checked for OAP, agents, frameworks, and OTLP.

Tasks:
- [ ] Deploy SkyWalking OAP.
- [ ] Deploy SkyWalking UI.
- [ ] Configure supported storage.
- [ ] Instrument NestJS services using a compatible Node.js agent or OpenTelemetry SDK.
- [ ] Instrument FastAPI using compatible Python OpenTelemetry instrumentation.
- [ ] Export traces to the supported SkyWalking OTLP receiver.
- [ ] Instrument outbound HTTP clients.
- [ ] Add trace/correlation IDs to structured logs.
- [ ] Configure APISIX and Istio telemetry integrations if supported by selected versions.
- [ ] Generate a booking workflow and inspect its trace.

Tests:
- [ ] A trace is created for a booking request.
- [ ] Trace context crosses Booking to Package Service.
- [ ] Notification processing can be correlated where context is propagated through the event.
- [ ] Service topology is visible.
- [ ] Slow and failed spans can be identified.
- [ ] No credentials or sensitive customer data appear in telemetry.

Deliverable:
- SkyWalking dashboard and saved trace evidence for a complete booking request.

## Phase 6 — Istio service mesh

**Estimated time:** 1–1.5 weeks

Prerequisites:
- Stable Kubernetes deployment.
- APISIX gateway already working.
- Understanding of sidecar proxies, mTLS, VirtualService, and DestinationRule.

Tasks:
- [ ] Install a pinned Istio version using the official installation profile.
- [ ] Enable sidecar injection for the application namespace.
- [ ] Restart workloads and verify Envoy sidecars.
- [ ] Enable and verify mTLS for intended service traffic.
- [ ] Add DestinationRules for service subsets.
- [ ] Configure connection-pool limits.
- [ ] Configure outlier detection.
- [ ] Configure safe request timeouts and retries.
- [ ] Deploy Package Service v1 and v2.
- [ ] Apply 90/10 VirtualService routing.
- [ ] Generate sufficient traffic and measure actual distribution.
- [ ] Configure and test fault injection.

Example verification commands:
```bash
kubectl get pods -n travelcloud
istioctl proxy-status
istioctl analyze -n travelcloud
```

Tests:
- [ ] Application pods have expected sidecars.
- [ ] mTLS is active for intended in-mesh connections.
- [ ] v1 and v2 subsets are correctly selected by labels.
- [ ] Canary traffic is approximately 90/10 over a sufficiently large sample.
- [ ] Unhealthy upstream behavior is bounded by configured policies.
- [ ] A fault-injection scenario produces the expected timeout/error behavior.

Deliverable:
- Working mesh, resilience policy, and 90/10 canary demonstration.

## Phase 7 — Performance and fault-injection experiments

**Estimated time:** 1 week

Prerequisites:
- Stable baseline deployment.
- k6 installed.
- Metrics and traces available.
- A written experiment protocol.

### Experiment matrix

| Run | Mesh | Fault | Purpose |
|---|---|---|---|
| A | Off | None | Baseline |
| B | On | None | Measure mesh overhead |
| C | Off | Delay | Observe unprotected behavior |
| D | On | Delay | Observe mesh policy behavior |
| E | Off | Error | Measure failure impact |
| F | On | Error | Measure resilience behavior |

Tasks:
- [ ] Create a k6 script for package reads and booking requests.
- [ ] Choose a fixed workload, e.g. fixed VUs and duration.
- [ ] Warm up the application before each measured run.
- [ ] Keep replicas, CPU/memory, DB state, and workload constant.
- [ ] Record P50, P95, P99, throughput, and error rate.
- [ ] Inject a fixed delay into a selected upstream.
- [ ] Inject a controlled error response.
- [ ] Repeat runs at least three times where practical.
- [ ] Export raw k6 JSON/CSV and SkyWalking evidence.
- [ ] Calculate percentiles from the raw observations or use k6's reported metrics.
- [ ] Explain limitations and environmental noise.

Example k6 command:
```bash
k6 run --vus 20 --duration 2m tests/performance/k6/booking.js
```

Do not use the example workload as a universal benchmark. Tune it to the capacity of your laptop or cluster.

Suggested result table:

| Scenario | P50 ms | P95 ms | P99 ms | RPS | Error % |
|---|---:|---:|---:|---:|---:|
| Mesh off / baseline | | | | | |
| Mesh on / baseline | | | | | |
| Mesh off / delay | | | | | |
| Mesh on / delay | | | | | |
| Mesh off / error | | | | | |
| Mesh on / error | | | | | |

Deliverable:
- Reproducible experiment scripts and completed results report.

## Phase 8 — AKS deployment

**Estimated time:** 4–7 days, depending on cloud access and credits

Prerequisites:
- Working local Kubernetes deployment.
- Azure subscription or approved student credits.
- Azure CLI, kubectl, and ACR access.

Tasks:
- [ ] Create a resource group.
- [ ] Create Azure Container Registry.
- [ ] Build and push versioned service images.
- [ ] Create AKS cluster with an appropriate student/lab size.
- [ ] Connect AKS to ACR.
- [ ] Configure identity and secrets safely.
- [ ] Deploy application manifests/Helm releases.
- [ ] Configure ingress and TLS.
- [ ] Use managed PostgreSQL/Redis for production-style deployment if budget allows.
- [ ] Configure Azure Blob Storage for images.
- [ ] Verify SkyWalking and Istio operation in the selected AKS topology.
- [ ] Capture architecture and deployment evidence.
- [ ] Delete or stop billable resources when the demonstration is finished.

Illustrative CLI sequence (choose region, names, SKU, and node count based on current Azure availability and budget):

```bash
az login
az group create --name rg-travelcloud --location <region>

az acr create \
  --resource-group rg-travelcloud \
  --name <uniqueRegistryName> \
  --sku Basic

az aks create \
  --resource-group rg-travelcloud \
  --name aks-travelcloud \
  --node-count 2 \
  --generate-ssh-keys \
  --attach-acr <uniqueRegistryName>

az aks get-credentials \
  --resource-group rg-travelcloud \
  --name aks-travelcloud

kubectl get nodes
```

These commands are a template, not a promise that the selected SKU, region, or configuration is available at a particular price. Check current Azure pricing and student credits before creating resources.

Deliverable:
- Cloud deployment accessible for a controlled demonstration.

## 3. Final demonstration script

Use this order during the viva/project demonstration:

1. Show two or three agencies and demonstrate tenant isolation.
2. Log in as an agency and create a travel package.
3. Open the public customer portal and book the package.
4. Show the booking record and asynchronous notification.
5. Show Docker Compose or Kubernetes deployment.
6. Call APIs through APISIX and demonstrate rate limiting.
7. Open SkyWalking and show the booking trace.
8. Show Istio sidecars and mTLS status.
9. Demonstrate 90/10 canary routing.
10. Inject delay/error and show the behavior.
11. Present P50/P95/P99 and error-rate comparisons.
12. Show AKS deployment if cloud access and budget permit.

## 4. Final submission checklist

### Application
- [ ] Next.js frontend.
- [ ] Four independently deployable services.
- [ ] PostgreSQL schemas and migrations.
- [ ] Redis cache/queue.
- [ ] Multi-tenant authorization and RLS tests.
- [ ] End-to-end booking flow.

### Cloud infrastructure
- [ ] Dockerfiles and Compose.
- [ ] Local Kubernetes manifests.
- [ ] APISIX and etcd.
- [ ] SkyWalking.
- [ ] Istio policies.
- [ ] AKS deployment evidence.

### Evaluation
- [ ] k6 test scripts.
- [ ] Fault-injection configurations.
- [ ] Raw result files.
- [ ] P50/P95/P99 analysis.
- [ ] Error-rate and throughput analysis.
- [ ] Final architecture and experiment report.

## 5. Scope control: what not to build initially

To finish the cloud-computing project, avoid expanding the product unnecessarily.

Do not initially build:
- Real payment gateway integration.
- Complex airline/hotel supplier integrations.
- Separate databases for every tenant.
- Kafka or multiple competing message brokers.
- Multi-region Kubernetes.
- A custom service discovery system.
- A custom authentication protocol.
- A full subscription billing engine.

Use a simulated payment status if the booking workflow needs one. Focus on tenant isolation, service boundaries, infrastructure behavior, and measurable experiments.

## 6. Key official references

- NestJS: https://docs.nestjs.com/
- Next.js: https://nextjs.org/docs
- FastAPI: https://fastapi.tiangolo.com/
- PostgreSQL: https://www.postgresql.org/docs/
- Redis: https://redis.io/docs/latest/
- Docker Compose: https://docs.docker.com/compose/
- Kubernetes: https://kubernetes.io/docs/
- kind: https://kind.sigs.k8s.io/
- APISIX: https://apisix.apache.org/docs/
- SkyWalking: https://skywalking.apache.org/docs/
- Istio: https://istio.io/latest/docs/
- k6: https://grafana.com/docs/k6/latest/
- AKS: https://learn.microsoft.com/azure/aks/
