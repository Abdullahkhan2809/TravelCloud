# TravelCloud — System Architecture

**Project:** TravelCloud  
**Type:** Multi-tenant, cloud-native Travel Agency SaaS  
**Status:** Architecture baseline / implementation guide  
**Primary stack:** Next.js, NestJS, FastAPI, PostgreSQL, Redis, Docker, Kubernetes, APISIX, etcd, Istio, Apache SkyWalking, AKS

---

## 1. Purpose and scope

TravelCloud is a SaaS platform through which multiple travel agencies can independently manage their profiles, travel packages, customers, and bookings using one shared application platform.

The cloud-computing project will evolve the same product through six infrastructure stages:

1. Containerized application running with Docker Compose.
2. Application deployed to local Kubernetes, then Azure Kubernetes Service (AKS).
3. APISIX API gateway backed by etcd.
4. Distributed tracing and service observability using Apache SkyWalking.
5. Istio service mesh for traffic management, resilience, and canary releases.
6. Controlled fault-injection and performance experiments.

The application must remain useful without the advanced infrastructure components. Each infrastructure phase adds a capability and a measurable demonstration.

## 2. Architecture decisions

| Area | Decision |
|---|---|
| Frontend | Next.js |
| Main backend | NestJS / TypeScript |
| Supporting backend | FastAPI / Python |
| Services | Agency, Package, Booking, Notification |
| Database | PostgreSQL |
| Cache and queue | Redis |
| Local containers | Docker Compose |
| Local Kubernetes | kind (preferred) |
| Cloud Kubernetes | AKS |
| API gateway | Apache APISIX |
| APISIX configuration store | etcd |
| Service mesh | Istio |
| Observability | Apache SkyWalking |
| Load testing | k6 |
| CI/CD | GitHub Actions |
| Package image storage | Azure Blob Storage in cloud; local S3-compatible or filesystem option for development |

### 2.1 Why four services?

The boundaries follow business capabilities rather than arbitrary technical layers.

- **Agency Service:** tenant lifecycle, agency profile, users, roles, and subscription plan.
- **Package Service:** destinations, package details, itinerary, price, availability, and publication.
- **Booking Service:** booking creation, booking lifecycle, cancellation, and booking status.
- **Notification Service:** email and in-app notification delivery, retry, and delivery logs.

Keep the existing Next.js and NestJS stack. FastAPI is used for the notification worker/service as the one Python service. Do not rewrite the entire backend in Python just to introduce another language.

## 3. High-level system context

```mermaid
flowchart TB
    Customer[Customer browser]
    AgencyUser[Agency dashboard user]
    PlatformAdmin[Platform administrator]

    Web[Next.js web application]
    Gateway[APISIX API Gateway]
    Agency[Agency Service - NestJS]
    Package[Package Service - NestJS]
    Booking[Booking Service - NestJS]
    Notify[Notification Service - FastAPI]
    DB[(PostgreSQL)]
    Redis[(Redis)]
    Blob[(Object / image storage)]
    Sky[SkyWalking OAP and UI]

    Customer --> Web
    AgencyUser --> Web
    PlatformAdmin --> Web
    Web --> Gateway
    Gateway --> Agency
    Gateway --> Package
    Gateway --> Booking
    Booking --> Package
    Booking --> Agency
    Booking --> Redis
    Redis --> Notify
    Agency --> DB
    Package --> DB
    Booking --> DB
    Notify --> DB
    Package --> Blob

    Agency -. telemetry .-> Sky
    Package -. telemetry .-> Sky
    Booking -. telemetry .-> Sky
    Notify -. telemetry .-> Sky
    Gateway -. telemetry .-> Sky
```

The diagram represents logical communication. In Kubernetes, services communicate through Kubernetes DNS names. Istio will later manage eligible service-to-service traffic.

## 4. Service boundaries and responsibilities

### 4.1 Agency Service — NestJS

**Default local port:** `3001`  
**Owns:** agency and identity-related business records.

Responsibilities:
- Agency registration and onboarding.
- Agency profile and settings.
- User membership and roles.
- Tenant lifecycle and status.
- Subscription plan and feature limits.
- Issuing or integrating with an authentication provider.

Suggested modules:
- `AuthModule`
- `AgenciesModule`
- `TenantsModule`
- `MembersModule`
- `RolesModule`
- `SubscriptionsModule`
- `HealthModule`

Suggested endpoints:
- `POST /agencies`
- `GET /agencies/me`
- `PATCH /agencies/me`
- `POST /auth/login` (only if local auth is implemented here)
- `GET /tenants/me/usage`
- `GET /health/live`
- `GET /health/ready`

