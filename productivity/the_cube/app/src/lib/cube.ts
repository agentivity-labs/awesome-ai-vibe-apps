import { AgentivityClient } from '@agentivity-labs/sdk-react';
import type { BoardData } from '../widgets/board/types';

/** The workspace that holds the theCube team, and the team itself (copied from the Studio's Info panel). */
export const BASE_URL: string = import.meta.env.VITE_AGENTIVITY_BASE_URL ?? '';
export const TEAM_ID: string = import.meta.env.VITE_CUBE_TEAM_ID ?? '';
declare const __AGENTIVITY_KEY__: boolean;
/** True when the app's server holds a workspace key and the team is set: questions go to the team. */
export const CONNECTED = __AGENTIVITY_KEY__ && !!TEAM_ID;
/** Each browser is an anonymous visitor, asked for by the app's server with the key it keeps (agentivity-key-server.ts). */
export const newVisitor = () => fetch('/agentivity/visitor', { method: 'POST' }).then((r) => r.json());

/** This browser, so that the Library shows the analyses asked from here. Kept in the browser, nothing personal. */
export const ME: string = (() => {
  let id = localStorage.getItem('cube.me');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('cube.me', id); }
  return id;
})();

/** The team's tables: the company data (read only) and the saved analyses. */
export const TABLES = {
  customers: import.meta.env.VITE_CUBE_CUSTOMERS_TABLE_ID ?? '',
  subscriptions: import.meta.env.VITE_CUBE_SUBSCRIPTIONS_TABLE_ID ?? '',
  tickets: import.meta.env.VITE_CUBE_TICKETS_TABLE_ID ?? '',
  marketing: import.meta.env.VITE_CUBE_MARKETING_TABLE_ID ?? '',
  analyses: import.meta.env.VITE_CUBE_ANALYSES_TABLE_ID ?? '',
};

/** The tables are read through the app's server, which adds the key and opens these tables only, for reading. */
const data = new AgentivityClient({ baseUrl: `${location.origin}/agentivity/data` }).dataTables;

/** How many rows a table holds, or undefined when it cannot be read. */
export async function rowCount(tableId: string): Promise<number | undefined> {
  if (!CONNECTED || !tableId) return undefined;
  const res = await fetch(`/agentivity/data/api/v1/datatables/${tableId}/rows?limit=0`);
  if (!res.ok) return undefined;
  const n = Number(res.headers.get('X-Total-Count'));
  return Number.isFinite(n) ? n : undefined;
}

/** A query the Data Analyst ran, as the board lists it. */
export interface BoardQuery { label: string; table: string; sql: string }

/** An answer of the team: the board, the question and how its numbers were found. */
export interface CubeAnalysis {
  id: string;
  question: string;
  domain: string;
  headline: string;
  layout: BoardData['layout'];
  board: BoardData;
  queries: BoardQuery[];
  createdAt: string;
}

/** Reads the ```board block of the Cube Lead's answer. Undefined when there is none or it cannot be read. */
export function readBoard(text: string): (Omit<CubeAnalysis, 'id' | 'createdAt'> & { said: string }) | undefined {
  const m = /```board\s*([\s\S]*?)```/.exec(text);
  if (!m) return undefined;
  try {
    const j = JSON.parse(m[1]!);
    if (!j || !['trend', 'comparison', 'anomaly'].includes(j.layout)) return undefined;
    const { question = '', domain = '', headline = '', queries = [], ...board } = j;
    return { question, domain, headline, layout: j.layout, board: board as BoardData, queries, said: text.replace(m[0], '').trim() };
  } catch {
    return undefined;
  }
}

interface AnalysisRow { id: number; createdAt?: string; user?: string; question?: string; domain?: string; layout?: string; headline?: string; board?: string; created_at?: string }

/** The analyses asked from this browser, newest first. */
export async function myAnalyses(): Promise<CubeAnalysis[]> {
  if (!CONNECTED || !TABLES.analyses) return [];
  const page = await data.listRowsPage(TABLES.analyses, { where: [{ column: 'user', op: '=', value: ME }], orderBy: 'id desc', limit: 100 });
  const rows = page.rows as unknown as AnalysisRow[];
  return rows.flatMap((r) => {
    try {
      const j = JSON.parse(r.board ?? '');
      const { question, domain, headline, queries = [], ...board } = j;
      return [{
        id: String(r.id), question: r.question ?? question ?? '', domain: r.domain ?? domain ?? '', headline: r.headline ?? headline ?? '',
        layout: (r.layout ?? j.layout) as BoardData['layout'], board: board as BoardData, queries, createdAt: r.createdAt ?? r.created_at ?? '',
      }];
    } catch {
      return [];
    }
  });
}
