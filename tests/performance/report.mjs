// Phase 7 results table from the per-run k6 summaries (docs/evidence/phase-7/<run>-<n>.json).
//   node tests/performance/report.mjs docs/evidence/phase-7 > docs/evidence/phase-7/results.md
// Each cell is the median over the repeats of that run; n is how many repeats were found.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LABELS = {
  A: 'Mesh off / baseline', B: 'Mesh on / baseline', C: 'Mesh off / delay',
  D: 'Mesh on / delay', E: 'Mesh off / error', F: 'Mesh on / error',
};

export const median = (xs) => {
  const s = xs.filter((x) => typeof x === 'number' && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!s.length) return NaN;
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

export function table(summaries, scenario) {
  const rows = ['| Run | Scenario | n | P50 ms | P95 ms | P99 ms | RPS | Error % |', '|---|---|---:|---:|---:|---:|---:|---:|'];
  for (const run of Object.keys(LABELS)) {
    const reps = summaries.filter((s) => s.run === run).map((s) => s[scenario]);
    if (!reps.length) continue;
    const med = (k) => median(reps.map((r) => r[k]));
    rows.push(`| ${run} | ${LABELS[run]} | ${reps.length} | ${med('p50').toFixed(1)} | ${med('p95').toFixed(1)} | `
      + `${med('p99').toFixed(1)} | ${med('rps').toFixed(1)} | ${(med('errorRate') * 100).toFixed(2)} |`);
  }
  return rows.join('\n');
}

if (import.meta.main ?? process.argv[1]?.endsWith('report.mjs')) {
  const dir = process.argv[2] ?? 'docs/evidence/phase-7';
  const summaries = readdirSync(dir).filter((f) => /^[A-F]-\d+\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  console.log(`## Package reads (GET list + detail)\n\n${table(summaries, 'reads')}\n`);
  console.log(`## Bookings (POST, booking-service -> package-service)\n\n${table(summaries, 'bookings')}`);
}
