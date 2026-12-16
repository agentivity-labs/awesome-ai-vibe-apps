import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChatController, ChatDiscussion, ChatMessageBubble, ChatTeamProgress, TeamGraph, buildArtifactsBundle, retryWithBackoff, useAgentivityClient,
  useExecutionStatuses, useRunStream, useStreamResync, useTeamProgress, type AgUiChatMember, type AgUiTeamMember, type AgentivityClient, type ChatHilGate,
  type ChatMessage,
} from '@agentivity-labs/sdk-react';
import { DynamicBoard } from '../../widgets/DynamicBoard';
import { CONNECTED, ME, TEAM_ID, myAnalyses, readBoard, type CubeAnalysis } from '../../lib/cube';
import { agentNamed, avatarUrl } from '../../lib/team';
import './analyze.css';

const SUGGESTIONS = [
  'How is our monthly recurring revenue trending?',
  'Compare revenue growth across our regions',
  'Detect any anomalies in support ticket volume',
  'How is our marketing spend split across campaigns?',
  'Compare churn rates across customer segments',
  'Which support categories breach the SLA most often?',
];

const KEPT = 'cube.execution';
const widgets = buildArtifactsBundle();
/** Each agent with its portrait and colour, in the chat, its team progress and the team graph. */
const avatarOf = (m: AgUiChatMember | { displayName?: string }) => {
  const a = agentNamed(m.displayName);
  return a ? { imageUrl: avatarUrl(a), color: a.color } : undefined;
};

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
    controller.addMessage(thread.threadId, {
      id: m.messageId, role: m.authorType === 'user' ? 'user' : m.authorType === 'system' ? 'system' : 'assistant',
      contextId: '', threadId: thread.threadId, runId: m.runId ?? '', text: m.text,
      authorId: m.authorId, authorName: m.authorName, metadata: m.metadata, createdAt: m.createdAt ?? new Date(),
    } as ChatMessage);
  }
  const request = (await client.runs.fetchPendingHil(executionId).catch(() => undefined))?.requests[0];
  if (!request) { if (controller.pendingHilGate) controller.clearHilGate(); }
  else if (controller.pendingHilGate?.requestId !== request.requestId)
    controller.setHilGate({ requestId: request.requestId, threadId: thread.threadId, question: request.question ?? '', title: 'Your answer' });
}

interface Props {
  open?: CubeAnalysis | null;
  onOpened?: () => void;
  onSaved?: () => void;
}

/**
 * Analyze: a question goes to the theCube team in the workspace. The chat is the SDK's (ChatDiscussion): the Cube Lead's words, and
 * the team at work, one line per agent with what it does and its result to open. While the team works, the board pane shows the
 * team itself (the SDK's TeamGraph), each agent lit by its real status; the Cube Lead's answer carries the board, drawn there, with
 * the SQL that gave each number. The specialists' notes to the Lead stay in their lines of team progress, not in the chat.
 */
