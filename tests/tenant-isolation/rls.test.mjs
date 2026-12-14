// Database-level row-level security tests: they talk to Postgres directly,
// bypassing the services, to prove the policies hold even if app code forgets
// its tenantId filter.
//
//   APP_DATABASE_URL=postgresql://travelcloud_app:...@localhost:5432/travelcloud \
//   ADMIN_DATABASE_URL=postgresql://travelcloud:...@localhost:5432/travelcloud \
//   node --test tests/tenant-isolation/rls.test.mjs
//
// (Locally: node --env-file=services/package-service/.env ... works too, it maps
// DATABASE_URL / MIGRATION_DATABASE_URL.) Seeds rows with random ids and deletes them after.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../services/package-service/package.json', import.meta.url));
const { Client } = require('pg');

// Prisma's ?schema= is not a libpq option; tables are schema-qualified below.
const clean = (url) => { const u = new URL(url); u.searchParams.delete('schema'); return u.toString(); };
const APP_URL = clean(process.env.APP_DATABASE_URL ?? process.env.DATABASE_URL);
const ADMIN_URL = clean(process.env.ADMIN_DATABASE_URL ?? process.env.MIGRATION_DATABASE_URL);

const A = randomUUID(), B = randomUUID();
const ids = { aDraft: randomUUID(), bDraft: randomUUID(), bPublished: randomUUID(), aBooking: randomUUID(), bBooking: randomUUID() };
let admin, app;

async function asTenant(tenantId, sql, params = [], internal = false) {
  await app.query('BEGIN');
  try {
    await app.query("SELECT set_config('app.tenant_id', $1, true), set_config('app.internal', $2, true)", [tenantId ?? '', internal ? 'on' : 'off']);
    return await app.query(sql, params);
  } finally {
    await app.query('ROLLBACK');
  }
}

const seeded = (rows) => rows.map((r) => r.id).filter((id) => Object.values(ids).includes(id)).sort();

before(async () => {
  admin = new Client({ connectionString: ADMIN_URL });
  app = new Client({ connectionString: APP_URL });
  await admin.connect();
  await app.connect();
  const pkg = `INSERT INTO packages.packages (id, "tenantId", title, slug, description, destination, "durationDays", "startDate", "endDate", capacity, price, status, "updatedAt")
               VALUES ($1, $2, 'RLS test', $3, 'x', 'x', 1, CURRENT_DATE + 30, CURRENT_DATE + 30, 5, 1, $4, now())`;
  await admin.query(pkg, [ids.aDraft, A, `rls-${ids.aDraft}`, 'DRAFT']);
  await admin.query(pkg, [ids.bDraft, B, `rls-${ids.bDraft}`, 'DRAFT']);
  await admin.query(pkg, [ids.bPublished, B, `rls-${ids.bPublished}`, 'PUBLISHED']);
  const bk = `INSERT INTO bookings.bookings (id, "tenantId", "packageId", "packageTitle", "unitPrice", "totalPrice", currency, "customerName", "customerEmail", seats, "idempotencyKey", "updatedAt")
              VALUES ($1, $2, $3, 'RLS test', 1, 1, 'PKR', 'x', 'x@example.com', 1, $4, now())`;
  await admin.query(bk, [ids.aBooking, A, ids.aDraft, `rls-${ids.aBooking}`]);
  await admin.query(bk, [ids.bBooking, B, ids.bDraft, `rls-${ids.bBooking}`]);
});

after(async () => {
  await admin?.query('DELETE FROM bookings.bookings WHERE id = ANY($1)', [[ids.aBooking, ids.bBooking]]);
  await admin?.query('DELETE FROM packages.packages WHERE id = ANY($1)', [[ids.aDraft, ids.bDraft, ids.bPublished]]);
  await admin?.end();
  await app?.end();
});

test('the app role cannot bypass RLS', async () => {
  const { rows: [role] } = await app.query('SELECT current_user AS name, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user');
  assert.equal(role.name, 'travelcloud_app');
  assert.equal(role.rolsuper, false);
  assert.equal(role.rolbypassrls, false);
  // Turning row_security off is refused for a filtered query, not silently honoured.
  await assert.rejects(app.query('SET row_security = off; SELECT * FROM packages.packages'), /row-level security/);
  await app.query('RESET row_security');
  // Only the table owner may disable RLS.
  await assert.rejects(app.query('ALTER TABLE packages.packages DISABLE ROW LEVEL SECURITY'), /must be owner/);
});

test('without a tenant only published packages and no bookings are visible', async () => {
  const p = await asTenant(null, 'SELECT id FROM packages.packages');
  assert.deepEqual(seeded(p.rows), [ids.bPublished]);
  const b = await asTenant(null, 'SELECT id FROM bookings.bookings');
  assert.deepEqual(seeded(b.rows), []);
});

test('a tenant sees its own rows plus published packages, never another tenant drafts or bookings', async () => {
  const p = await asTenant(A, 'SELECT id FROM packages.packages');
  assert.deepEqual(seeded(p.rows), [ids.aDraft, ids.bPublished].sort());
  const b = await asTenant(A, 'SELECT id FROM bookings.bookings');
  assert.deepEqual(seeded(b.rows), [ids.aBooking]);
});

test('a query that forgets its tenant filter still cannot touch another tenant', async () => {
  const upd = await asTenant(A, `UPDATE packages.packages SET title = 'hijacked' WHERE id = $1`, [ids.bDraft]);
  assert.equal(upd.rowCount, 0);
  // Published B rows are readable by A, but not writable.
  const pub = await asTenant(A, `UPDATE packages.packages SET title = 'hijacked' WHERE id = $1`, [ids.bPublished]);
  assert.equal(pub.rowCount, 0);
  const del = await asTenant(A, 'DELETE FROM bookings.bookings WHERE id = $1', [ids.bBooking]);
  assert.equal(del.rowCount, 0);
});

test('a tenant cannot write rows for another tenant', async () => {
  await assert.rejects(
    asTenant(A, `INSERT INTO packages.packages (id, "tenantId", title, slug, description, destination, "durationDays", "startDate", "endDate", capacity, price, "updatedAt")
                 VALUES ($1, $2, 'x', $3, 'x', 'x', 1, CURRENT_DATE + 30, CURRENT_DATE + 30, 5, 1, now())`, [randomUUID(), B, `rls-${randomUUID()}`]),
    /row-level security/,
  );
  await assert.rejects(
    asTenant(A, `UPDATE bookings.bookings SET "tenantId" = $1 WHERE id = $2`, [B, ids.aBooking]),
    /row-level security/,
  );
});

test('internal context (booking-service calls) spans tenants', async () => {
  const p = await asTenant(null, 'SELECT id FROM packages.packages', [], true);
  assert.deepEqual(seeded(p.rows), [ids.aDraft, ids.bDraft, ids.bPublished].sort());
});
