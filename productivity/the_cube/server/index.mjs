import { createServer } from 'node:http';
import { loadTables } from './loadData.mjs';
import { buildCatalog } from './catalogAgent.mjs';
import { detectDomain, detectLayout, computeDomainStats, meta } from './domainStats.mjs';
import { buildTrendBoard, buildComparisonBoard, buildAnomalyBoard } from './vizAgent.mjs';

const PORT = process.env.PORT ? Number(process.env.PORT) : 5175;

console.log('Loading local datasets…');
const tables = loadTables();
console.log(`  customers: ${tables.customers.length}, subscriptions: ${tables.subscriptions.length}, tickets: ${tables.tickets.length}, marketing: ${tables.marketing.length}`);
const catalog = buildCatalog(tables);
console.log('Catalog built. Measured join confidence:', catalog.measured);

const LAYOUT_BLOCKS = {
  trend: 'a time series + segment breakdown',
  comparison: 'a ranking chart + regional breakdown table',
  anomaly: 'a highlighted spike chart + affected-categories table',
};

function analyze(question) {
  const domainKey = detectDomain(question);
  const layout = detectLayout(question);
  const stats = computeDomainStats(domainKey, tables);

  let board;
  if (layout === 'comparison') board = buildComparisonBoard(stats);
  else if (layout === 'anomaly') board = buildAnomalyBoard(stats);
  else board = buildTrendBoard(stats);

  const layoutLabel = layout[0].toUpperCase() + layout.slice(1);
  const headline = `Analysis complete on <b>${layout === 'comparison' ? tables.customers.length + ' accounts across ' + stats.byRegion.length + ' regions' : tables.customers.length + ' customers'}</b> — computed live from the local datasets.`;

  return {
    layout,
    layoutLabel,
    layoutBlocks: LAYOUT_BLOCKS[layout],
    domain: { key: domainKey, label: meta(domainKey).label },
    headline,
    board,
  };
}

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

const server = createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});

  if (req.method === 'GET' && req.url === '/api/catalog') {
    return send(res, 200, catalog);
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    return send(res, 200, { ok: true, rows: { customers: tables.customers.length, tickets: tables.tickets.length, subscriptions: tables.subscriptions.length, marketing: tables.marketing.length } });
  }

  if (req.method === 'POST' && req.url === '/api/analyze') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        const { question } = JSON.parse(body || '{}');
        if (!question || typeof question !== 'string') return send(res, 400, { error: 'Missing "question" string in body' });
        const result = analyze(question);
        send(res, 200, result);
      } catch (err) {
        send(res, 500, { error: String(err && err.message ? err.message : err) });
      }
    });
    return;
  }

  send(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Local agent pipeline listening on http://localhost:${PORT}`);
  console.log(`  GET  /api/health`);
  console.log(`  GET  /api/catalog`);
  console.log(`  POST /api/analyze  { "question": "..." }`);
});
