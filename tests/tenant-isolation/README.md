# Tenant isolation tests

Two layers, both required by Phase 1:

| File | What it proves | Needs |
| --- | --- | --- |
| `api.test.mjs` | Through the HTTP APIs, agency B cannot read, edit, publish, delete or list agency A's packages and bookings; `tenantId` in a body or query string is ignored; a forged JWT is rejected. | agency (3001), package (3002), booking (3003) running |
| `rls.test.mjs` | Postgres row-level security holds even for queries with no tenant filter, and the app role (`travelcloud_app`) cannot bypass it. | Postgres with the package and booking migrations applied |

```bash
node --test tests/tenant-isolation/api.test.mjs

# Uses DATABASE_URL (app role) and MIGRATION_DATABASE_URL (owner) from the service .env
node --env-file=services/package-service/.env --test tests/tenant-isolation/rls.test.mjs
```

## How RLS is wired

- Migrations `*_enable_rls` in package-service and booking-service create the `travelcloud_app` role (NOLOGIN, no BYPASSRLS), enable + force RLS and add the policies.
- `scripts/db/setup-app-role.sh` gives that role a password and LOGIN (kept out of Git).
- Services connect as `travelcloud_app` (`DATABASE_URL`); `prisma migrate` uses the owner (`MIGRATION_DATABASE_URL`).
- `RlsInterceptor` stores the caller's tenant (from the verified JWT only) per request; `PrismaService.db` runs every query in a transaction that first sets `app.tenant_id` / `app.internal`. A query outside a request fails instead of running unscoped.
- `@RlsInternal()` marks the two cross-tenant paths: booking-service `POST /bookings` (public booking; tenant comes from package-service) and package-service `/internal/packages/*` (seat reserve/release, API-key guarded).
- agency-service is not under RLS: login has to look agencies up by slug before any tenant is known. Its tenant scoping is the `tenantId` from the JWT, covered by `api.test.mjs`.
