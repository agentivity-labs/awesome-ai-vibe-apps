import { useCallback, useEffect, useState } from 'react';
import { useAgentivityClient, type ExecutionStatuses } from '@agentivity-labs/sdk-react';
import { RefreshCw } from 'lucide-react';
import { TABLES, day, fullName, text, type Row } from '../agentivity';
import { readConversations, tripOf as tripOfConvo, type Convo } from '../conversations';
import { photoFor } from '../photos';
import { AGENTS, type AgentKey } from '../data';
import { AgentFace, useAgentFace } from '../ui';
import { useRows } from '../useRows';

const STATE: Record<string, [string, string]> = {
  active: ['Working', 'work'], running: ['Working', 'work'], waitingforinput: ['Waiting for an answer', 'wait'], paused: ['Waiting for an answer', 'wait'],
  completed: ['Done', 'done'], closed: ['Closed', 'done'], failed: ['Failed', 'fail'], cancelled: ['Cancelled', 'done'],
};
const stateOf = (s: string) => STATE[s.toLowerCase()] ?? [s, 'done'];
const isOpen = (s: string) => ['active', 'running', 'waitingforinput', 'paused'].includes(s.toLowerCase());
const ago = (iso?: string) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
/** Our description of an agent, by its name in the team. */
const about = (name = '') => AGENTS.find((a) => name.toLowerCase().includes(a.name.toLowerCase().split(' ')[0]!.toLowerCase()));
const short = (s = '', n = 110) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

type Conversation = Convo & { steps?: ExecutionStatuses };

/**
 * The 13 agents are roles, not people: every conversation with a client gets its own full team, so they all work at once.
 * The screen shows each conversation with the agents that took part in it, then each role with the conversations it is in.
 */
export default function Team({ openTrip, openTalk }: { openTrip: (t: Row) => void; openTalk: (executionId: string, c?: Row) => void }) {
  const client = useAgentivityClient();
  const clients = useRows(TABLES.clients);
  const trips = useRows(TABLES.trips);
  const [convs, setConvs] = useState<Conversation[]>();

  /** The trip a conversation works on: the trip that keeps its id. */
  const tripOf = (cv: Convo) => tripOfConvo(trips.rows, cv);
  const clientOf = (id?: string) => (id ? clients.rows?.find((c) => text(c.clientId) === id) : undefined);

  // The adviser's conversations with the team (and colleagues' they may see), with where each agent stands in them.
  const read = useCallback(async () => {
    const list = (await readConversations(client).catch(() => [] as Convo[])).slice(0, 20);
    const all = await Promise.all(list.map(async (e) => ({ ...e, steps: (await client.runs.fetchExecutionStatuses(e.executionId).catch(() => undefined)) ?? undefined })));
    setConvs(all.sort((a, b) => Number(isOpen(b.state)) - Number(isOpen(a.state)) || (b.updatedAt ?? b.createdAt ?? '').localeCompare(a.updatedAt ?? a.createdAt ?? '')));
  }, [client]);
  useEffect(() => { void read(); const t = setInterval(() => void read(), 10_000); return () => clearInterval(t); }, [read]);

  const open = (convs ?? []).filter((c) => isOpen(c.state));
  const stepsOf = (c: Conversation) => [...(c.steps?.memberSteps.values() ?? [])].filter((s) => s.state);
  /** In which open conversations each role has taken part. */
  const rolesIn = (name: string) => open.filter((c) => stepsOf(c).some((s) => about(s.displayName)?.name === name));
  const working = (name: string) => open.some((c) => stepsOf(c).some((s) => about(s.displayName)?.name === name && s.state === 'working'));

  return (
    <div className="page">
      <div className="head">
        <div>
          <h1>AI team</h1>
          <p className="sub">{AGENTS.length} roles · {open.length} conversations open · each conversation gets its own full team, so they all run at the same time</p>
        </div>
        <button className="ghost" onClick={() => { clients.reload(); trips.reload(); void read(); }}><RefreshCw size={14} />Refresh</button>
      </div>

      <h3 className="section">Conversations with the team</h3>
      {convs && !convs.length && <p className="sub">No conversation yet.</p>}
      {!convs && <p className="sub">Reading the conversations…</p>}
      <div className="convs">
        {(convs ?? []).map((r) => {
          const t = tripOf(r); const c = clientOf(r.clientId); const [label, tone] = stateOf(r.state);
          const steps = stepsOf(r).sort((x, y) => Number(!!y.isManager) - Number(!!x.isManager));
          const first = r.startedBy?.split(' ')[0] || 'the adviser';
          const busy = steps.filter((s) => s.state === 'working');
          const lead = steps.find((s) => s.isManager);
          const doing = busy.length
            ? <><b>{busy.map((s) => s.displayName).join(', ')}</b> {busy.length > 1 ? 'are' : 'is'} working{busy[0]!.activity ? `: ${short(busy[0]!.activity, 90)}` : ''}</>
            : isOpen(r.state) ? <><b>{lead?.displayName ?? 'Trip Manager'}</b> is waiting for {first}</>
            : lead?.summary ? <><b>{lead.displayName}</b>: {short(lead.summary, 90)}</> : null;
          return (
            <button key={r.executionId} className={`conv ${isOpen(r.state) ? '' : 'past'}`} onClick={() => (t ? openTrip(t) : openTalk(r.executionId, c))}>
              {t ? <span className="thumb" style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }} /> : <span className="thumb none" />}
              <div className="what">
                <b>{c ? fullName(c) : r.subject || 'A conversation'}{t && <> · {text(t.destination).split(',')[0]}</>}</b>
                <small>{t ? `${text(t.startDate) ? `${day(t.startDate)} → ${day(t.endDate)}` : 'Dates to set'} · ` : 'No trip linked · '}{r.startedBy ? `${r.startedBy} · ` : ''}{ago(r.updatedAt ?? r.createdAt)}</small>
                {doing && <p className="doing">{doing}</p>}
              </div>
              <div className="who">
                <span className={`st ${tone}`}>● {label}</span>
                <span className="faces">
                  {steps.map((s) => { const a = about(s.displayName); return a ? <span key={s.memberEntityId} className={`f ${s.state}`} title={`${s.displayName} · ${s.state}`}><AgentFace who={a.key} size={26} /></span> : null; })}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <h3 className="section">The 13 roles</h3>
      <div className="teamgrid real">
        {AGENTS.map((a, i) => {
          const inConvs = rolesIn(a.name);
          return (
            <article key={a.key} className={'agent' + (i === 0 ? ' lead' : '') + (working(a.name) ? ' busy' : '')}>
              <AgentFace who={a.key} size={i === 0 ? 96 : 64} />
              <div>
                <Said who={a.key} name={a.name} job={a.job} />
                <span className="inconv">{inConvs.length ? `In ${inConvs.length} open conversation${inConvs.length > 1 ? 's' : ''}: ${inConvs.map((c) => { const p = clientOf(c.clientId); return p ? text(p.firstName) : c.startedBy; }).join(', ')}` : 'In no open conversation'}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/** An agent's name and line as the workspace says them, else the app's own. */
function Said({ who, name, job }: { who: AgentKey; name: string; job: string }) {
  const face = useAgentFace(who);
  return <><b>{face?.name || name}</b><small>{face?.line || job}</small></>;
}
