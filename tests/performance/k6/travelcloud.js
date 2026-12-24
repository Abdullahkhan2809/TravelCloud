// Phase 7 workload through the APISIX gateway: package reads plus customer bookings, fixed VUs and duration.
//   scripts/experiments.sh runs it (k6 in Docker); by hand:
//   k6 run -e BASE_URL=http://localhost:8080 -e RUN=A tests/performance/k6/travelcloud.js
// setup() makes a fresh agency and a published 1000-seat package, so every run starts from the same state.
// Bookings take one seat each: 2 VUs x 1/s x DURATION must stay under 1000 (fine up to ~6m).
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:8080';
const DURATION = __ENV.DURATION || '2m';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: {
    reads: { executor: 'constant-vus', vus: Number(__ENV.READ_VUS || 20), duration: DURATION, exec: 'reads' },
    bookings: { executor: 'constant-vus', vus: Number(__ENV.BOOK_VUS || 2), duration: DURATION, exec: 'bookings' },
  },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'avg', 'max'],
  // Always-true thresholds only make k6 keep per-scenario numbers (setup traffic stays out of them).
  thresholds: Object.fromEntries(['reads', 'bookings'].flatMap((s) => [
    [`http_req_duration{scenario:${s}}`, ['max>=0']],
    [`http_req_failed{scenario:${s}}`, ['rate>=0']],
    [`http_reqs{scenario:${s}}`, ['count>=0']],
  ])),
};

// Setup runs while the fault is on too: retry until 2xx. An injected 503 stops before the handler, so a retry
// never creates a second package.
function must(method, path, body, headers = JSON_HEADERS) {
  for (let i = 0; i < 10; i++) {
    const res = http.request(method, `${BASE}${path}`, body && JSON.stringify(body), { headers, timeout: '20s' });
    if (res.status >= 200 && res.status < 300) return res.json();
    sleep(1);
  }
  throw new Error(`${method} ${path} kept failing`);
}

export function setup() {
  const slug = `k6-${Date.now().toString(36)}`;
  const reg = must('POST', '/api/v1/auth/register', {
    agencyName: `k6 ${slug}`, agencySlug: slug, ownerName: 'k6', email: `${slug}@example.com`, password: 'password123',
  });
  const auth = { ...JSON_HEADERS, Authorization: `Bearer ${reg.accessToken}` };
  const start = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
  const pkg = must('POST', '/api/v1/packages', {
    title: 'k6 Load Trip', slug, description: 'Phase 7 load test', destination: 'Benchmark',
    durationDays: 3, price: 100, startDate: start, capacity: 1000,
  }, auth);
  must('POST', `/api/v1/packages/${pkg.id}/publish`, null, auth);
  return { packageId: pkg.id };
}

export function reads({ packageId }) {
  check(http.get(`${BASE}/api/v1/packages?limit=10`), { 'list 200': (r) => r.status === 200 });
  check(http.get(`${BASE}/api/v1/packages/${packageId}`), { 'detail 200': (r) => r.status === 200 });
  sleep(0.2);
}

export function bookings({ packageId }) {
  const res = http.post(`${BASE}/api/v1/bookings`, JSON.stringify({
    packageId, customerName: 'Load Tester', customerEmail: 'load@example.com', seats: 1,
  }), { headers: { ...JSON_HEADERS, 'Idempotency-Key': `k6-${__VU}-${__ITER}-${Date.now()}` } });
  check(res, { 'booking 201': (r) => r.status === 201 });
  sleep(1);
}

// One small JSON per run for tests/performance/report.mjs; the raw points go to the CSV (--out csv).
export function handleSummary(data) {
  const m = (name) => data.metrics[name]?.values ?? {};
  const pick = (s) => {
    const d = m(`http_req_duration{scenario:${s}}`);
    return {
      p50: d.med, p95: d['p(95)'], p99: d['p(99)'], avg: d.avg, max: d.max,
      rps: m(`http_reqs{scenario:${s}}`).rate, errorRate: m(`http_req_failed{scenario:${s}}`).rate,
      requests: m(`http_reqs{scenario:${s}}`).count,
    };
  };
  const out = { run: __ENV.RUN || 'manual', label: __ENV.LABEL || '', reads: pick('reads'), bookings: pick('bookings') };
  const line = (s) => `${s}: p50=${out[s].p50?.toFixed(1)} p95=${out[s].p95?.toFixed(1)} p99=${out[s].p99?.toFixed(1)} ms`
    + ` rps=${out[s].rps?.toFixed(1)} errors=${(out[s].errorRate * 100).toFixed(2)}%`;
  const files = { stdout: `\n${out.run} ${out.label}\n  ${line('reads')}\n  ${line('bookings')}\n` };
  if (__ENV.SUMMARY) files[__ENV.SUMMARY] = JSON.stringify(out, null, 2);
  return files;
}
