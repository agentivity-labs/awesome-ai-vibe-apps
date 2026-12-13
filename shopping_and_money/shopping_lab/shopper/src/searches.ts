import { useCallback, useEffect, useState } from 'react';
import { useAgentivityClient, type AgentivityClient, type ExecutionListItem } from '@agentivity-labs/sdk-react';
import { TEAM_ID } from './agentivity';
import { DEMO, DEMO_TALKS } from './demo';
import type { Shopper } from './SignIn';

/** A conversation of the shopper with the team: what they asked first, and the search the Needs Analyst filed for it. */
export type Talk = ExecutionListItem & { asked?: string; searchId?: string };

/** The Needs Analyst ends its brief with "Search #N": N is the row of the search in shopping_searches. */
export const searchIdIn = (said: string) => /Search #(\d+)/.exec(said)?.[1];

// What a conversation asked first and its search never change once known: kept on this phone.
const KEPT = 'shopping-lab.talks';
type Known = Record<string, { asked?: string; searchId?: string }>;
const known = (): Known => { try { return JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Known; } catch { return {}; } };
const remember = (id: string, k: { asked?: string; searchId?: string }) => { const all = known(); all[id] = k; localStorage.setItem(KEPT, JSON.stringify(all)); };

async function marksOf(c: AgentivityClient, executionId: string) {
  const had = known()[executionId];
  if (had?.searchId) return had;
  const threads = await c.conversations.fetchExecutionThreads(executionId).catch(() => []);
  const thread = threads.find((t) => t.isDefault) ?? threads[0];
  if (!thread) return had ?? {};
  const messages = await c.conversations.fetchExecutionThreadMessages({ executionId, threadId: thread.threadId }).catch(() => []);
  const asked = messages.find((m) => m.authorType === 'user')?.text?.trim();
  const searchId = messages.map((m) => (m.authorType === 'user' ? undefined : searchIdIn(m.text ?? ''))).find(Boolean);
  const marks = { asked, searchId };
  if (asked) remember(executionId, marks);
  return marks;
}

/** The shopper's own conversations with the team, latest first, each with its search once filed. */
export async function readTalks(c: AgentivityClient, me: Shopper): Promise<Talk[]> {
  if (DEMO) return DEMO_TALKS;
  const page = await c.runs.listExecutions({ entityId: TEAM_ID, take: 40 });
  const mine = page.executions.filter((e) => !e.startedById || !me.id || e.startedById === me.id);
  const sorted = mine.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return Promise.all(sorted.map(async (e) => ({ ...e, ...(await marksOf(c, e.executionId)) })));
}

/** The shopper's conversations, read again every 15 seconds. */
export function useTalks(me: Shopper) {
  const client = useAgentivityClient();
  const [talks, setTalks] = useState<Talk[]>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => readTalks(client, me).then(setTalks).catch((e) => { setError(String(e?.message ?? e)); setTalks([]); }), [client, me]);
  useEffect(() => { void reload(); const t = setInterval(() => void reload(), 15_000); return () => clearInterval(t); }, [reload]);
  return { talks, error, reload };
}

export const isOpen = (state: string) => ['active', 'running', 'waitingforinput', 'paused'].includes(state.toLowerCase());
