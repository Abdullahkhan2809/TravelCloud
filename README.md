<div align="center">

<img alt="TravelCloud (EarthCon)" src="apps/web/public/earthcon-logo.png" width="140">

# TravelCloud

### Many travel agencies. One cloud-native platform.

Agencies publish guided trips, customers book them online, and every agency's data stays its own — running on Kubernetes behind an API gateway, traced end to end, and protected by a service mesh.

[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![NestJS 12](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-kind%20%7C%20AKS-326CE5?style=flat-square&logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![Istio](https://img.shields.io/badge/Istio-1.32-466BB0?style=flat-square&logo=istio&logoColor=white)](https://istio.io/)
[![APISIX](https://img.shields.io/badge/APISIX-3.21-E8433E?style=flat-square&logo=apache&logoColor=white)](https://apisix.apache.org/)
[![SkyWalking](https://img.shields.io/badge/SkyWalking-11-2C7BE5?style=flat-square&logo=apache&logoColor=white)](https://skywalking.apache.org/)

<sub><b>Cloud Computing project</b> · NUST Balochistan Campus · <a href="docs/report/travelcloud-report.tex">Project report</a> · <a href="infrastructure/kubernetes/README.md">Operations guide</a></sub>

</div>

<details>
<summary><strong>Screenshots</strong> — customer portal, booking, agency dashboard, SkyWalking traces and topology, experiment results</summary>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/landing.png" alt="Landing page" width="100%">
      <br/>
      <sub><b>Customer portal</b> — Sky-blue landing page with destination search, trip styles and the trips that agencies have published.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/package.png" alt="Package page" width="100%">
      <br/>
      <sub><b>Trip page</b> — Dates, price, itinerary and live seats left, fetched from package-service.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/checkout.png" alt="Checkout" width="100%">
      <br/>
      <sub><b>Booking without an account</b> — An idempotency key makes a double click or a retry safe: it can never take seats twice.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/dashboard.png" alt="Agency dashboard" width="100%">
      <br/>
      <sub><b>Agency dashboard</b> — Packages, bookings, customers, earnings and notifications for the signed-in agency only.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/skywalking-trace.png" alt="SkyWalking trace" width="100%">
      <br/>
      <sub><b>One booking, one trace</b> — APISIX → booking → package → PostgreSQL → Redis Stream → notification worker.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/skywalking-topology.png" alt="SkyWalking topology" width="100%">
      <br/>
      <sub><b>Service topology</b> — Built by SkyWalking from live traffic, with per-service latency and success rate.</sub>
    </td>
  </tr>
</table>

</details>

## A travel agency platform, built the cloud-native way

A small travel agency wants a booking site, not a server to look after. **TravelCloud** (customer brand **EarthCon**) gives every agency its own space on one shared platform. An agency registers, adds trips with dates, price, seats and an itinerary, and publishes them. Customers find a trip, book seats without creating an account, and the agency confirms the booking from its dashboard. Tenant isolation is enforced twice: in the services and in PostgreSQL itself, so a missing filter in a query cannot leak another agency's data.

The same product runs unchanged on Docker Compose, on a local Kubernetes cluster and on Azure Kubernetes Service. One script deploys each environment, and a smoke test checks every layer.

## What you get

| | | |
| :--- | :--- | :--- |
| **🏢 MULTI-TENANT** — Every agency's packages, bookings and customers are isolated by JWT claims *and* row-level security | **🧳 BOOK IN SECONDS** — Public trip catalogue, live seats left, guest checkout, and overbooking is impossible | **📨 ASYNC NOTIFICATIONS** — Booking events flow through Redis Streams to a FastAPI worker that sends the emails |
| **🚪 ONE FRONT DOOR** — APISIX gateway with etcd routes, edge auth, per-client rate limiting, and a 404 for every internal path | **🔭 SEE EVERY REQUEST** — SkyWalking follows one booking across the gateway, three services, the database and the queue | **🛡️ SELF-PROTECTING TRAFFIC** — Istio mTLS, a 90/10 canary, timeouts, retries, circuit breaking and fault injection |

<details>
<summary><strong>Explore everything TravelCloud includes</strong></summary>

### 🧳 For customers

- **Trip catalogue**: Browse every published trip from all agencies, search by destination, and see the dates, duration, price and seats left before booking.
- **Guest checkout**: Book one or more seats with a name and an email. No account needed.
- **Safe retries**: Every booking carries an `Idempotency-Key`. Sending the same booking twice returns the first one instead of reserving more seats.
- **Confirmation emails**: The booking starts as *pending*. The customer gets an email when it is created, confirmed or cancelled.

### 🏢 For agencies

- **Self-service sign-up**: Create an agency and its owner account in one step and get a JWT session.
- **Package editor**: Title, destination, dates, capacity, price and currency, a day-by-day itinerary, and an optional `https://` cover photo. Publish or unpublish at any time.
- **Dashboard**: Packages, bookings (confirm or cancel), customers, reports, billing, team, notifications and settings, all scoped to the signed-in agency.

### 🔐 Multi-tenancy and security

- **Two layers of isolation**: The tenant comes only from the verified JWT, never from the request body or the query string. PostgreSQL RLS policies check `app.tenant_id`, which is set per transaction, and the app's database role cannot bypass them.
- **Tested both ways**: API tests and database tests prove that tenant B cannot read, edit, publish, delete or list tenant A's data, even with a forged token or a query that forgets its filter.
- **No secrets in git**: Every deploy script generates random passwords into gitignored files. Only placeholders are committed.

### 🚪 Gateway (APISIX + etcd)

- **Routes stored in etcd**: The routes survive restarts and are written by a Kubernetes Job through the Admin API.
- **Edge authentication**: Agency routes call `agency-service /auth/me` (`forward-auth`) before they reach a service. The services still check the token themselves.
- **Rate limiting**: Login and register are limited to 20 requests per minute per client.
- **Private Admin API**: It is a ClusterIP service with an IP allow list and is never reachable from outside the cluster.

### 🔭 Observability (SkyWalking)

- **End-to-end traces**: The Node.js and Python agents instrument HTTP, PostgreSQL and Redis. The trace context travels inside the Redis Stream message, so the notification worker continues the booking trace.
- **Privacy**: SQL parameters and log shipping are switched off, so no customer data reaches the tracing backend.
- **Private UI**: Horizon UI with a generated admin password, reached through `kubectl port-forward`.

### 🛡️ Service mesh (Istio)

- **STRICT mTLS** in the `travelcloud` namespace: a plain-text call from outside the mesh is refused.
- **Canary release**: `package-service` v1 and v2, split 90/10. Each response carries an `x-app-version` header, so the split can be counted.
- **Resilience**: Reads have a 5 s timeout and 2 retries. Writes are retried only when the request never reached a pod, so a seat is never reserved twice. Circuit breaking and outlier ejection protect a failing pod.
- **Fault injection**: The `x-fault: delay` or `x-fault: abort` header lets you show the policies live.

### 📊 Measured, not claimed (k6)

- **Six-run experiment matrix**: Mesh off or on, crossed with no fault, a delay or an error. Every run has a warm-up and is repeated three times.
- **Fair faults**: The fault is injected *inside* package-service, so the runs with and without the mesh face the same failure.
- **Raw data kept**: A summary JSON per run, CSV of every request, and a generated results table.

### ☁️ Cloud (AKS)

- **One command**: `scripts/aks-up.sh` creates the resource group, ACR and AKS, pushes versioned images and deploys the same stack.
- **HTTPS**: Azure DNS name plus a Let's Encrypt certificate, issued by a Job and stored in APISIX.
- **Billing stops**: `scripts/aks-down.sh` deletes everything (it asks you to type the resource group name first).

</details>

## Quick Start

You need [Docker](https://docs.docker.com/get-docker/) with Compose, [Node.js](https://nodejs.org/) 24 and Git Bash (on Windows) or any Bash shell.

**1. Docker Compose (simplest):**

```bash
cp infrastructure/docker/.env.example infrastructure/docker/.env   # replace every value
docker compose -f infrastructure/docker/compose.yaml up -d --build --wait
scripts/docker-smoke.sh
```

Open **[`http://localhost:3000`](http://localhost:3000)**, register an agency, publish a trip and book it. Only the web app is published to the host. The services, PostgreSQL and Redis stay on the internal network.

**2. Local Kubernetes with the full platform (kind + Istio + APISIX + SkyWalking):**

```bash
scripts/k8s-up.sh            # builds, creates the cluster, deploys everything
```

Open **[`http://localhost:8080`](http://localhost:8080)** (through APISIX).

<details>
<summary><strong>Requirements, checks, experiments and AKS</strong></summary>

- **Hardware**: The full kind stack uses about 6 GB of RAM. Give Docker Desktop 8 GB or more, plus 4 or more CPUs.
- **Tools**: [kind](https://kind.sigs.k8s.io/), [kubectl](https://kubernetes.io/docs/tasks/tools/) and [Helm](https://helm.sh/). `k8s-up.sh` downloads `istioctl` itself into the gitignored `.tools/` and checks its checksum.
- **Checks** (run them after `k8s-up.sh`):
  ```bash
  scripts/apisix-smoke.sh       # routes, 401 at the edge, 429 rate limit, Admin API not exposed
  scripts/skywalking-smoke.sh   # one booking traced end to end, topology
  scripts/istio-smoke.sh        # sidecars, mTLS, 90/10 canary, faults, Envoy policies
  scripts/k8s-smoke.sh          # rolling update and PostgreSQL restart without errors
  ```
- **SkyWalking UI**: `kubectl --context kind-travelcloud -n observability port-forward svc/skywalking-skywalking-helm-ui 8081:80`, then open http://localhost:8081 and sign in as `admin` with the password in `infrastructure/skywalking/.env.ui`.
- **Experiments**: `scripts/experiments.sh` runs the matrix (about 55 minutes). Shorter trial: `REPEATS=1 DURATION=30s WARMUP=10s scripts/experiments.sh A B`. k6 runs in Docker, so there is nothing to install.
- **Azure**: `az login`, then `scripts/aks-up.sh`, and `scripts/aks-down.sh` when you are done. Azure for Students allows only certain regions and 6 vCPU per region. The script uses one `Standard_B4as_v2` node in `indiasouthcentral`.
- **Remove the local cluster** (this deletes its data): `kind delete cluster --name travelcloud`.

</details>

## Tech Stack

| Layer | Stack | Role |
| :--- | :--- | :--- |
| **Frontend** | [![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/) [![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/) | Customer portal and agency dashboard. Same-origin `/api/v1` calls, Motion page transitions |
| **Services** | [![NestJS 12](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/) [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/) | `agency` (tenants, auth), `package` (trips, seats), `booking` (bookings) and the Python `notification` worker |
| **Data** | [![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/) [![Prisma 7](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/) [![Redis 7](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/) | One database with a schema per service and row-level security. Redis Streams for booking events |
| **Platform** | [![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/) [![Kubernetes 1.37](https://img.shields.io/badge/Kubernetes-1.37-326CE5?style=flat-square&logo=kubernetes&logoColor=white)](https://kubernetes.io/) [![Helm](https://img.shields.io/badge/Helm-0F1689?style=flat-square&logo=helm&logoColor=white)](https://helm.sh/) | Compose for development, Kustomize overlays for kind and AKS |
| **Edge & Mesh** | [![APISIX 3.21](https://img.shields.io/badge/APISIX-3.21-E8433E?style=flat-square&logo=apache&logoColor=white)](https://apisix.apache.org/) [![etcd](https://img.shields.io/badge/etcd-419EDA?style=flat-square&logo=etcd&logoColor=white)](https://etcd.io/) [![Istio 1.32](https://img.shields.io/badge/Istio-1.32-466BB0?style=flat-square&logo=istio&logoColor=white)](https://istio.io/) | Gateway routes, edge auth, rate limit. mTLS, canary, retries, circuit breaking, faults |
| **Observability & Load** | [![SkyWalking 11](https://img.shields.io/badge/SkyWalking-11-2C7BE5?style=flat-square&logo=apache&logoColor=white)](https://skywalking.apache.org/) [![k6](https://img.shields.io/badge/k6-2.4-7D64FF?style=flat-square&logo=k6&logoColor=white)](https://grafana.com/docs/k6/) | Distributed tracing with BanyanDB storage. Load and fault experiments |
| **Cloud** | [![Azure AKS](https://img.shields.io/badge/Azure-AKS%20%7C%20ACR-0078D4?style=flat-square&logo=microsoftazure&logoColor=white)](https://learn.microsoft.com/azure/aks/) [![Let's Encrypt](https://img.shields.io/badge/Let's_Encrypt-003A70?style=flat-square&logo=letsencrypt&logoColor=white)](https://letsencrypt.org/) | Managed Kubernetes, private image registry, HTTPS |
| **Tests** | [![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/) [![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)](https://docs.pytest.org/) [![node:test](https://img.shields.io/badge/node:test-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/api/test.html) | Unit tests beside the code. Isolation, tracing and smoke tests against the running stack |

## Usage Examples

### 1. Publish a trip and book it through the gateway

```bash
GW=http://localhost:8080/api/v1
TOKEN=$(curl -s $GW/auth/register -H 'Content-Type: application/json' -d '{
  "agencyName": "Northern Trails", "agencySlug": "northern-trails-demo", "ownerName": "Owner",
  "email": "owner@northern-trails.example", "password": "a-long-password"}' | node -pe 'JSON.parse(fs.readFileSync(0)).accessToken')

PKG=$(curl -s $GW/packages -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{
  "title": "Hunza in Autumn", "slug": "hunza-autumn", "description": "Five days in the valley",
  "destination": "Hunza", "durationDays": 5, "price": 85000, "startDate": "2027-10-01", "capacity": 20}' \
  | node -pe 'JSON.parse(fs.readFileSync(0)).id')
curl -s -X POST $GW/packages/$PKG/publish -H "Authorization: Bearer $TOKEN" >/dev/null

# A customer books two seats, no account needed. Sending it twice returns the same booking.
curl -s $GW/bookings -H 'Content-Type: application/json' -H 'Idempotency-Key: demo-booking-0001' \
  -d "{\"packageId\": \"$PKG\", \"customerName\": \"Ayesha\", \"customerEmail\": \"ayesha@example.com\", \"seats\": 2}"
```

The booking then shows up in that agency's dashboard, and as one trace in SkyWalking.

### 2. Show the mesh at work

```bash
# 90/10 canary: count which version answered
for i in $(seq 100); do curl -s -o /dev/null -D - http://localhost:8080/api/v1/packages?limit=1 | grep -i x-app-version; done | sort | uniq -c

# Fault injection, for requests that carry the header only
curl -s -o /dev/null -w '%{http_code} after %{time_total}s\n' -H 'x-fault: delay' http://localhost:8080/api/v1/packages?limit=1
curl -s -o /dev/null -w '%{http_code}\n' -H 'x-fault: abort' http://localhost:8080/api/v1/packages?limit=1
```

## Results

Package reads through the gateway (20 VUs, 2 minutes, median of 3 repeats, single-node kind cluster on a laptop):

| Run | Mesh | Fault | P50 ms | P95 ms | P99 ms | RPS | Error % |
| :-: | :-: | :-- | --: | --: | --: | --: | --: |
| A | off | none | 57 | 179 | 319 | 115 | 0.00 |
| B | on | none | 102 | 379 | 502 | 85 | 0.00 |
| C | off | 2.5 s delay on 50 % | 341 | 2560 | 2646 | 14 | 0.00 |
| D | on | 2.5 s delay on 50 % | 2022 | 5013 | 5029 | 10 | 12.37 |
| E | off | 503 on 30 % | 27 | 120 | 259 | 139 | 30.42 |
| F | on | 503 on 30 % | 10 | 52 | 74 | 167 | 2.65 |

- **Cost of the mesh (A → B):** +45 ms median latency and −26 % throughput, because every request passes two extra Envoy proxies with mTLS on a shared laptop CPU.
- **Retries work (E → F):** Errors fell from 30.4 % to 2.65 %, close to the 0.3³ = 2.7 % you would expect with two retries.
- **A timeout can hurt (C → D):** With a 2 s per-try timeout against a 2.5 s delay, slow requests became failures (12.4 %, close to 0.5³). A timeout has to be set from the latency you have measured.

Full analysis and threats to validity: [project report](docs/report/travelcloud-report.tex). Raw data: [`docs/evidence/phase-7/`](docs/evidence/phase-7/).

## Project Structure

```text
apps/web/                  Next.js customer portal and agency dashboard
services/
  agency-service/          NestJS: tenants, owner accounts, login, JWT
  package-service/         NestJS: packages, itinerary, publication, seats
  booking-service/         NestJS: bookings, idempotency, confirm and cancel
  notification-service/    FastAPI API and Redis Streams worker
infrastructure/
  docker/                  Dockerfiles and Compose
  kubernetes/              base manifests, overlays (local = kind, aks)
  apisix/  skywalking/     Helm values, gateway routes
  istio/                   install profile, mesh policies
  azure/                   AKS gateway values, TLS Job
scripts/                   *-up.sh, *-smoke.sh, mesh.sh, experiments.sh, aks-down.sh
tests/                     tenant isolation, tracing, k6 workload
docs/                      evidence per phase, report, presentation prompt
```

## Documentation

- **Operations guide:** [`infrastructure/kubernetes/README.md`](infrastructure/kubernetes/README.md) — kind, gateway routes, tracing, mesh, experiments and AKS.
- **Architecture:** [`TravelCloud_Documentation_Pack/ARCHITECTURE.md`](TravelCloud_Documentation_Pack/ARCHITECTURE.md) · **Roadmap:** [`IMPLEMENTATION_ROADMAP.md`](TravelCloud_Documentation_Pack/IMPLEMENTATION_ROADMAP.md) · **Structure:** [`PROJECT_STRUCTURE.md`](TravelCloud_Documentation_Pack/PROJECT_STRUCTURE.md)
- **Project report (LaTeX):** [`docs/report/travelcloud-report.tex`](docs/report/travelcloud-report.tex)
- **Test evidence per phase:** [`docs/evidence/`](docs/evidence/)
- **Notification service:** [`services/notification-service/README.md`](services/notification-service/README.md)

## Limitations

- Each service runs as one replica, and AKS uses a single node, so there is no high availability.
- PostgreSQL and Redis run inside the cluster. They are not managed Azure services.
- The Let's Encrypt certificate is not renewed automatically (it lasts 90 days).
- The `x-fault` header must be stripped at the gateway before a public launch.
- The front end keeps the session token in `localStorage`.

## Contributing, License & Contact

- **Contributing:** This is a university project, but issues and pull requests are welcome. Never commit a `.env` file: copy the matching `.env.example` and keep real values local.
- **License:** No license has been chosen yet, so all rights are reserved by the author.
- **Contact:** Open an issue on [GitHub](https://github.com/Abdullahkhan2809/TravelCloud/issues).

<div align="center">
    <br/>
    <sub><b>Built by Abdullah Khan</b> · Cloud Computing · NUST Balochistan Campus, Quetta</sub>
</div>
