# TravelCloud — Project Structure

This document defines the recommended monorepo layout and the responsibility of each directory. Keep the structure practical: create directories when their implementation phase begins rather than generating hundreds of empty files.

## 1. Repository tree

```text
travelcloud/
├── apps/
│   └── web/                         # Next.js frontend
│       ├── public/
│       ├── src/
│       │   ├── app/
│       │   │   ├── (public)/
│       │   │   ├── (auth)/
│       │   │   ├── dashboard/
│       │   │   ├── admin/
│       │   │   └── api/             # BFF routes only if needed
│       │   ├── components/
│       │   │   ├── ui/
│       │   │   ├── layout/
│       │   │   └── forms/
│       │   ├── features/
│       │   │   ├── agencies/
│       │   │   ├── packages/
│       │   │   ├── bookings/
│       │   │   └── subscriptions/
│       │   ├── lib/
│       │   │   ├── api-client/
│       │   │   ├── auth/
│       │   │   └── validation/
│       │   └── types/
│       ├── tests/
│       ├── Dockerfile
│       └── package.json
│
├── services/
│   ├── agency-service/              # NestJS, port 3001
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   │   ├── guards/
│   │   │   │   ├── decorators/
│   │   │   │   ├── filters/
│   │   │   │   └── interceptors/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   │   ├── migrations/
│   │   │   │   └── database.module.ts
│   │   │   ├── auth/
│   │   │   ├── agencies/
│   │   │   ├── tenants/
│   │   │   ├── members/
│   │   │   ├── roles/
│   │   │   ├── subscriptions/
│   │   │   └── health/
│   │   ├── test/
│   │   ├── Dockerfile
│   │   ├── .dockerignore
│   │   └── package.json
│   │
│   ├── package-service/             # NestJS, port 3002
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   │   └── migrations/
│   │   │   ├── packages/
│   │   │   ├── destinations/
│   │   │   ├── itineraries/
│   │   │   ├── availability/
│   │   │   ├── media/
│   │   │   └── health/
│   │   ├── test/
│   │   ├── Dockerfile
│   │   ├── .dockerignore
│   │   └── package.json
│   │
│   ├── booking-service/             # NestJS, port 3003
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   │   └── migrations/
│   │   │   ├── bookings/
│   │   │   ├── package-client/
│   │   │   ├── idempotency/
│   │   │   ├── events/
│   │   │   └── health/
│   │   ├── test/
│   │   ├── Dockerfile
│   │   ├── .dockerignore
│   │   └── package.json
│   │
│   └── notification-service/        # FastAPI, port 3004
│       ├── app/
│       │   ├── main.py
│       │   ├── config.py
│       │   ├── api/
│       │   │   └── health.py
│       │   ├── consumers/
│       │   │   └── booking_events.py
│       │   ├── services/
│       │   │   ├── email_sender.py
│       │   │   └── notification_service.py
│       │   ├── repositories/
│       │   ├── schemas/
│       │   └── observability/
│       ├── tests/
│       ├── requirements.txt
│       ├── Dockerfile
│       └── .dockerignore
│
├── packages/                        # Shared code only when truly shared
│   ├── api-contracts/
│   │   ├── openapi/
│   │   └── events/
│   └── config/                      # Non-secret shared lint/config presets
│
├── infrastructure/
│   ├── docker/
│   │   ├── compose.yaml
│   │   ├── compose.observability.yaml
│   │   └── .env.example
│   │
│   ├── kubernetes/
│   │   ├── base/
│   │   │   ├── namespace.yaml
│   │   │   ├── agency/
│   │   │   ├── package/
│   │   │   ├── booking/
│   │   │   ├── notification/
│   │   │   ├── web/
│   │   │   ├── postgres/
│   │   │   └── redis/
│   │   └── overlays/
│   │       ├── local/
│   │       └── aks/
│   │
│   ├── apisix/
│   │   ├── values.yaml
│   │   ├── routes/
│   │   └── policies/
│   │
│   ├── istio/
│   │   ├── peer-authentication.yaml
│   │   ├── destination-rules/
│   │   ├── virtual-services/
│   │   ├── canary/
│   │   └── fault-injection/
│   │
│   ├── skywalking/
│   │   ├── values.yaml
│   │   └── dashboards/
│   │
│   └── azure/
│       ├── acr/
│       ├── aks/
│       └── storage/
│
├── tests/
│   ├── integration/
│   ├── end-to-end/
│   ├── tenant-isolation/
│   └── performance/
│       ├── k6/
│       ├── fault-scenarios/
│       └── results/
│
├── scripts/
│   ├── dev-up.sh
│   ├── dev-down.sh
│   ├── build-images.sh
│   ├── load-images-kind.sh
│   └── smoke-test.sh
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PROJECT_STRUCTURE.md
│   ├── IMPLEMENTATION_ROADMAP.md
│   ├── API_CONTRACTS.md
│   ├── DATABASE_DESIGN.md
│   ├── EXPERIMENT_REPORT.md
│   └── decisions/
│
├── .github/
│   └── workflows/
│       ├── ci-web.yml
│       ├── ci-services.yml
│       └── build-push-images.yml
│
├── .gitignore
├── README.md
└── Makefile
```

