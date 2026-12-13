import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChatController, ChatDiscussion, buildArtifactsBundle, retryWithBackoff, useAgentivityClient, useExecutionStatuses, useRunStream,
  useStreamResync, type AgentivityClient, type ChatHilGate, type ChatMessage,
} from '@agentivity-labs/sdk-react';
import { TEAM_ID, searchRow, text } from './agentivity';
import { AGENTS, Face, agentNamed, avatarUrl } from './team';
import { searchIdIn } from './searches';
import { Back } from './ui';

// The standard components the agents show (forms, choice cards, the report): the team uses no widget of its own.
const widgets = buildArtifactsBundle();
const portraitOf = (m: { displayName?: string }) => { const a = agentNamed(m.displayName); return a ? { imageUrl: avatarUrl(a), color: a.color } : undefined; };

/** What was said in the conversation and is not in the chat yet, written into it, and the question waiting (a reopened conversation's stream is not replayed). */
async function readBack(client: AgentivityClient, controller: ChatController, executionId: string) {
  const threads = await client.conversations.fetchExecutionThreads(executionId);
  const thread = threads.find((t) => t.isDefault) ?? threads[0];
  if (!thread) return undefined;
  if (!controller.threads.some((t) => t.threadId === thread.threadId))
    controller.addThread({ threadId: thread.threadId, contextId: '', runId: thread.runId ?? '', title: thread.title, isDefault: true, status: thread.status });
  const known = new Set(controller.messagesFor(thread.threadId).map((m) => m.id));
  const read = await client.conversations.fetchExecutionThreadMessages({ executionId, threadId: thread.threadId });
  for (const m of read) {
    if (known.has(m.messageId)) continue;
    const message: ChatMessage = {
      id: m.messageId,
      role: m.authorType === 'user' ? 'user' : m.authorType === 'system' ? 'system' : 'assistant',
      contextId: '', threadId: thread.threadId, runId: m.runId ?? '', text: m.text,
      authorId: m.authorId, authorName: m.authorName, metadata: m.metadata, createdAt: m.createdAt ?? new Date(),
    };
    controller.addMessage(thread.threadId, message);
  }
  const pending = await client.runs.fetchPendingHil(executionId).catch(() => undefined);
  const request = pending?.requests[0];
  if (!request) {
    if (controller.pendingHilGate) controller.clearHilGate();
  } else if (controller.pendingHilGate?.requestId !== request.requestId)
    controller.setHilGate({ requestId: request.requestId, threadId: thread.threadId, question: request.question ?? '', title: typeof request['title'] === 'string' ? request['title'] : 'Your answer' });
  return read.map((m) => (m.authorType === 'user' ? undefined : searchIdIn(m.text ?? ''))).find(Boolean);
}

/**
 * The shopper's conversation with the team. The Needs Analyst's questions are answered here; the strip on top shows who works.
 * Once the team has scored the products, the results open from here.
 */