export function AnalyzeView({ open, onOpened, onSaved }: Props) {
  const client = useAgentivityClient();
  const [round, setRound] = useState(0);
  const controller = useMemo(() => new ChatController({ contextId: TEAM_ID }), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [executionId, setExecutionId] = useState<string | undefined>(() => sessionStorage.getItem(KEPT) ?? undefined);
  const [streamUrl, setStreamUrl] = useState<string>();
  const [analysis, setAnalysis] = useState<Omit<CubeAnalysis, 'id' | 'createdAt'> | null>(null);
  const [error, setError] = useState<string>();
  const [showSql, setShowSql] = useState(false);
  useEffect(() => setShowSql(false), [analysis]);
  const { events } = useRunStream(streamUrl);
  useEffect(() => events.forEach(controller.feedEvent), [events, controller]);
  const statuses = useExecutionStatuses(executionId, { controller });
  useStreamResync(client, controller, executionId);
  /** When the last question went to the team, to find the analysis it saves. */
  const startedAt = useRef(0);
  const boardSeen = useRef(new Set<string>());

  // A saved analysis opened from the Library: its question and the Lead's headline, with its board.
  useEffect(() => {
    if (!open) return;
    sessionStorage.removeItem(KEPT);
    setExecutionId(undefined);
    setStreamUrl(undefined);
    setRound((r) => r + 1);
    setAnalysis(open);
    onOpened?.();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open || executionId) return;
    const id = 'opened';
    controller.addThread({ threadId: id, contextId: '', runId: '', title: 'Opened', isDefault: true, status: 'Open' });
    const at = new Date();
    controller.addMessage(id, { id: 'q', role: 'user', contextId: '', threadId: id, runId: '', text: open.question, createdAt: at } as ChatMessage);
    controller.addMessage(id, { id: 'a', role: 'assistant', contextId: '', threadId: id, runId: '', text: open.headline, authorName: 'Cube Lead', createdAt: at } as ChatMessage);
  }, [controller]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // The board: the Cube Lead's answer carries it. Looked for in the conversation while the team works and once it stops.
  useEffect(() => {
    if (!executionId) return;
    const look = async () => {
      const threads = await client.conversations.fetchExecutionThreads(executionId);
      const thread = threads.find((t) => t.isDefault) ?? threads[0];
      if (!thread) return;
      for (const m of await client.conversations.fetchExecutionThreadMessages({ executionId, threadId: thread.threadId })) {
        if (boardSeen.current.has(m.messageId) || !agentNamed(m.authorName ?? undefined)?.lead) continue;
        const found = readBoard(m.text ?? '');
        if (!found) continue;
        boardSeen.current.add(m.messageId);
        startedAt.current = 0;
        setAnalysis(found);
        onSaved?.();
      }
      // The turn is over and its answer has no board: the one the team saved for this browser during this turn, if any.
      const over = !statuses.running && (statuses.jobFinished || ['completed', 'failed', 'cancelled'].includes(statuses.executionState));
      if (over && startedAt.current) {
        const latest = (await myAnalyses().catch(() => []))[0];
        if (latest && Date.parse(latest.createdAt) >= startedAt.current - 5000) { setAnalysis(latest); onSaved?.(); }
        startedAt.current = 0;
      }
    };
    void look().catch(() => undefined);
    if (!statuses.running) return;
    const timer = setInterval(() => void look().catch(() => undefined), 4000);
    return () => clearInterval(timer);
  }, [executionId, statuses.running, statuses.executionState, statuses.jobFinished]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(said: string) {
    setError(undefined);
    setAnalysis(null);
    try {
      // The person's id goes with the question, so that the Lead saves the analysis for this browser's Library.
      const session = await retryWithBackoff(() => client.runs.startExecution({ entityId: TEAM_ID, input: `[user: ${ME}] ${said}`, executionId, enableHil: true }));
      startedAt.current = Date.now();
      sessionStorage.setItem(KEPT, session.executionId);
      setExecutionId(session.executionId);
      setStreamUrl(session.streamUrl);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); throw e; }
  }
  async function answer(gate: ChatHilGate, said: string, source: string) {
    if (!executionId) return;
    setError(undefined);
    try { await retryWithBackoff(() => client.runs.submitHilResponse({ executionId, requestId: gate.requestId, response: said, source })); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }
  function startNewSession() {
    sessionStorage.removeItem(KEPT);
    boardSeen.current.clear();
    setExecutionId(undefined);
    setStreamUrl(undefined);
    setAnalysis(null);
    setError(undefined);
    setRound((r) => r + 1);
  }

  function exportBoard() {
    if (!analysis) return;
    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'thecube-analysis.json' });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // The team at work, drawn with the SDK's ChatTeamProgress under the question it answers. Each line says what the agent does in
  // plain words: the platform's own description when it reads as one, otherwise the agent's job. No result to open: the agents'
  // notes carry SQL and JSON, and the chat shows neither (the SQL is on the board, under "How it was computed").
  const progress = useTeamProgress(controller, { executionId });
  const technical = /question:|person id|row id|user:|```|\{|\bselect\b|\bsql\b|saved/i;
  const shownProgress = progress && {
    ...progress,
    agents: progress.agents.map((a) => {
      const job = agentNamed(a.displayName)?.job;
      const description = a.description && !technical.test(a.description) ? a.description : a.status === 'pending' ? undefined : job;
      return { ...a, description, result: undefined };
    }),
  };

  // In the chat: the user's words and the Cube Lead's answer, never its notes to the team, nor JSON or SQL. Its answer with the
  // board says its words; the board is drawn on the right.
  const messageBuilder = (m: ChatMessage) => {
    const agent = agentNamed(m.authorName ?? undefined);
    if (m.role === 'assistant' && agent && !agent.lead) return null;
    const all = controller.messagesFor(m.threadId);
    const at = all.findIndex((x) => x.id === m.id);
    const nextUser = all.findIndex((x, i) => i > at && x.role === 'user');
    const lastOfTurn = all.slice(at + 1, nextUser < 0 ? undefined : nextUser).every((x) => x.role !== 'assistant' || !agentNamed(x.authorName ?? undefined)?.lead);
    const found = m.role === 'assistant' ? readBoard(m.text ?? '') : undefined;
    // The Lead speaks to the person once per question: its answer (the last it says, once the team is done), or a question it asks.
    // Everything else it says ("Bringing in the Insight Analyst…") is a note to its team: the team progress shows who works.
    if (m.role === 'assistant' && !found && !/\?\s*$/.test(m.text ?? '') && (!lastOfTurn || (nextUser < 0 && statuses.running))) return null;
    // The board itself, in whatever block the Lead wrote it, is drawn on the right: the chat keeps only its words.
    const words = (t: string) => t.replace(/```[\s\S]*?(```|$)/g, '').replace(/\n\s*\{[\s\S]*$/, '').trim();
    // The person's id, sent with the question for the Library, is not part of what they said.
    const text = found ? found.said || found.headline : m.role === 'user' ? (m.text ?? '').replace(/^\[user: [^\]]*\]\s*/, '') : words(m.text ?? '');
    if (!text) return null;
    const bubble = <ChatMessageBubble message={{ ...m, text, blocks: undefined }} widgetRegistry={widgets} showSpeakerLabel resolveMemberAvatar={avatarOf} />;
    const lastQuestion = m.role === 'user' && nextUser < 0;
    return lastQuestion && shownProgress?.visible
      ? <>{bubble}<ChatTeamProgress progress={shownProgress} resolveMemberAvatar={avatarOf} /></>
      : bubble;
  };

  // The team as the execution reports it, for the graph: every member with its live status, the Cube Lead in the middle.
  const steps = [...statuses.memberSteps.values()];
  const members: AgUiTeamMember[] = steps.filter((s) => s.displayName).map((s) => ({ memberEntityId: s.memberEntityId, displayName: s.displayName! }));
  const hub = steps.find((s) => s.isManager || agentNamed(s.displayName)?.lead)?.memberEntityId;
  const working = steps.find((s) => s.state === 'working');
  const status = analysis ? 'done' : statuses.running ? 'running' : 'idle';
  const sub = !analysis && statuses.running
    ? `${working?.displayName ?? 'The team'} ${working?.activity ? `· ${working.activity}` : 'is working…'}`
    : analysis
      ? `${analysis.domain} · ${analysis.layout} layout · ${analysis.queries.length} SQL ${analysis.queries.length === 1 ? 'query' : 'queries'} on your tables`
      : 'Ask a question in the chat to generate an analysis.';

  return (
    <div className="view-analyse">
      <div className="chat">
        <div className="chat-header">
          <div className="chat-header-top">
            <div>
              <div className="crumb">theCube / <b>Analyze</b></div>
              <div className="chat-title">{executionId || open ? 'Analysis' : 'New analysis'}</div>
            </div>
            <button className="icon-btn" title="New analysis" aria-label="New analysis" onClick={startNewSession}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
          </div>
        </div>
        {!CONNECTED ? (
          <div className="messages"><div className="msg assistant"><div className="bubble">
            <p><b>No team connected.</b> theCube asks its questions to the theCube team in an Agentivity workspace. Set the workspace, the team and an API key in <code>.env.local</code> (see the README), then start the app again.</p>
          </div></div></div>
        ) : (
          <div className="cube-chat">
            <ChatDiscussion
              key={round}
              controller={controller}
              executionId={executionId}
              onSend={(t) => send(t)}
              onHilResponse={(g, t, s) => answer(g, t, s)}
              onNewConversation={startNewSession}
              running={statuses.running}
              widgetRegistry={widgets}
              messageBuilder={messageBuilder}
              showSpeakerLabels
              showTeamProgress={false}
              showActiveMemberIndicator={false}
              resolveMemberAvatar={avatarOf}
              inputHint="Ask a question about your customers, revenue, support or marketing…"
              hilInputHint="Your answer…"
              enableVoice={false}
              enableAttachments={false}
              emptyBuilder={() => (
                <div className="suggestions">
                  {SUGGESTIONS.map((s) => <button key={s} type="button" className="suggestion-chip" onClick={() => void send(s).catch(() => undefined)}>{s}</button>)}
                </div>
              )}
            />
            {error && <div className="msg assistant"><div className="bubble err">{error}</div></div>}
          </div>
        )}
      </div>

      <div className="board-wrap">
        <div className="board-header">
          <div className="board-header-top">
            <div>
              <div className="crumb">Analyze / <b>Dynamic Board</b></div>
              <div className="board-title-row">
                <div className="board-title">{analysis?.headline ?? 'Dynamic Board'}</div>
                <div className={`board-badge badge-${status}`}>{status}</div>
              </div>
              <div className="board-sub">{sub}</div>
            </div>
            <div className="board-actions">
              {analysis && analysis.queries.length > 0 && <button className="btn-ghost" onClick={() => setShowSql((v) => !v)}>{showSql ? 'Hide the SQL' : 'How it was computed'}</button>}
              {analysis && <button className="btn-ghost" onClick={exportBoard}>Export</button>}
            </div>
          </div>
        </div>
        {analysis && showSql && (
          <div className="sql-list">
            {analysis.queries.map((q, i) => (
              <div className="sql-item" key={i}><div className="sql-label">{q.label} <span>· {q.table}</span></div><pre>{q.sql}</pre></div>
            ))}
          </div>
        )}
        {analysis
          ? <div className="board-arrive" key={analysis.headline}><DynamicBoard {...analysis.board} /></div>
          : statuses.running && members.length
            ? <div className="team-at-work"><TeamGraph controller={controller} members={members} hubMemberId={hub} statuses={statuses.members} resolveMemberAvatar={avatarOf} interactive={false} /></div>
            : <div className="empty-board">{statuses.running ? 'The team is starting on your question…' : 'Ask a question in the chat to generate an analysis.'}</div>}
      </div>
    </div>
  );
}
