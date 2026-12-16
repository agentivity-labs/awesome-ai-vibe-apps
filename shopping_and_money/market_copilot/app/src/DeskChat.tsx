import { useEffect, useMemo, useRef, useState } from 'react';
import { agentNamed, avatarUrl } from './team';
import {
  ChatController, ChatDiscussion, buildArtifactsBundle, retryWithBackoff, useAgentivityClient, useExecutionStatuses, useRunStream,
  useStreamResync, type AgentivityClient, type ChatHilGate, type ChatMessage,
} from '@agentivity-labs/sdk-react';

export const BASE_URL: string = import.meta.env.VITE_AGENTIVITY_BASE_URL ?? '';
export const TEAM_ID: string = import.meta.env.VITE_MARKET_TEAM_ID ?? '';
declare const __AGENTIVITY_KEY__: boolean;
/** True when the app's server holds a workspace key and the team is set: the desk can talk. */
export const CONNECTED = __AGENTIVITY_KEY__ && !!TEAM_ID;
/** Each browser is an anonymous visitor, asked for by the app's server with the key it keeps (agentivity-key-server.ts). */
export const newVisitor = () => fetch('/agentivity/visitor', { method: 'POST' }).then((r) => r.json());

const widgets = buildArtifactsBundle();
const KEPT = 'mc.desk.execution';
const COLORS: Record<string, string> = { Copilot: '#d9773f', 'Market Reader': '#ecebe8', 'Setup Builder': '#c9a227', Scanner: '#7fa7c9', Skeptic: '#a58ad0', Dispatcher: '#8c8c8c' };
const avatarOf = (m: { displayName?: string }) => { const a = agentNamed(m.displayName); if (a) return { imageUrl: avatarUrl(a), color: a.color }; const c = m.displayName && COLORS[m.displayName]; return c ? { color: c } : undefined; };

/** What the conversation kept and the chat does not show yet, written into it, and the question waiting, if any. */
async function readBack(client: AgentivityClient, controller: ChatController, executionId: string) {
  const threads = await client.conversations.fetchExecutionThreads(executionId);
  const thread = threads.find((t) => t.isDefault) ?? threads[0];
  if (!thread) return;
  if (!controller.threads.some((t) => t.threadId === thread.threadId))
    controller.addThread({ threadId: thread.threadId, contextId: '', runId: thread.runId ?? '', title: thread.title, isDefault: true, status: thread.status });
  const known = new Set(controller.messagesFor(thread.threadId).map((m) => m.id));
  for (const m of await client.conversations.fetchExecutionThreadMessages({ executionId, threadId: thread.threadId })) {
    if (known.has(m.messageId)) continue;
    const message: ChatMessage = {
      id: m.messageId, role: m.authorType === 'user' ? 'user' : m.authorType === 'system' ? 'system' : 'assistant',
      contextId: '', threadId: thread.threadId, runId: m.runId ?? '', text: m.text,
      authorId: m.authorId, authorName: m.authorName, metadata: m.metadata, createdAt: m.createdAt ?? new Date(),
    };
    controller.addMessage(thread.threadId, message);
  }
  const request = (await client.runs.fetchPendingHil(executionId).catch(() => undefined))?.requests[0];
  if (!request) { if (controller.pendingHilGate) controller.clearHilGate(); }
  else if (controller.pendingHilGate?.requestId !== request.requestId)
    controller.setHilGate({ requestId: request.requestId, threadId: thread.threadId, question: request.question ?? '', title: typeof request['title'] === 'string' ? request['title'] : 'Your answer' });
}

/**
 * "Ask the desk": the trader's conversation with the Market Copilot team. Each message carries the chart that is open (symbol and
 * timeframe), so "is this a sell here?" means the chart on screen. The conversation is kept for this browser tab.
 */
