import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import { ArrowUp, ChevronDown, Compass, Map, Sparkles, Sun, Timer, UserRound } from 'lucide-react';
import { fullName, startTrip, text, type Row } from '../agentivity';
import { useConversations } from '../conversations';
import { AGENTS } from '../data';
import { AgentFace } from '../ui';
import type { Adviser } from '../SignIn';

/** Ways to start, written for the chosen client: a click puts the words in the box, the adviser finishes them. */
const IDEAS: { label: string; Icon: typeof Map; say: (first: string) => string }[] = [
  { label: 'Plan a new trip', Icon: Map, say: (f) => `Plan a trip for ${f}: ` },
  { label: 'Inspire me where to go', Icon: Compass, say: (f) => `Inspire me: where could ${f} go this spring, 4 or 5 days, for about €1,500?` },
  { label: 'A road trip', Icon: Sun, say: (f) => `A road trip for ${f}, one week, small towns and good food: ` },
  { label: 'A last-minute escape', Icon: Timer, say: (f) => `A last-minute escape for ${f} next weekend, somewhere warm, under €900.` },
];

const isOpen = (s = '') => ['active', 'running', 'waitingforinput', 'paused'].includes(s.toLowerCase());

/** The first screen: the adviser asks the team for anything, for a client, in their own words. */
/** The box grows with what the adviser types, up to five lines, so no line is hidden. */
const fit = (el: HTMLTextAreaElement | null) => { if (!el) return; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 132)}px`; };
const grow = (e: FormEvent<HTMLTextAreaElement>) => fit(e.currentTarget);

export default function Ask({ me, clients, chosen, started, openTeam }: {
  me: Adviser; clients: Row[]; chosen?: Row; started: (c: Row, executionId: string) => void; openTeam: () => void;
}) {
  const adviser = useAgentivityClient();
  const [clientId, setClientId] = useState(text(chosen?.clientId));
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [nudge, setNudge] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const { convs } = useConversations();
  const c = clients.find((r) => text(r.clientId) === clientId);
  const first = c ? text(c.firstName) || fullName(c) : 'my client';
  const open = (convs ?? []).filter((x) => isOpen(x.state));
  const waiting = open.filter((x) => /waiting|paused/i.test(x.state)).length;
  useEffect(() => setNudge(false), [clientId]);
  useEffect(() => fit(box.current), [said]);

  function idea(say: (f: string) => string) {
    setSaid(say(first));
    requestAnimationFrame(() => { const t = box.current; if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } });
  }
  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (!said.trim()) return;
    if (!c) { setNudge(true); return; }
    setBusy(true);
    setError(undefined);
    try { started(c, await startTrip(adviser, c, me.name, said)); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); setBusy(false); }
  }

  return (
    <div className="ask">
      <img className="askbg" src="/img/atoll.jpg" alt="" />
      <div className="askshade" />
      <div className="askin">
        <span className="askpill"><Sparkles size={13} />13 agents, one full team for each conversation</span>
        <h1>What should the team<br />plan today, {me.name.split(' ')[0]}?</h1>
        <p className="asksub">Say it as your client said it. The Trip Manager asks what is missing, the specialists find flights, stays and tables, and the trip is filed as they go.</p>
      </div>

      <button className="asklive" onClick={openTeam}>
        <span className="faces">{AGENTS.slice(0, 4).map((a) => <AgentFace key={a.key} who={a.key} size={30} />)}</span>
        <b>{convs ? `${open.length} conversation${open.length === 1 ? '' : 's'} open` : 'The team'}</b>
        <span>{!convs ? 'Reading…' : waiting ? `${waiting} waiting for your answer` : open.length ? 'The team is working' : 'Ready when you are'}</span>
      </button>

      <form className="askbar" onSubmit={send}>
        <div className="askrow">
          <label className={`askwho ${nudge ? 'nudge' : ''}`} title="The client this is for">
            <UserRound size={14} />
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} aria-label="Client">
              <option value="">{nudge ? 'Choose the client first' : 'For which client?'}</option>
              {clients.map((r) => <option key={r.id} value={text(r.clientId)}>{fullName(r)}</option>)}
            </select>
            <ChevronDown size={14} />
          </label>
          <textarea ref={box} value={said} onChange={(e) => setSaid(e.target.value)} rows={1} onInput={grow}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
            placeholder={`A romantic 4-day trip to Seville for ${first === 'my client' ? 'my client' : first} and their partner, mid-April…`} />
          <button className="asksend" disabled={busy || !said.trim()} aria-label="Hand it to the team"><ArrowUp size={17} /></button>
        </div>
        {error && <p className="err">{error}</p>}
        {busy && <p className="askbusy">The team is starting…</p>}
      </form>
      <div className="askideas">
        {IDEAS.map(({ label, Icon, say }) => <button key={label} type="button" onClick={() => idea(say)}><Icon size={13} />{label}</button>)}
      </div>
    </div>
  );
}
