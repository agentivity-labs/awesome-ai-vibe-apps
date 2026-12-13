import { AgentivityClient, type DataTableRow } from '@agentivity-labs/sdk-react';

const env = import.meta.env;
export const BASE_URL: string = env.VITE_AGENTIVITY_BASE_URL;
export const KEY_ID: string = env.VITE_AGENCY_KEY_ID;
export const TEAM_ID: string = env.VITE_TRIP_TEAM_ID;
export const TABLES = { approvals: env.VITE_APPROVALS_TABLE_ID as string, trips: env.VITE_TRIPS_TABLE_ID as string, clients: env.VITE_CLIENTS_TABLE_ID as string, bookings: env.VITE_BOOKINGS_TABLE_ID as string, travellers: (env.VITE_TRAVELLERS_TABLE_ID ?? '') as string, payments: (env.VITE_PAYMENTS_TABLE_ID ?? '') as string };

export type Row = DataTableRow;
export const text = (v: unknown) => (v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v));
export const money = (amount: unknown, currency: unknown) =>
  amount == null || amount === '' ? '' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: text(currency) || 'EUR', maximumFractionDigits: 0 }).format(Number(amount));
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';

/** Conversations that can still go on. */
export const isOpen = (state: string) => !['closed', 'failed', 'cancelled'].includes(state.toLowerCase());

/** The adviser's conversations with the team (and those of colleagues they may see or that were shared with them), latest first. */
export async function myConversations(c: AgentivityClient) {
  const page = await c.runs.listExecutions({ entityId: TEAM_ID, take: 50 });
  return page.executions.sort((a, b) => (b.updatedAt ?? b.createdAt ?? '').localeCompare(a.updatedAt ?? a.createdAt ?? ''));
}

/** What the team is told on every turn, as in the team's tests: who the client is, and today's date. */
export const valuesFor = (clientId: string, clientName: string, adviserName: string) => ({
  clientId: { type: 'text' as const, value: clientId },
  clientName: { type: 'text' as const, value: clientName },
  today: { type: 'date' as const, value: today() },
  startedBy: { type: 'text' as const, value: `${adviserName} (travel adviser)` },
});

/**
 * The first line of a conversation names the client by their id, and the trip when it is about one already filed: the app finds
 * back which client and which trip a conversation works on from it ("For my client Elena Garcia (elena438078), trip #9: …").
 */
export const firstLine = (client: Row, trip?: Row) => `For my client ${fullName(client)} (${text(client.clientId)})${trip ? `, trip #${trip.id} to ${text(trip.destination)}` : ''}: `;
export const marksOf = (said: string) => ({
  clientId: /\(([a-z]+\d{6})\)/.exec(said)?.[1],
  tripId: /trip #(\d+)/.exec(said)?.[1],
});

/** The chat thread of a conversation, and what was said in it. */
export async function conversationOf(c: AgentivityClient, executionId: string) {
  const threads = await c.conversations.fetchExecutionThreads(executionId);
  const thread = threads.find((t) => t.isDefault) ?? threads[0];
  if (!thread) return undefined;
  const messages = await c.conversations.fetchExecutionThreadMessages({ executionId, threadId: thread.threadId });
  return { executionId, threadId: thread.threadId, messages };
}

/** The adviser hands a new trip to the team: their own conversation with it starts, and the team files the trip as it goes. */
export async function startTrip(c: AgentivityClient, client: Row, adviserName: string, brief: string) {
  const started = await c.runs.startExecution({
    entityId: TEAM_ID,
    input: firstLine(client) + brief.trim(),
    enableHil: true,
    values: valuesFor(text(client.clientId), fullName(client), adviserName),
  });
  return started.executionId;
}

export const fullName = (c: Row) => `${text(c.firstName)} ${text(c.lastName)}`.trim() || text(c.clientId);
export const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);
export const day = (iso: unknown) => {
  const d = new Date(text(iso));
  return isNaN(d.getTime()) ? text(iso) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
export const today = () => new Date().toISOString().slice(0, 10);

/** The id of a new client: their first name, plain letters, and 6 random digits, made once (as `lea482913`). */
export function newClientId(firstName: string) {
  const base = firstName.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase().slice(0, 24) || 'client';
  return `${base.length < 2 ? base + 'x' : base}${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`;
}

/**
 * An adviser decides what the team asked: the decision is written in the `approvals` row, then said in the trip's conversation,
 * which wakes the Trip Manager up. Returns false when the trip has no conversation to tell.
 */
export async function decide(c: AgentivityClient, adviserName: string, row: Row, approved: boolean, note: string, conversationId?: string) {
  await c.dataTables.updateRow(TABLES.approvals, row.id, {
    status: approved ? 'approved' : 'refused', decidedBy: adviserName, decidedAt: new Date().toISOString(), adviserNote: note,
  });
  const id = conversationId ?? '';
  if (!id) return false;
  const convo = await conversationOf(c, id);
  if (!convo) return false;
  const said = `Decision from ${adviserName}: ${approved ? 'approved' : 'refused'} (${text(row.kind)}${row.amount ? `, ${money(row.amount, row.currency)}` : ''}).${note ? ` ${note}` : ''}`;
  await c.conversations.postMessage({ executionId: id, threadId: convo.threadId, text: said, authorName: adviserName });
  return true;
}

