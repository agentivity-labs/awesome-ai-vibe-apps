import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChatController, ChatDiscussion, buildArtifactsBundle, retryWithBackoff, useAgentivityClient, useExecutionStatuses, useRunStream,
  useStreamResync, type AgentivityClient, type ChatHilGate, type ChatMessage,
} from '@agentivity-labs/sdk-react';
import { TEAM_ID, firstLine, fullName, text, valuesFor, type Row } from './agentivity';
import { AGENTS, avatar } from './data';
import type { Adviser } from './SignIn';

// The standard components the agents show (choice cards, forms, tables…): the trip team uses no widget of its own.
const widgets = buildArtifactsBundle();

/** What was said in the conversation and is not in the chat yet, written into it, and the question waiting (a reopened conversation's stream is not replayed). */
async function readBack(client: AgentivityClient, controller: ChatController, executionId: string) {
  const threads = await client.conversations.fetchExecutionThreads(executionId);
  const thread = threads.find((t) => t.isDefault) ?? threads[0];
  if (!thread) return;
  if (!controller.threads.some((t) => t.threadId === thread.threadId))
    controller.addThread({ threadId: thread.threadId, contextId: '', runId: thread.runId ?? '', title: thread.title, isDefault: true, status: thread.status });
  const known = new Set(controller.messagesFor(thread.threadId).map((m) => m.id));
  const read = await client.conversations.fetchExecutionThreadMessages({ executionId, threadId: thread.threadId });
  for (const m of read) {
    if (known.has(m.messageId)) continue;
    const message: ChatMessage = {
      id: m.messageId,
      role: m.authorType === 'user' ? 'user' : m.authorType === 'system' ? 'system' : 'assistant',
      contextId: '',
      threadId: thread.threadId,
      runId: m.runId ?? '',
      text: m.text,
      authorId: m.authorId,
      authorName: m.authorName,
      metadata: m.metadata,
      createdAt: m.createdAt ?? new Date(),
    };
    controller.addMessage(thread.threadId, message);
  }
  // The question the team waits on, if one is: its card is answered here.
  const pending = await client.runs.fetchPendingHil(executionId).catch(() => undefined);
  const request = pending?.requests[0];
  if (!request) {
    if (controller.pendingHilGate) controller.clearHilGate();
  } else if (controller.pendingHilGate?.requestId !== request.requestId)
    controller.setHilGate({ requestId: request.requestId, threadId: thread.threadId, question: request.question ?? '', title: typeof request['title'] === 'string' ? request['title'] : 'Your answer' });
}

/**
 * The adviser's own conversation with the team about a client's trip: the cards the agents show (choices, forms) are answered
 * here. With no conversation yet, the adviser's first message starts one, its first line naming the client (and the trip).
 */
/** Each agent's portrait in the chat, found by its name as the workspace gives it (case, '&' and spacing aside). */
const plain = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
const PORTRAITS = new Map(AGENTS.map((a) => [plain(a.name), avatar(a.key)]));
const portraitOf = (m: { displayName?: string }) => {
  const url = m.displayName ? PORTRAITS.get(plain(m.displayName)) : undefined;
  return url ? { imageUrl: url } : undefined;
};

export function AdviserChat({ executionId: given, client: who, trip, me, started, hint }: {
  executionId?: string; client?: Row; trip?: Row; me: Adviser; started?: (executionId: string) => void; hint?: string;
}) {
  const client = useAgentivityClient();
  const controller = useMemo(() => new ChatController({ contextId: TEAM_ID }), []);
  const [executionId, setExecutionId] = useState<string | undefined>(given || undefined);
  const [streamUrl, setStreamUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const { events } = useRunStream(streamUrl);
  useEffect(() => events.forEach(controller.feedEvent), [events, controller]);
  const { running } = useExecutionStatuses(executionId, { controller });
  useStreamResync(client, controller, executionId);

  // The conversation as it is now.
  useEffect(() => {
    if (executionId) void readBack(client, controller, executionId).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [client, controller]); // eslint-disable-line react-hooks/exhaustive-deps

  // Once a streamed turn ends, the chat is written again from what the conversation kept, then followed by reading it back.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (running) wasRunning.current = true;
    if (!streamUrl || running || !wasRunning.current || !executionId) return;
    wasRunning.current = false;
    const timer = setTimeout(() => { controller.clear(); void readBack(client, controller, executionId).finally(() => setStreamUrl(undefined)); }, 1500);
    return () => clearTimeout(timer);
  }, [client, controller, executionId, streamUrl, running]);
  // Without a stream of its own, the chat follows the conversation by reading it back (a colleague or a decision may move it on).
  useEffect(() => {
    if (!executionId || streamUrl) return;
    const timer = setInterval(() => void readBack(client, controller, executionId).catch(() => undefined), 4000);
    return () => clearInterval(timer);
  }, [client, controller, executionId, streamUrl]);

  async function send(said: string) {
    setError(undefined);
    try {
      const clientId = who ? text(who.clientId) : text(trip?.clientId);
      const session = await retryWithBackoff(() => client.runs.startExecution({
        entityId: TEAM_ID,
        input: executionId || !who ? said : firstLine(who, trip) + said,
        executionId,
        enableHil: true,
        values: valuesFor(clientId, who ? fullName(who) : clientId, me.name),
      }));
      if (!executionId) started?.(session.executionId);
      setExecutionId(session.executionId);
      setStreamUrl(session.streamUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  async function answer(gate: ChatHilGate, said: string, source: string) {
    if (!executionId) return;
    setError(undefined);
    try { await retryWithBackoff(() => client.runs.submitHilResponse({ executionId, requestId: gate.requestId, response: said, source })); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div className="advchat">
      <ChatDiscussion
        controller={controller}
        onSend={(t) => void send(t)}
        onHilResponse={(g, t, s) => answer(g, t, s)}
        running={running}
        widgetRegistry={widgets}
        showSpeakerLabels
        showActiveMemberIndicator
        resolveMemberAvatar={portraitOf}
        inputHint="Message the team…"
        hilInputHint="Answer for your client…"
        enableVoice={false}
        enableAttachments={false}
        emptyBuilder={() => <p className="hint">{hint ?? 'No conversation with the team for this trip yet: write to start one.'}</p>}
      />
      {error && <p className="err">{error}</p>}
    </div>
  );
}