export function ShopChat({ executionId: given, first, back, started, openResults }: {
  executionId?: string; first?: string; back: () => void; started?: (executionId: string) => void; openResults: (searchId: string) => void;
}) {
  const client = useAgentivityClient();
  const controller = useMemo(() => new ChatController({ contextId: TEAM_ID }), []);
  const [executionId, setExecutionId] = useState<string | undefined>(given || undefined);
  const [streamUrl, setStreamUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [searchId, setSearchId] = useState<string>();
  const [scored, setScored] = useState(false);
  const [title, setTitle] = useState(first ?? '');
  const { events } = useRunStream(streamUrl);
  useEffect(() => events.forEach(controller.feedEvent), [events, controller]);
  const statuses = useExecutionStatuses(executionId, { controller });
  useStreamResync(client, controller, executionId);
  const note = (id?: string) => { if (id) setSearchId(id); };

  // The conversation as it is now; a first message given by the assistant screen is sent once.
  const sentFirst = useRef(false);
  useEffect(() => {
    if (executionId) void readBack(client, controller, executionId).then(note).catch((e) => setError(e instanceof Error ? e.message : String(e)));
    else if (first && !sentFirst.current) { sentFirst.current = true; void send(first); }
  }, [client, controller]); // eslint-disable-line react-hooks/exhaustive-deps

  // Once a streamed turn ends, the chat is written again from what the conversation kept.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (statuses.running) wasRunning.current = true;
    if (!streamUrl || statuses.running || !wasRunning.current || !executionId) return;
    wasRunning.current = false;
    const timer = setTimeout(() => { controller.clear(); void readBack(client, controller, executionId).then(note).finally(() => setStreamUrl(undefined)); }, 1500);
    return () => clearTimeout(timer);
  }, [client, controller, executionId, streamUrl, statuses.running]);
  // Without a stream of its own, the chat follows the conversation by reading it back: the team works for minutes in silence.
  useEffect(() => {
    if (!executionId || streamUrl) return;
    const timer = setInterval(() => void readBack(client, controller, executionId).then(note).catch(() => undefined), 5000);
    return () => clearInterval(timer);
  }, [client, controller, executionId, streamUrl]);
  // The search the Needs Analyst filed: its product names the conversation, its status says when the results are ready.
  useEffect(() => {
    if (!searchId || scored) return;
    const look = () => searchRow(client, searchId)
      .then((s) => { if (!s) return; if (s.product) setTitle(text(s.product)); if (text(s.status) === 'scored') setScored(true); }).catch(() => undefined);
    void look();
    const t = setInterval(() => void look(), 6000);
    return () => clearInterval(t);
  }, [client, searchId, scored]);

  async function send(said: string) {
    setError(undefined);
    if (!title) setTitle(said);
    try {
      const session = await retryWithBackoff(() => client.runs.startExecution({ entityId: TEAM_ID, input: said, executionId, enableHil: true }));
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

  const steps = [...statuses.memberSteps.values()];
  const stateOf = (name: string) => {
    const s = steps.find((x) => agentNamed(x.displayName)?.name === name)?.state;
    return s === 'working' || s === 'waiting' ? 'live' : s === 'done' ? 'done' : 'wait';
  };
  const working = steps.find((s) => s.state === 'working');

  return (
    <div className="scroll" style={{ display: 'flex', flexDirection: 'column', paddingBottom: 12 }}>
      <div className="topbar">
        <Back onClick={back} />
        <div className="grow"><div className="clamp" style={{ WebkitLineClamp: 1 }}>{title || 'New search'}</div>
          <div className="tiny" style={{ fontWeight: 400 }}>{scored ? 'The report is ready' : working ? `${agentNamed(working.displayName)?.name ?? working.displayName} is working` : executionId ? 'The team is on it' : 'Tell the team what you need'}</div></div>
        <div style={{ width: 40 }} />
      </div>
      {executionId && (
        <div className="card" style={{ padding: '10px 12px', marginBottom: 8 }}>
          <div className="team" style={{ justifyContent: 'space-between' }}>{AGENTS.map((a) => <Face key={a.key} agent={a} state={stateOf(a.name)} />)}</div>
        </div>
      )}
      {scored && searchId && <button className="btn ready" onClick={() => openResults(searchId)}>See the results</button>}
      <div className="chatbox">
        <ChatDiscussion
          controller={controller}
          onSend={(t) => void send(t)}
          onHilResponse={(g, t, s) => answer(g, t, s)}
          running={statuses.running}
          widgetRegistry={widgets}
          showSpeakerLabels
          showActiveMemberIndicator
          resolveMemberAvatar={portraitOf}
          inputHint="Add something…"
          hilInputHint="Your answer…"
          enableVoice={false}
          enableAttachments={false}
          emptyBuilder={() => <p className="empty">Say what you are looking for: the Needs Analyst asks only what is missing.</p>}
        />
      </div>
      {error && <p className="err">{error}</p>}
    </div>
  );
}
