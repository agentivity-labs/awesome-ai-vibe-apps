// Loads the sample data (data/*.csv) into the four company tables of your workspace.
// A Template carries at most 1,000 rows per table, and two of these tables hold more, so the theCube Template
// brings the tables empty and this script fills them once, after the import.
// Run from app/: npm run load-data. It reads app/.env.local (workspace address, API key, table IDs).
// It can be run again: a table keeps the rows it has, and only the missing ones are added.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const env = Object.fromEntries(
  readFileSync(`${root}app/.env.local`, 'utf8').split(/\r?\n/)
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]),
);
const base = env.VITE_AGENTIVITY_BASE_URL?.replace(/\/+$/, '');
const key = env.AGENTIVITY_API_KEY;
if (!base || !key) { console.error('Fill VITE_AGENTIVITY_BASE_URL and AGENTIVITY_API_KEY in app/.env.local first.'); process.exit(1); }

const TABLES = [
  ['customers.csv', 'VITE_CUBE_CUSTOMERS_TABLE_ID'],
  ['subscriptions.csv', 'VITE_CUBE_SUBSCRIPTIONS_TABLE_ID'],
  ['tickets.csv', 'VITE_CUBE_TICKETS_TABLE_ID'],
  ['marketing_budget.csv', 'VITE_CUBE_MARKETING_TABLE_ID'],
];
const NUMBERS = new Set(['mrr_eur', 'spend_eur']);
const BOOLEANS = new Set(['sla_breached']);
const headers = { Authorization: `Bearer ${key}` };

const parse = (text) => {
  const [head, ...lines] = text.trim().split(/\r?\n/);
  const cols = head.split(',');
  return lines.map((line) => {
    const values = line.split(',');
    const row = {};
    cols.forEach((c, i) => {
      const v = values[i] ?? '';
      if (v !== '') row[c] = NUMBERS.has(c) ? Number(v) : BOOLEANS.has(c) ? v === 'true' : v;
    });
    return row;
  });
};

for (const [file, name] of TABLES) {
  const id = env[name];
  if (!id) { console.error(`${file}: ${name} is empty in app/.env.local.`); process.exit(1); }
  const url = `${base}/api/v1/datatables/${id}/rows`;
  const count = await fetch(`${url}?limit=0`, { headers });
  if (!count.ok) { console.error(`${file}: the workspace answered ${count.status}. Check the table ID and the key.`); process.exit(1); }
  const have = Number(count.headers.get('X-Total-Count') ?? 0);
  const rows = parse(readFileSync(`${root}data/${file}`, 'utf8')).slice(have);
  if (!rows.length) { console.log(`${file}: already loaded (${have} rows).`); continue; }
  let done = 0;
  for (let i = 0; i < rows.length; i += 10) {
    await Promise.all(rows.slice(i, i + 10).map(async (row) => {
      for (let attempt = 1; ; attempt++) {
        const res = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(row) });
        if (res.ok) { done++; return; }
        if (attempt === 3 || (res.status < 500 && res.status !== 429)) throw new Error(`${file}: ${res.status} ${(await res.text()).slice(0, 200)}`);
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }));
    process.stdout.write(`\r${file}: ${have + done} of ${have + rows.length} rows`);
  }
  process.stdout.write('\n');
}
console.log('Done. The team can read the sample data.');
