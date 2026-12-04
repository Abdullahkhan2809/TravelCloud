# Package Service

NestJS service (port 3002) that owns travel packages: create, edit, publish/unpublish, archive, and the public catalogue. It does not issue tokens. It verifies access tokens issued by agency-service.

## Setup

```bash
cp .env.example .env        # set JWT_SECRET to the SAME value agency-service uses
npm install                 # also runs `prisma generate`
npm run prisma:migrate:dev  # creates the "packages" schema and table
npm run start:dev
```

`DATABASE_URL` must end in `?schema=packages`. That keeps this service's tables and its `_prisma_migrations` table out of `public`, where agency-service keeps its own. Without it, `prisma migrate dev` in this service would see agency-service's tables as drift and offer to reset the database.

## Auth

Every route needs `Authorization: Bearer <token from agency-service /auth/login>` unless it is marked `@Public()`.

- `request.user` is `{ userId, tenantId, role }`, taken from the verified `sub`, `tenantId` and `role` claims.
- The tenant is never read from the body, query or headers. `tenantId` in a body is rejected.
- Another tenant's package id returns 404, not 403.
- Any member (OWNER, ADMIN, MEMBER) can create, list and edit. Only OWNER and ADMIN can publish, unpublish and delete.

## Endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/packages` | member | body: `title, destination, durationDays, price ("1499.99"), currency ("PKR"), capacity`, optional `description, startDate, endDate` (YYYY-MM-DD) |
| GET | `/packages?page=&limit=&status=` | member | tenant's packages, archived hidden unless `status=ARCHIVED` |
| GET | `/packages/:packageId` | member | |
| PATCH | `/packages/:packageId` | member | any subset of the create fields |
| DELETE | `/packages/:packageId` | OWNER/ADMIN | soft delete (status `ARCHIVED`), 204 |
| POST | `/packages/:packageId/publish` | OWNER/ADMIN | 409 if already published, 400 if end date passed |
| POST | `/packages/:packageId/unpublish` | OWNER/ADMIN | back to `DRAFT` |
| GET | `/public/packages?page=&limit=&agencyId=&destination=` | none | published only |
| GET | `/public/packages/:packageId` | none | published only, `createdBy` hidden |
| GET | `/health/live`, `/health/ready` | none | ready checks the database |

List responses are `{ items, total, page, limit }`. `price` is returned as a decimal string.

## Tests

```bash
npm test
```