### 4.2 Package Service — NestJS

**Default local port:** `3002`  
**Owns:** package and destination records.

Responsibilities:
- Create and edit travel packages.
- Store itinerary and destination details.
- Manage price, capacity, travel dates, and availability.
- Publish and unpublish packages.
- Provide public package browsing.

Suggested modules:
- `PackagesModule`
- `DestinationsModule`
- `ItinerariesModule`
- `AvailabilityModule`
- `MediaModule`
- `HealthModule`

Suggested endpoints:
- `POST /packages`
- `GET /packages`
- `GET /packages/:packageId`
- `PATCH /packages/:packageId`
- `POST /packages/:packageId/publish`
- `POST /packages/:packageId/unpublish`
- `GET /health/live`
- `GET /health/ready`

Public package reads must expose only published packages. Agency management routes must be tenant-scoped.

### 4.3 Booking Service — NestJS

**Default local port:** `3003`  
**Owns:** booking and booking lifecycle records.

Responsibilities:
- Create booking requests.
- Validate package state and availability with Package Service.
- Record booking status transitions.
- Support cancellation requests.
- Publish booking events for notifications.
- Prevent duplicate booking submissions through idempotency keys.

Suggested modules:
- `BookingsModule`
- `BookingValidationModule`
- `BookingStatusModule`
- `BookingEventsModule`
- `HealthModule`

Suggested endpoints:
- `POST /bookings`
- `GET /bookings/:bookingId`
- `GET /bookings` (agency-scoped)
- `PATCH /bookings/:bookingId/cancel`
- `GET /health/live`
- `GET /health/ready`

### 4.4 Notification Service — FastAPI

**Default local port:** `3004`  
**Owns:** notification delivery logs and retry state.

Responsibilities:
- Consume booking-created and booking-status events.
- Send email or in-app notifications.
- Retry transient delivery failures.
- Record delivery outcome.
- Expose health and metrics endpoints.

Suggested routes:
- `GET /health/live`
- `GET /health/ready`
- `POST /internal/notifications` (optional protected internal endpoint)

Prefer an asynchronous queue for notifications. For the first local milestone, Redis Streams or a Redis-backed task queue may be used. Choose one queue implementation and document it; do not mix several queue technologies unnecessarily.

## 5. Data architecture

### 5.1 Initial database strategy

Use one PostgreSQL server/cluster initially, with separate service-owned schemas:

- `agency`
- `packages`
- `bookings`
- `notifications`

Each service owns its schema and migrations. A service must not read or write another service's tables directly. Cross-service information is obtained through APIs or events.

This gives the student project a manageable local deployment while preserving service ownership. A later production evolution may move service databases to separate PostgreSQL instances.

### 5.2 Initial entity model

```mermaid
erDiagram
    AGENCIES ||--o{ MEMBERS : has
    AGENCIES ||--o{ PACKAGES : owns
    AGENCIES ||--o{ BOOKINGS : receives
    PACKAGES ||--o{ BOOKINGS : booked_for
    BOOKINGS ||--o{ NOTIFICATION_LOGS : triggers

    AGENCIES {
      uuid id PK
      string name
      string slug
      string status
      timestamp created_at
    }
    MEMBERS {
      uuid id PK
      uuid tenant_id FK
      string email
      string role
    }
    PACKAGES {
      uuid id PK
      uuid tenant_id
      string title
      numeric price
      string currency
      boolean published
    }
    BOOKINGS {
      uuid id PK
      uuid tenant_id
      uuid package_id
      string customer_email
      string status
      string idempotency_key
    }
    NOTIFICATION_LOGS {
      uuid id PK
      uuid tenant_id
      uuid booking_id
      string channel
      string status
    }
```

The ERD is a logical model. Each service should implement only the tables it owns. `tenant_id` references are logical identifiers across service boundaries, not permission to create cross-service foreign keys.

### 5.3 Tenant isolation

Use a shared-table, shared-database model initially. Every tenant-owned row must contain `tenant_id`.

Security requirements:
1. Derive tenant identity from a verified JWT claim or trusted identity context.
2. Never trust a tenant ID supplied only by the browser.
3. Authorize every tenant-scoped read, update, delete, and list operation.
4. Add database Row-Level Security (RLS) as defense in depth.
5. Set tenant context safely per transaction/connection and reset it before reuse.
6. Test cross-tenant access explicitly.
7. Keep platform-admin access separate and auditable.

Example policy pattern (adapt to the actual connection strategy):

