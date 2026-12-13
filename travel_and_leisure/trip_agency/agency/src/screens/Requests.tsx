import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, SendHorizontal, X } from 'lucide-react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import { TABLES, conversationOf, decide as decideRow, money, text, type Row } from '../agentivity';
import { convoOf, useConversations } from '../conversations';
import type { Adviser } from '../SignIn';

type Convo = Awaited<ReturnType<typeof conversationOf>>;
const TABS = ['Needs you', 'Decided'];

/**
 * What the team asks the advisers (the `approvals` table, written by the Trip Manager), and the trip's conversation beside it.
 * A decision is written in the row, then said in that conversation: the message wakes the Trip Manager up.
 */
export default function Requests({ me }: { me: Adviser }) {
  const client = useAgentivityClient();
  const [rows, setRows] = useState<Row[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [trips, setTrips] = useState<Row[]>([]);
  const { convs } = useConversations();
  /** The conversation an approval is about: that of the trip it names, else of the client's latest trip that has one. */
  const convoFor = (a: Row) => {
    const named = trips.find((t) => String(t.id) === text(a.trip ?? a.tripId));
    const theirs = [named, ...trips.filter((t) => text(t.clientId) === text(a.clientId)).sort((x, y) => y.createdAt.localeCompare(x.createdAt))];
    for (const t of theirs) { const cv = t && convoOf(convs, trips, t); if (cv) return cv.executionId; }
    return '';
  };
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState<number>();
  const [convo, setConvo] = useState<Convo | null>();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    setError(undefined);
    try {
      const [page, clients, tripPage] = await Promise.all([
        client.dataTables.listRowsPage(TABLES.approvals, { orderBy: 'createdAt desc', limit: 100 }),
        client.dataTables.listRowsPage(TABLES.clients, { limit: 500 }).catch(() => ({ rows: [] as Row[] })),
        client.dataTables.listRowsPage(TABLES.trips, { limit: 500 }).catch(() => ({ rows: [] as Row[] })),
      ]);
      setTrips(tripPage.rows);
      setRows(page.rows);
      setNames(Object.fromEntries(clients.rows.map((c) => [text(c.clientId), `${text(c.firstName)} ${text(c.lastName)}`.trim()])));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [client]);
  useEffect(() => void load(), [load]);

  const who = (r: Row) => names[text(r.clientId)] || text(r.clientId);
  const pending = (r: Row) => text(r.status).toLowerCase() === 'pending';
  const list = rows.filter((r) => (tab === 0 ? pending(r) : !pending(r)));
  const row = rows.find((r) => r.id === open) ?? list[0];

  useEffect(() => {
    setConvo(undefined);
    if (!row) return;
    let alive = true;
    const id = convoFor(row);
    if (!id) { setConvo(null); return; }
    conversationOf(client, id).then((c) => alive && setConvo(c ?? null)).catch(() => alive && setConvo(null));
    return () => {
      alive = false;
    };
  }, [client, row?.id, trips, convs]); // eslint-disable-line react-hooks/exhaustive-deps

  async function decide(approved: boolean) {
    if (!row) return;
    setBusy(true);
    setError(undefined);
    try {
      const id = convoFor(row);
      if (!(await decideRow(client, me.name, row, approved, note, id))) setError('Decision saved; this trip has no conversation with the team to tell.');
      setNote('');
      await load();
      if (id) setConvo(await conversationOf(client, id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="req">
      <section className="inbox">
        <h1>Requests</h1>
        <p className="sub">{rows.filter(pending).length} need you <button className="ghost icon" onClick={() => void load()} aria-label="Refresh"><RefreshCw size={13} /></button></p>
        <div className="seg">
          {TABS.map((t, i) => <button key={t} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>{t}</button>)}
        </div>
        <ul>
          {list.map((r) => (
            <li key={r.id} className={row?.id === r.id ? 'on' : ''} onClick={() => setOpen(r.id)}>
              <div>
                <b>{who(r)}</b><time>{new Date(r.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
                <p>{text(r.reason)}</p>
                <span className={'need ' + (pending(r) ? 'warm' : 'teal')}>● {pending(r) ? text(r.kind) : `${text(r.status)} by ${text(r.decidedBy) || '—'}`}</span>
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="empty">Nothing here right now.</li>}
        </ul>
        {error && <p className="err">{error}</p>}
      </section>

      <section className="convo">
        {row ? (
          <>
            <header>
              <div><b>{who(row)}</b><small>{text(row.clientId)} · {text(row.kind)}{row.amount ? ` · ${money(row.amount, row.currency)}` : ''} · trip {text(row.trip)}</small></div>
              {pending(row) && (
                <>
                  <button className="ghost" disabled={busy} onClick={() => void decide(false)}><X size={15} /> Refuse</button>
                  <button className="dark" disabled={busy} onClick={() => void decide(true)}><Check size={15} /> Approve</button>
                </>
              )}
            </header>
            <div className="msgs">
              <div className="from"><span className="who">What the team asks</span><div className="bubble team">{text(row.reason)}{row.proposal ? <><br /><br />{text(row.proposal)}</> : null}</div></div>
              {convo === undefined && <div className="typing">Reading the conversation…</div>}
              {convo === null && <div className="typing">No conversation with the team for this trip.</div>}
              {convo?.messages.map((m) =>
                m.authorType === 'user' ? (
                  <div key={m.messageId} className="bubble client">{m.authorName && <span className="who">{m.authorName}</span>}{m.text}</div>
                ) : (
                  <div key={m.messageId} className="from"><span className="who">{m.authorName || 'Trip Manager'}</span><div className="bubble team">{m.text}</div></div>
                ),
              )}
            </div>
            {pending(row) && (
              <div className="composer">
                <input placeholder="A note with your decision, for the team…" value={note} onChange={(e) => setNote(e.target.value)} />
                <button aria-label="Approve with this note" disabled={busy} onClick={() => void decide(true)}><SendHorizontal size={16} /></button>
              </div>
            )}
          </>
        ) : (
          <p className="empty">No request selected.</p>
        )}
      </section>
    </div>
  );
}
