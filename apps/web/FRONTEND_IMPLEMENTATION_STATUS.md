# Frontend implementation status

Brand: **EarthCon** (Urbanist; ink `#2b2b2b`, cream `#f6f1e3`, gold `#c9a64b`, gold-soft `#f3e3a8`, forest `#1f5d3a`, tokens in `app/globals.css`).
Missing backend pieces are listed in `API_INTEGRATION_TODO.md`.

## Shared building blocks

| Component | File |
| --- | --- |
| `Button`, `buttonClass()` (primary/accent/outline/ghost/danger) | `components/ui/Button.tsx` |
| `Field`, `inputClass` | `components/ui/Input.tsx` |
| `EmptyState`, `ErrorState`, `Skeleton`, `Loading`, `NotAvailable` | `components/ui/States.tsx` |
| `PageHeader` (title, breadcrumbs, action) | `components/ui/PageHeader.tsx` |
| `ConfirmDialog` (native `<dialog>`) | `components/ui/Modal.tsx` |
| `StatusBadge` | `components/bookings/StatusBadge.tsx` |
| Public `Navbar` / `BrandMark` / `Footer` | `components/layout/` |
| Dashboard `Sidebar` (collapsible, mobile drawer) / `Topbar` | `components/layout/` |
| `TripCard` (public), `PackageCard` (dashboard), `PackageForm`, `BookingForm` | `components/packages/`, `components/bookings/` |
| Server-side package reads | `lib/api/packages.ts` |

Not built, because nothing uses them yet: dropdown menu, tooltip, date picker, toast, generic data table, radio/checkbox components. Native controls are used instead.

## Routes

| Route | Status | Data |
| --- | --- | --- |
| `/` | Done | Live published packages |
| `/packages` | Done (search, duration, max price, sort, pagination) | Live, filtered server-side on first 100 |
| `/packages/[id]` | Done (itinerary, booking card, similar trips) | Live. Gallery/inclusions/agency info pending backend |
| `/booking/[packageId]` | Done (seats, contact, price summary, idempotent submit) | Live `POST /bookings` |
| `/booking/confirmation/[id]` | Done | From the just-made booking (see TODO) |
| `/my-account` | Honest "coming soon" | No customer accounts |
| `/my-account/bookings`, `/[id]`, `/profile` | Not built | Blocked on customer auth |
| `/login`, `/register` | Done (earlier) | Live |
| `/dashboard` | Done (stats, earnings, recent bookings, quick actions) | Live |
| `/dashboard/packages`, `/new`, `/[id]/edit` | Done (search, status tabs, publish/unpublish, delete with dialog) | Live |
| `/dashboard/bookings`, `/[id]` | Done (search, status tabs, confirm/cancel with dialog, detail) | Live |
| `/dashboard/customers`, `/[email]` | Done | Derived from bookings |
| `/dashboard/team` | Partial: you + role guide; invites disabled | Pending backend |
| `/dashboard/settings` | Done: account + agency details; branding/password pending | Live `PATCH /agencies/current` |
| `/dashboard/profile` | Redirects to settings | — |
| `/dashboard/reports` | Done (date range, revenue, status split, package performance) | Derived from latest 100 |
| `/dashboard/billing` | Honest "not available" | No billing backend |
| `/dashboard/notifications` | Stub (unchanged) | Not wired |
| `/platform`, `/agencies`, `/users`, `/plans`, `/subscriptions`, `/system` | UI shell, "integration pending", shows no data | No platform role |
| `/about` | Stub (unchanged, unlinked) | — |

## Verified

- `tsc --noEmit`, `eslint` (0 errors), `next build` pass.
- Screenshots in headless Edge at 1500px and 390px: landing, explore, detail, checkout → confirmation (real booking), dashboard overview/packages/bookings/booking detail/customers/reports/team/settings/billing, mobile drawer.
