import { useCallback, useEffect, useState } from 'react';
import { useAgentivityClient, type AgentivityClient, type ExecutionListItem } from '@agentivity-labs/sdk-react';
import { conversationOf, marksOf, myConversations, text, type Row } from './agentivity';

/** A conversation with the team, with the client and the trip the app gave it (or its first line named, before). */
export type Convo = ExecutionListItem & { clientId?: string; tripId?: string };

// The first line of a conversation never changes: read once.
const firsts = new Map<string, string>();
async function firstOf(c: AgentivityClient, executionId: string) {
  if (!firsts.has(executionId)) {
    const read = await conversationOf(c, executionId).catch(() => undefined);
    const first = read?.messages.find((m) => m.authorType === 'user')?.text ?? '';
    if (read) firsts.set(executionId, first);
    return first;
  }
  return firsts.get(executionId)!;
}

export async function readConversations(c: AgentivityClient): Promise<Convo[]> {
  const list = (await myConversations(c)).slice(0, 30);
  return Promise.all(list.map(async (e) => (e.vibeApp?.clientId
    ? { ...e, clientId: given(e.vibeApp.clientId), tripId: e.vibeApp.tripId ? given(e.vibeApp.tripId) : undefined }
    : { ...e, ...marksOf(await firstOf(c, e.executionId)) })));
}

const given = (v: { value?: unknown }) => (v.value == null ? undefined : String(v.value));

/** The trip a conversation works on: the one it was given, else the client's first trip filed after it started. */
export function tripOf(trips: Row[] | undefined, cv: Convo) {
  const all = trips ?? [];
  if (cv.tripId) return all.find((t) => String(t.id) === cv.tripId);
  const from = Date.parse(cv.createdAt ?? '') - 60_000;
  return all.filter((t) => text(t.clientId) === cv.clientId && Date.parse(t.createdAt) >= from).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
}
/** The latest conversation on a trip. */
export const convoOf = (convs: Convo[] | undefined, trips: Row[] | undefined, trip: Row) =>
  (convs ?? []).filter((cv) => tripOf(trips, cv)?.id === trip.id).sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))[0];

/** The adviser's conversations, read again every 15 seconds. */
export function useConversations() {
  const client = useAgentivityClient();
  const [convs, setConvs] = useState<Convo[]>();
  const reload = useCallback(() => readConversations(client).then(setConvs).catch(() => setConvs([])), [client]);
  useEffect(() => { void reload(); const t = setInterval(() => void reload(), 15_000); return () => clearInterval(t); }, [reload]);
  return { convs, reload };
}
