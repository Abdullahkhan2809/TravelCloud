// Phase 5 checks against SkyWalking OAP's GraphQL API. Run through scripts/skywalking-smoke.sh,
// which port-forwards OAP and sets OAP_URL, GATEWAY_URL and SECRET_VALUES.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, test } from 'node:test';

const API = `${process.env.GATEWAY_URL ?? 'http://localhost:8080'}/api/v1`;
const OAP = process.env.OAP_URL ?? 'http://localhost:12800';
// Values that must never show up in telemetry (JWT secret, internal API key...), comma separated.
const SECRETS = (process.env.SECRET_VALUES ?? '').split(',').filter(Boolean);
const SERVICES = ['apisix', 'booking-service', 'package-service', 'notification-service'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, url, { token, body, headers = {} } = {}) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  // Gateway errors (429 rate limit, 502...) come back as HTML, not JSON.
  if (text && !res.headers.get('content-type')?.includes('json')) assert.fail(`${method} ${url} -> ${res.status} (not JSON)`);
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function gql(query, variables = {}) {
  const res = await fetch(`${OAP}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  assert.ok(!json.errors, `OAP GraphQL: ${JSON.stringify(json.errors)}`);
  return json.data;
}

// OAP keeps time in UTC minutes, "YYYY-MM-DD HHmm".
const minute = (d) => d.toISOString().slice(0, 16).replace('T', ' ').replace(':', '');
const lastMinutes = (n) => ({ start: minute(new Date(Date.now() - n * 60_000)), end: minute(new Date(Date.now() + 60_000)), step: 'MINUTE' });

async function serviceId(name) {
  const { listServices } = await gql('query { listServices(layer: "GENERAL") { id name } }');
  return listServices.find((s) => s.name === name)?.id;
}

const SPAN_FIELDS = 'traceId serviceCode endpointName type peer component isError startTime endTime tags { key value } logs { data { key value } }';

// OAP 11 on BanyanDB answers queryTraces (whole traces with their spans); queryBasicTraces is not supported there.
// Traces are looked up from the apisix service: every user request starts there and it has no health-probe traces.
async function traces(service, extra = {}) {
  const { queryTraces } = await gql(
    `query ($c: TraceQueryCondition) { queryTraces(condition: $c) { traces { spans { ${SPAN_FIELDS} } } } }`,
    { c: { serviceId: await serviceId(service), queryDuration: lastMinutes(15), traceState: 'ALL', queryOrder: 'BY_START_TIME', paging: { pageNum: 1, pageSize: 50 }, ...extra } },
  );
  return queryTraces.traces.map((t) => t.spans);
}

async function spans(traceId) {
  const { queryTraces } = await gql(
    `query ($c: TraceQueryCondition) { queryTraces(condition: $c) { traces { spans { ${SPAN_FIELDS} } } } }`,
    { c: { traceId, queryDuration: lastMinutes(15), traceState: 'ALL', queryOrder: 'BY_START_TIME', paging: { pageNum: 1, pageSize: 1 } } },
  );
  return queryTraces.traces[0]?.spans ?? [];
}

// APISIX does not flag 4xx as errors, so success or failure is read from booking-service's own entry span.
const isBookingEntry = (x) => x.serviceCode === 'booking-service' && x.type === 'Entry' && x.endpointName === 'POST:/bookings';
const durationMs = (s) => Math.max(...s.map((x) => x.endTime)) - Math.min(...s.map((x) => x.startTime));

/** Retries fn until it returns something truthy: the agents report every few seconds. */
async function eventually(fn, what, tries = 20) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      last = error;
    }
    await sleep(3000);
  }
  assert.fail(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
}

const customerEmail = `trace-${randomUUID().slice(0, 8)}@example.com`;
let bookingTrace;

before(async () => {
  const slug = `sw-${randomUUID().slice(0, 8)}`;
  const reg = await call('POST', `${API}/auth/register`, {
    body: { agencyName: `Trace ${slug}`, agencySlug: slug, ownerName: 'Trace Test', email: `${slug}@example.com`, password: 'password123' },
  });
  assert.equal(reg.status, 201, JSON.stringify(reg.body));
  const token = reg.body.accessToken;
  const start = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const pkg = await call('POST', `${API}/packages`, {
    token,
    body: { title: 'Trace trip', slug: `trace-${slug}`, description: 'Phase 5 trace test', destination: 'Traceland', durationDays: 2, price: 500, startDate: start, capacity: 10 },
  });
  assert.equal(pkg.status, 201, JSON.stringify(pkg.body));
  assert.equal((await call('POST', `${API}/packages/${pkg.body.id}/publish`, { token })).status, 200);

  const booking = await call('POST', `${API}/bookings`, {
    headers: { 'Idempotency-Key': `sw-${randomUUID()}` },
    body: { packageId: pkg.body.id, customerName: 'Trace Customer', customerEmail, seats: 1 },
  });
  assert.equal(booking.status, 201, JSON.stringify(booking.body));

  // A booking for a package that does not exist: package-service answers 404, booking-service 404.
  const failed = await call('POST', `${API}/bookings`, {
    headers: { 'Idempotency-Key': `sw-${randomUUID()}` },
    body: { packageId: randomUUID(), customerName: 'Trace Customer', customerEmail, seats: 1 },
  });
  assert.equal(failed.status, 404);

  bookingTrace = await eventually(async () => {
    const t = (await traces('apisix')).find((sp) => sp.some((x) => isBookingEntry(x) && !x.isError));
    return t?.[0].traceId;
  }, 'the booking trace');
  console.log(`booking trace id: ${bookingTrace}`);
});

test('a trace is created for a booking request and crosses APISIX -> booking -> package', async () => {
  const s = await spans(bookingTrace);
  const services = new Set(s.map((x) => x.serviceCode));
  console.log('services in the trace:', [...services].join(', '));
  for (const name of ['apisix', 'booking-service', 'package-service']) assert.ok(services.has(name), `${name} missing`);
  assert.ok(s.some((x) => x.serviceCode === 'booking-service' && x.type === 'Exit' && /internal\/packages/.test(x.endpointName)));
});

test('notification processing is part of the same trace (context passed through the Redis event)', async () => {
  const s = await eventually(async () => {
    const all = await spans(bookingTrace);
    return all.some((x) => x.serviceCode === 'notification-service') && all;
  }, 'the notification-service span');
  const entry = s.find((x) => x.serviceCode === 'notification-service' && x.type === 'Entry');
  assert.ok(entry, 'no entry span in notification-service');
  console.log(`notification span: ${entry.endpointName}`);
});

test('service topology shows the gateway and all four services', async () => {
  // OAP builds the topology from per-minute metrics, so new calls show up a minute or two after the trace.
  let names = [];
  const topology = await eventually(async () => {
    const { getGlobalTopology } = await gql(
      'query ($d: Duration!) { getGlobalTopology(duration: $d) { nodes { name } calls { source target } } }',
      { d: lastMinutes(15) },
    );
    names = getGlobalTopology.nodes.map((n) => n.name);
    return SERVICES.every((name) => names.includes(name)) && getGlobalTopology;
  }, 'all services in the topology', 40).catch((e) => assert.fail(`${e.message}; nodes: ${names.join(', ')}`));
  console.log('topology nodes:', names.join(', '));
  assert.ok(topology.calls.length >= 3, 'expected calls between services');
});

test('failed and slow traces can be found', async () => {
  const failed = await eventually(
    async () => (await traces('apisix')).find((sp) => sp.some((x) => isBookingEntry(x) && x.isError)),
    'a failed booking trace',
  );
  const errorSpans = failed.filter((x) => x.isError).map((x) => `${x.serviceCode} ${x.endpointName}`);
  console.log('failed booking, error spans:', errorSpans.join('; '));
  assert.ok(errorSpans.length > 0);
  const slowest = (await traces('apisix', { queryOrder: 'BY_DURATION' })).slice(0, 3);
  console.log('slowest traces through the gateway:', slowest.map((sp) => `${sp.find((x) => x.type === 'Entry')?.endpointName} ${durationMs(sp)}ms`).join('; '));
  assert.ok(slowest.length > 0);
});

test('no credentials or customer data in the booking trace', async () => {
  const dump = JSON.stringify(await spans(bookingTrace));
  assert.ok(!dump.includes(customerEmail), 'customer email found in spans');
  assert.ok(!dump.includes('Trace Customer'), 'customer name found in spans');
  assert.ok(!/Bearer\s|password123|x-internal-api-key/i.test(dump), 'token, password or internal key header in spans');
  for (const secret of SECRETS) assert.ok(!dump.includes(secret), 'a secret value found in spans');
});
