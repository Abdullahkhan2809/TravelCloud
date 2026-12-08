# API integration TODO

Frontend features that are blocked on backend work. The UI for each shows an honest
"Not available yet" state (`NotAvailable` in `components/ui/States.tsx`) instead of fake data.

## Agency service (3001)

| Needed | Used by | Notes |
| --- | --- | --- |
| `GET /agencies/current/members`, `POST /agencies/current/invitations`, role change, remove member | `/dashboard/team` | `AgencyMemberShip` exists in Prisma but has no endpoints. Invite must be OWNER/ADMIN only. |
| `PATCH /auth/me` (name), `POST /auth/change-password` | `/dashboard/settings` | Users cannot change their own name or password. |
| Agency logo / brand colour (+ file upload) | `/dashboard/settings` → Branding | Needs storage (`@nestjs/storage`). |
| Public agency profile `GET /agencies/:id/public` (name, contact) | `/packages/[id]` | Package detail cannot show who runs the trip; packages only carry `tenantId`. |
| Platform-operator role + admin endpoints (agencies, users across tenants) | `/platform/*` | Must be a separate role from agency OWNER/ADMIN. Until then `/platform` shows no data. |

## Package service (3002)

| Needed | Used by | Notes |
| --- | --- | --- |
| Query params on `GET /packages`: `maxPrice`, `minDays`/`maxDays`, `sort` | `/packages` | Filtering and sorting run in the web server on the first 100 matches (`shortcut:` comment in the page). |
| Query params on `GET /packages/mine`: `status`, `q` | `/dashboard/packages` | Filtered in the browser on the latest 100. |
| `GET /packages/by-slug/:slug` | `/packages/[slug]` | Detail route uses the id today (`/packages/[id]`) because lookup is by id only. |
| Package images (upload + `images[]` on the package) | Package cards, detail gallery | Cards use an earth-tone gradient per destination (`coverGradient`). |
| `inclusions[]`, `exclusions[]` on the package | Detail page, package form | Not in the schema. |
| Archive (`POST /packages/:id/archive`) | `/dashboard/packages` | Status `ARCHIVED` exists but there is no endpoint; only publish/unpublish/delete. |
| Block deleting a package that has bookings | Package form → Delete | `remove()` deletes even when bookings exist; the bookings keep a dangling `packageId`. |

## Booking service (3003)

| Needed | Used by | Notes |
| --- | --- | --- |
| Customer accounts / customer auth, `GET /me/bookings`, `GET /me/bookings/:id` | `/my-account`, `/my-account/bookings[/id]`, `/my-account/profile` | No customer identity exists; booking is guest-only. Only `/my-account` is built (honest state). |
| Public booking lookup by id + email (or a signed link) | `/booking/confirmation/[id]` | `GET /bookings/:id` needs an agency token, so the confirmation page shows data saved in `sessionStorage` right after booking; on reload in a new tab it falls back to "check your email". |
| Customers endpoint `GET /customers` (aggregated per email, paginated) | `/dashboard/customers[/email]` | Built in the browser from the latest 100 bookings. |
| Reporting endpoint (bookings/revenue by date range, per package) | `/dashboard`, `/dashboard/reports` | Computed in the browser from the latest 100 bookings/packages. |
| `q` search param on `GET /bookings` | `/dashboard/bookings` | Search runs in the browser on the loaded page. |
| Per-traveller passenger details | `/booking/[packageId]` | `CreateBookingDto` takes one name/email and a seat count only. |

## Not started (no backend at all)

- Billing, plans, subscriptions, invoices → `/dashboard/billing`, `/platform/plans`, `/platform/subscriptions`.
- Payments: checkout takes no payment; copy says so.
- Notifications in the dashboard (`/dashboard/notifications` is still a stub; notification-service exists but is not wired to the web app).
