import { AgentivityClient, type DataTableRow } from '@agentivity-labs/sdk-react';
import { DEMO, demoTables } from './demo';

const env = import.meta.env;
export const BASE_URL: string = env.VITE_AGENTIVITY_BASE_URL;
export const TEAM_ID: string = env.VITE_SHOPPING_TEAM_ID;
// In demo mode the tables are named, not set: demo.ts serves their rows.
const table = (v: unknown, name: string) => (v as string) || (DEMO ? `demo:${name}` : '');
export const TABLES = {
  searches: table(env.VITE_SEARCHES_TABLE_ID, 'searches'),
  reports: table(env.VITE_STORE_REPORTS_TABLE_ID, 'reports'),
  products: table(env.VITE_PRODUCTS_TABLE_ID, 'products'),
  comparison: table(env.VITE_COMPARISON_TABLE_ID, 'comparison'),
  saved: table(env.VITE_SAVED_TABLE_ID, 'saved'),
};

export type Row = DataTableRow;
export const text = (v: unknown) => (v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v));
export const num = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v));
export const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? (parse(v) as string[] | undefined) ?? [v] : []);
/** A Structured column: an object, or the same object kept as JSON text. */
export function obj<T = Record<string, unknown>>(v: unknown): T | undefined {
  if (v && typeof v === 'object') return v as T;
  if (typeof v === 'string' && v.trim().startsWith('{')) return parse(v) as T | undefined;
  return undefined;
}
function parse(s: string) { try { return JSON.parse(s); } catch { return undefined; } }

export const money = (amount: unknown, currency: unknown = 'USD') => {
  const n = num(amount);
  return n == null ? '' : new Intl.NumberFormat('en-US', { style: 'currency', currency: text(currency) || 'USD', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
};
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
export const storeName = (s: unknown) => { const t = text(s); return t ? t[0]!.toUpperCase() + t.slice(1) : ''; };

/** The rows of a search in one of the team's tables. */
/**
 * The app's Data Tables. A guest's token reaches no Data Table, so the rows go through the app's small server, which keeps the
 * key (agentivity-key-server.ts, `/agentivity/data`) and opens only these tables.
 */
export const tables = new AgentivityClient({ baseUrl: `${location.origin}/agentivity/data` }).dataTables;

export async function rowsOf(_c: AgentivityClient, table: string, searchId: string, orderBy = 'id') {
  if (DEMO) {
    // Demo mode serves its own rows, whatever tables the app is set to.
    const name = table === TABLES.products ? 'products' : table === TABLES.comparison ? 'comparison' : table === TABLES.reports ? 'reports' : undefined;
    return name ? demoTables.rows(name, searchId) : [];
  }
  const page = await tables.listRowsPage(table, { where: [{ column: 'search_id', op: '=', value: searchId }], orderBy, limit: 200 });
  return page.rows;
}

/** One search of shopping_searches, by its row id (the N of "Search #N"). */
export async function searchRow(_c: AgentivityClient, searchId: string): Promise<Row | undefined> {
  if (DEMO) return demoTables.searchRow(searchId);
  const id = Number(searchId);
  const byId = await tables.listRowsPage(TABLES.searches, { where: [{ column: 'id', op: '=', value: id }], limit: 1 }).catch(() => undefined);
  if (byId?.rows.length) return byId.rows.find((r) => r.id === id) ?? byId.rows[0];
  const recent = await tables.listRowsPage(TABLES.searches, { orderBy: 'id desc', limit: 300 });
  return recent.rows.find((r) => r.id === id);
}
