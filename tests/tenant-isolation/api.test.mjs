// Black-box tenant isolation tests against the running services.
//   node --test tests/tenant-isolation/api.test.mjs
// Needs agency (3001), package (3002) and booking (3003) services and their DB.
// Creates two throwaway agencies with random slugs on every run.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const AGENCY = process.env.AGENCY_API ?? 'http://localhost:3001';
const PACKAGES = process.env.PACKAGE_API ?? 'http://localhost:3002';
const BOOKINGS = process.env.BOOKING_API ?? 'http://localhost:3003';

async function call(method, url, { token, body, headers = {} } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function registerAgency(label) {
  const slug = `iso-${label}-${randomUUID().slice(0, 8)}`;
  const res = await call('POST', `${AGENCY}/auth/register`, {
    body: { agencyName: `Isolation ${label}`, agencySlug: slug, ownerName: `Owner ${label}`, email: `${slug}@example.com`, password: 'password123' },
  });
  assert.equal(res.status, 201, `register ${label}: ${JSON.stringify(res.body)}`);
  return { token: res.body.accessToken, tenantId: res.body.agency.id, name: res.body.agency.name };
}

function packageBody(title, extra = {}) {
  const start = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
  return { title, slug: `${title.toLowerCase().replace(/\W+/g, '-')}-${randomUUID().slice(0, 6)}`, description: 'Isolation test', destination: 'Testland', durationDays: 3, price: 1000, startDate: start, capacity: 10, ...extra };
}

let A, B, pkgA, pkgB, bookingA;

before(async () => {
  A = await registerAgency('a');
  B = await registerAgency('b');
  pkgA = (await call('POST', `${PACKAGES}/packages`, { token: A.token, body: packageBody('A Trip') })).body;
  pkgB = (await call('POST', `${PACKAGES}/packages`, { token: B.token, body: packageBody('B Trip') })).body;
  assert.ok(pkgA.id && pkgB.id, 'packages created');
  assert.equal((await call('POST', `${PACKAGES}/packages/${pkgA.id}/publish`, { token: A.token })).status, 200);
  const booked = await call('POST', `${BOOKINGS}/bookings`, {
    headers: { 'Idempotency-Key': `iso-${randomUUID()}` },
    body: { packageId: pkgA.id, customerName: 'Cross Tenant', customerEmail: 'cross@example.com', seats: 1 },
  });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  bookingA = booked.body;
});

after(async () => {
  // Cancel first so the seat goes back, then remove both packages.
  if (bookingA) await call('PATCH', `${BOOKINGS}/bookings/${bookingA.id}/cancel`, { token: A.token });
  if (pkgA) await call('DELETE', `${PACKAGES}/packages/${pkgA.id}`, { token: A.token });
  if (pkgB) await call('DELETE', `${PACKAGES}/packages/${pkgB.id}`, { token: B.token });
});

test('booking takes its tenant from the package, not the customer', () => {
  assert.equal(bookingA.tenantId, A.tenantId);
});

test('tenant B cannot read, edit, publish or delete tenant A packages', async () => {
  // B's draft is invisible to A too (drafts are not public).
  assert.equal((await call('GET', `${PACKAGES}/packages/${pkgB.id}`, { token: A.token })).status, 404);
  assert.equal((await call('PATCH', `${PACKAGES}/packages/${pkgA.id}`, { token: B.token, body: { title: 'Hijacked' } })).status, 404);
  assert.equal((await call('POST', `${PACKAGES}/packages/${pkgA.id}/unpublish`, { token: B.token })).status, 404);
  assert.equal((await call('POST', `${PACKAGES}/packages/${pkgB.id}/publish`, { token: A.token })).status, 404);
  assert.equal((await call('DELETE', `${PACKAGES}/packages/${pkgA.id}`, { token: B.token })).status, 404);
  const still = await call('GET', `${PACKAGES}/packages/${pkgA.id}`, { token: A.token });
  assert.equal(still.status, 200);
  assert.equal(still.body.title, 'A Trip');
});

test('package lists ignore a manipulated tenantId filter', async () => {
  const mine = await call('GET', `${PACKAGES}/packages/mine?limit=100&tenantId=${A.tenantId}`, { token: B.token });
  assert.equal(mine.status, 200);
  const ids = mine.body.items.map((p) => p.id);
  assert.ok(ids.includes(pkgB.id));
  assert.ok(!ids.includes(pkgA.id), 'A package leaked into B list');
  assert.ok(mine.body.items.every((p) => p.tenantId === B.tenantId));
});

test('a tenantId in the create body is ignored', async () => {
  const res = await call('POST', `${PACKAGES}/packages`, { token: B.token, body: packageBody('Spoof', { tenantId: A.tenantId }) });
  assert.equal(res.status, 201);
  assert.equal(res.body.tenantId, B.tenantId);
  await call('DELETE', `${PACKAGES}/packages/${res.body.id}`, { token: B.token });
});

test('tenant B cannot see or change tenant A bookings', async () => {
  const list = await call('GET', `${BOOKINGS}/bookings?limit=100&tenantId=${A.tenantId}`, { token: B.token });
  assert.ok([200, 400].includes(list.status));
  if (list.status === 200) assert.ok(!list.body.items.some((b) => b.id === bookingA.id), 'A booking leaked into B list');
  assert.equal((await call('GET', `${BOOKINGS}/bookings/${bookingA.id}`, { token: B.token })).status, 404);
  assert.equal((await call('PATCH', `${BOOKINGS}/bookings/${bookingA.id}/confirm`, { token: B.token })).status, 404);
  assert.equal((await call('PATCH', `${BOOKINGS}/bookings/${bookingA.id}/cancel`, { token: B.token })).status, 404);
  const own = await call('GET', `${BOOKINGS}/bookings/${bookingA.id}`, { token: A.token });
  assert.equal(own.status, 200);
  assert.equal(own.body.status, 'PENDING');
});

test('updating the current agency only touches the caller', async () => {
  const res = await call('PATCH', `${AGENCY}/agencies/current`, { token: B.token, body: { name: 'B Renamed' } });
  assert.equal(res.status, 200);
  const a = await call('GET', `${AGENCY}/agencies/current`, { token: A.token });
  assert.equal(a.body.name, A.name);
});

test('a token with a forged tenantId is rejected', async () => {
  const [header, payload, signature] = B.token.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  const forged = Buffer.from(JSON.stringify({ ...claims, tenantId: A.tenantId })).toString('base64url');
  const token = `${header}.${forged}.${signature}`;
  assert.equal((await call('GET', `${PACKAGES}/packages/mine`, { token })).status, 401);
  assert.equal((await call('GET', `${BOOKINGS}/bookings`, { token })).status, 401);
  assert.equal((await call('GET', `${AGENCY}/agencies/current`, { token })).status, 401);
});