## 2. Directory ownership

| Directory | Responsibility |
|---|---|
| `apps/web` | Customer portal, agency dashboard, platform admin UI |
| `services/agency-service` | Agency, tenant, membership, role, subscription APIs |
| `services/package-service` | Package, itinerary, destination, availability APIs |
| `services/booking-service` | Booking lifecycle, validation, idempotency |
| `services/notification-service` | Queue consumer, email delivery, notification logs |
| `packages/api-contracts` | OpenAPI specifications and versioned event schemas |
| `infrastructure/docker` | Local Compose environment |
| `infrastructure/kubernetes` | Kubernetes base manifests and environment overlays |
| `infrastructure/apisix` | APISIX installation values and route/policy configuration |
| `infrastructure/istio` | Mesh policies, traffic shifting, fault injection |
| `infrastructure/skywalking` | Observability deployment configuration |
| `infrastructure/azure` | AKS, ACR, and cloud storage configuration |
| `tests` | Cross-service, tenant-isolation, E2E, and load tests |
| `scripts` | Repeatable developer and deployment commands |
| `docs` | Architecture, decisions, API contracts, experiments |

## 3. Standard NestJS service module layout

Use this pattern within each NestJS feature module:

```text
packages/
├── packages.module.ts
├── packages.controller.ts
├── packages.service.ts
├── packages.repository.ts
├── dto/
│   ├── create-package.dto.ts
│   └── update-package.dto.ts
├── entities/
│   └── package.entity.ts
└── tests/
    └── packages.service.spec.ts
```

Responsibilities:
- Controller: HTTP input/output and status codes.
- Service: business rules and orchestration.
- Repository: persistence operations owned by this service.
- DTO: request validation.
- Entity/model: database representation.
- Tests: unit and integration tests.

Do not create a generic shared repository that lets every service access every schema.

## 4. Standard FastAPI service layout

```text
notification-service/
├── app/
│   ├── main.py
│   ├── config.py
│   ├── api/
│   ├── consumers/
│   ├── schemas/
│   ├── services/
│   ├── repositories/
│   └── observability/
├── tests/
├── requirements.txt
└── Dockerfile
```

Keep HTTP health endpoints separate from the queue consumer process. In production-like deployment, the API and worker may be separate Kubernetes Deployments using the same image but different commands.

## 5. Environment variables

Create `.env.example` files containing placeholders only. Never commit real `.env` files.

Common variables:
```dotenv
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://travelcloud:change_me@postgres:5432/travelcloud
REDIS_URL=redis://redis:6379/0
JWT_ISSUER=travelcloud-local
JWT_AUDIENCE=travelcloud-api
```

Service-specific settings should be named clearly:
```dotenv
PACKAGE_SERVICE_URL=http://package-service:3002
BOOKING_EVENTS_STREAM=booking-events
EMAIL_PROVIDER=console
```

Do not use `localhost` for container-to-container communication. Use Compose service names locally and Kubernetes DNS names in the cluster.

## 6. Naming and API conventions

- HTTP APIs use `/api/v1/...` at the gateway.
- Internal service paths may omit the external `/api/v1` prefix if consistently configured.
- IDs are UUIDs.
- Timestamps are UTC ISO-8601.
- Money uses decimal values plus an explicit currency code; avoid floating-point arithmetic for financial calculations.
- Use pagination for list endpoints.
- Use consistent error response shapes.
- Version event schemas.
- Include correlation/trace context in logs.

## 7. Repository rules

1. Each service owns its database schema and migrations.
2. Shared packages contain contracts, not business logic or database access.
3. Do not commit credentials, `.env`, kubeconfig, certificates, or private keys.
4. Pin container image versions; avoid `latest` for reproducible experiments.
5. Add health checks and graceful shutdown to every service.
6. Build each service image independently.
7. Keep local and AKS configuration in separate overlays.
8. Add tests before adding advanced infrastructure policies.
9. Document architectural changes in `docs/decisions/`.
10. Create files incrementally as their phase begins.