```sql
ALTER TABLE packages.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE packages.packages FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON packages.packages
USING (
  tenant_id = current_setting('app.tenant_id', true)::uuid
)
WITH CHECK (
  tenant_id = current_setting('app.tenant_id', true)::uuid
);
```

Before running this policy, ensure application queries set `app.tenant_id` using a transaction-local setting such as `SET LOCAL app.tenant_id = '...'`. The application database role should not be a superuser or have `BYPASSRLS`. RLS does not replace application-level authorization.

### 5.4 Redis usage

Use Redis for:
- Cache of public package reads (with tenant/publication-aware cache keys).
- Rate-limit or short-lived coordination data if needed.
- Notification queue / stream.
- Idempotency keys with bounded expiry where appropriate.

Do not use Redis as the authoritative store for bookings, agency accounts, or payments.

### 5.5 Image storage

Store package image files in object storage, not PostgreSQL byte columns. Store object keys and metadata in the Package Service database. Use Azure Blob Storage in AKS; use a local development option during Compose development.

## 6. Request flows

### 6.1 Agency creates a package

```mermaid
sequenceDiagram
    actor AgencyUser
    participant Web as Next.js
    participant APISIX
    participant Agency as Agency Service
    participant Package as Package Service
    participant DB as PostgreSQL

    AgencyUser->>Web: Submit package form
    Web->>APISIX: POST /api/packages
    APISIX->>Agency: Validate identity / tenant context
    Agency-->>APISIX: Trusted identity context
    APISIX->>Package: Forward authenticated request
    Package->>Package: Authorize package:create
    Package->>DB: Insert package with tenant_id
    DB-->>Package: Created record
    Package-->>Web: 201 Created
```

For the first implementation, the gateway can validate JWTs, but each service must still perform authorization. Do not rely on a client-provided header such as `X-Tenant-ID` unless it is overwritten by a trusted gateway and protected from direct access.

### 6.2 Customer books a package

```mermaid
sequenceDiagram
    actor Customer
    participant Web as Next.js
    participant APISIX
    participant Booking as Booking Service
    participant Package as Package Service
    participant DB as PostgreSQL
    participant Redis
    participant Notify as Notification Service

    Customer->>Web: Confirm booking
    Web->>APISIX: POST /api/bookings
    APISIX->>Booking: Forward request + identity
    Booking->>Package: Check package and availability
    Package-->>Booking: Package details / availability
    Booking->>DB: Create pending/confirmed booking
    Booking->>Redis: Publish booking-created event
    Booking-->>Web: Booking accepted
    Redis-->>Notify: Deliver event
    Notify->>Notify: Send confirmation
    Notify->>DB: Record delivery result
```

Important implementation details:
- Use an idempotency key for booking creation.
- Define booking states and allowed transitions.
- Do not claim a booking is confirmed until the authoritative booking transaction succeeds.
- Make notification processing idempotent because queues can deliver messages more than once.
- If package capacity must be reserved atomically across services, use a reservation/hold workflow with expiry rather than pretending a distributed transaction exists.

### 6.3 Synchronous versus asynchronous communication

| Interaction | Pattern |
|---|---|
| Browser to backend | HTTP through APISIX |
| Booking to Package for validation | Synchronous HTTP initially |
| Booking to Notification | Asynchronous Redis queue/event |
| Service to PostgreSQL | Service-owned database schema |
| Telemetry export | OTLP / supported SkyWalking integration |

Avoid creating long chains of synchronous service calls. Keep the booking flow small and add timeouts to outbound requests.

## 7. API gateway architecture — APISIX and etcd

APISIX is the north-south entry point for application APIs.

Example public routes:

| Public route | Upstream |
|---|---|
| `/api/agencies/*` | `agency-service:3001` |
| `/api/packages/*` | `package-service:3002` |
| `/api/bookings/*` | `booking-service:3003` |

Responsibilities:
- Path-based routing.
- JWT/authentication policy at the edge.
- Rate limiting.
- Request size limits.
- Access logging.
- Upstream health and load balancing.

Use etcd-backed APISIX mode for this project so the configuration-store requirement is demonstrable. Keep APISIX Admin API private; never expose it publicly. Store its admin key in Kubernetes Secrets, not Git.

APISIX and Istio are not interchangeable:
- APISIX: external API gateway / north-south traffic.
- Istio: internal service-to-service traffic / east-west traffic.
- Avoid routing the same request through multiple gateways without a clear reason.

## 8. Kubernetes architecture

Suggested namespaces:

| Namespace | Workloads |
|---|---|
| `travelcloud` | Next.js and four application services |
| `data` | PostgreSQL and Redis for local academic deployment |
| `apisix` | APISIX and etcd |
| `istio-system` | Istio control plane |
| `observability` | SkyWalking OAP, UI, and storage |

For local kind:
- Build images locally.
- Load images into kind.
- Deploy with Kubernetes manifests or Helm.
- Use PersistentVolumes for local database experiments.
- Use Kubernetes Secrets for credentials.

For AKS:
- Push images to Azure Container Registry (ACR).
- Use managed identity where applicable.
- Prefer managed PostgreSQL and managed Redis for a production-style extension.
- Use Azure Blob Storage for package images.
- Configure resource requests/limits and network access.
- Do not expose databases publicly.

Do not assume local YAML can be copied to AKS unchanged. Keep environment-specific values separate.

## 9. Istio architecture

Enable sidecar injection for the application namespace after the plain Kubernetes deployment works.

Demonstrations:
1. mTLS between mesh workloads.
2. Request timeouts and retries where safe.
3. Connection-pool limits and outlier detection.
4. Version-based routing for Package Service.
5. 90/10 canary traffic split.

Canary prerequisites:
- Both v1 and v2 pods must be healthy.
- Label workloads consistently, e.g. `app: package-service`, `version: v1|v2`.
- Create a DestinationRule with subsets `v1` and `v2`.
- Create a VirtualService with 90 and 10 weights.
- Generate enough requests and verify observed distribution statistically.
- Keep database schema compatible between versions during rollout.

Circuit-breaking note: Istio connection-pool limits and outlier detection are separate controls. Configure and test both; do not describe one setting as a complete circuit breaker.

## 10. Observability architecture — SkyWalking

Deploy:
- SkyWalking OAP server.
- SkyWalking UI.
- Supported storage backend.
- Node.js instrumentation for NestJS services.
- Python instrumentation for FastAPI.
- APISIX and Istio telemetry integration where supported by the selected versions.

For application traces, use compatible agents or OpenTelemetry instrumentation exporting to SkyWalking's supported receiver. Verify the exact compatibility matrix for the selected SkyWalking, agent, framework, and OTLP versions before pinning dependencies.

Required trace context:
- A request entering APISIX should retain trace context as it crosses services.
- Instrument outbound HTTP calls.
- Instrument PostgreSQL and Redis where supported.
- Use structured logs with trace IDs where practical.
- Do not put secrets, full payment data, or sensitive personal information into spans.

Dashboard acceptance:
- Service topology is visible.
- A booking trace can be opened.
- Service spans and durations are visible.
- Failed spans can be identified.
- Latency and error trends can be reviewed.

## 11. Reliability, security, and operations

Minimum requirements:
- Liveness and readiness endpoints for all services.
- Resource requests and limits.
- Graceful shutdown.
- Request timeouts.
- Bounded retries only for safe/idempotent operations.
- Idempotent booking and notification processing.
- Database migrations run as controlled jobs, not on every replica startup.
- Secrets never committed to Git.
- TLS at external boundaries.
- Authorization enforced in services.
- Audit events for agency membership and booking status changes.
- Backups and restore procedure for persistent data.

## 12. Performance experiment design

The experiment must compare equivalent workloads.

Independent variables:
- Istio disabled versus enabled.
- Normal service versus injected delay.
- Normal service versus injected errors.
- Optional: baseline versus configured resilience policies.

Controlled variables:
- Same machine/cluster.
- Same service image and application code.
- Same replica count.
- Same CPU/memory limits.
- Same database and cache state.
- Same k6 script, VUs, duration, and warm-up.
- Same request mix.

Measurements:
- P50, P95, P99 request latency.
- Throughput (requests/second).
- HTTP error rate.
- CPU and memory consumption.
- Service-to-service latency where trace data is available.

Do not assume the mesh reduces latency. It adds proxy overhead; its value is traffic policy, observability integration, and resilience. Report measured trade-offs.

## 13. Architecture acceptance criteria

The architecture is considered implemented when:
- Three agencies can use the platform without seeing one another's private data.
- Each service owns its data and migrations.
- A customer can browse a published package and submit a booking.
- Booking notification is asynchronous and retryable.
- All APIs are reachable through APISIX, not direct public service ports.
- The same application can be deployed to local Kubernetes and AKS.
- SkyWalking shows a trace across the booking workflow.
- Istio can route 90/10 between package versions.
- Fault-injection experiments are repeatable and documented.
- The final report includes measured P50/P95/P99 and error rates.