export function DeskChat({ symbol, tf, ask, asked }: { symbol: string; tf: string; ask?: string; asked?: () => void }) {
  const client = useAgentivityClient();
  const [round, setRound] = useState(0);
  const controller = useMemo(() => new ChatController({ contextId: TEAM_ID }), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [executionId, setExecutionId] = useState<string | undefined>(() => sessionStorage.getItem(KEPT) ?? undefined);
  const [streamUrl, setStreamUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const { events } = useRunStream(streamUrl);
  useEffect(() => events.forEach(controller.feedEvent), [events, controller]);
  const statuses = useExecutionStatuses(executionId, { controller });
  useStreamResync(client, controller, executionId);

  // A kept conversation is read back once.
  useEffect(() => { if (executionId) void readBack(client, controller, executionId).catch((e) => setError(e instanceof Error ? e.message : String(e))); },
    [client, controller]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once a streamed turn ends, the chat is written again from what the conversation kept.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (statuses.running) wasRunning.current = true;
    if (!streamUrl || statuses.running || !wasRunning.current || !executionId) return;
    wasRunning.current = false;
    const timer = setTimeout(() => { controller.clear(); void readBack(client, controller, executionId).finally(() => setStreamUrl(undefined)); }, 1500);
    return () => clearTimeout(timer);
  }, [client, controller, executionId, streamUrl, statuses.running]);
  // Without a stream of its own (a reopened conversation), the chat follows the conversation by reading it back.
  useEffect(() => {
    if (!executionId || streamUrl) return;
    const timer = setInterval(() => void readBack(client, controller, executionId).catch(() => undefined), 5000);
    return () => clearInterval(timer);
  }, [client, controller, executionId, streamUrl]);

  async function send(said: string) {
    setError(undefined);
    const input = `[Chart open: ${symbol}, ${tf}] ${said}`;
    try {
      const session = await retryWithBackoff(() => client.runs.startExecution({ entityId: TEAM_ID, input, executionId, enableHil: true }));
      sessionStorage.setItem(KEPT, session.executionId);
      setExecutionId(session.executionId);
      setStreamUrl(session.streamUrl);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }
  async function answer(gate: ChatHilGate, said: string, source: string) {
    if (!executionId) return;
    setError(undefined);
    try { await retryWithBackoff(() => client.runs.submitHilResponse({ executionId, requestId: gate.requestId, response: said, source })); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }
  // A question sent from elsewhere in the app ("Ask the desk a question about it", "Discuss with the desk").
  useEffect(() => { if (ask) { void send(ask); asked?.(); } }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = () => { sessionStorage.removeItem(KEPT); setExecutionId(undefined); setStreamUrl(undefined); setError(undefined); setRound((r) => r + 1); };

  const working = [...statuses.memberSteps.values()].find((s) => s.state === 'working');
  return (
    <div className="pn right desk">
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <h3>Ask the desk</h3>
        {executionId && <a className="lbl" style={{ cursor: 'pointer' }} onClick={fresh}>New conversation</a>}
      </div>
      <div className="lbl" style={{ marginTop: 6 }}>
        {working ? `${working.displayName} is working…` : statuses.running ? 'The desk is on it…' : `About the chart on screen: ${symbol.replace(/USDT$/, '')} · ${tf}. Chart reading only.`}
      </div>
      {!executionId && (
        <div className="chips" style={{ marginTop: 10 }}>
          {['Is this a sell here?', 'What would change your mind?', 'Scan my watchlist'].map((q) => <span key={q} style={{ cursor: 'pointer' }} onClick={() => void send(q)}>{q}</span>)}
        </div>
      )}
      <div className="deskchat">
        <ChatDiscussion
          key={round}
          controller={controller}
          onSend={(t) => void send(t)}
          onHilResponse={(g, t, s) => answer(g, t, s)}
          running={statuses.running}
          widgetRegistry={widgets}
          showSpeakerLabels
          showActiveMemberIndicator
          resolveMemberAvatar={avatarOf}
          inputHint="Ask about this chart…"
          hilInputHint="Your answer…"
          enableVoice={false}
          enableAttachments={false}
          emptyBuilder={() => <p className="lbl" style={{ padding: '18px 4px' }}>The copilot reads the candles through its tool and answers with a plan: zone, trigger, stop, target. Analysis only, not financial advice.</p>}
        />
      </div>
      {error && <div className="lbl or" style={{ marginTop: 6 }}>{error}</div>}
    </div>
  );
}
