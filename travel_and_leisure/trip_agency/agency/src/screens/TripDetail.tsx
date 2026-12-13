import { useState, type FormEvent } from 'react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import {
  ArrowLeft, BedDouble, CalendarDays, Check, CreditCard, MessageSquare, Pencil, Plane, Plus, Ticket, UserRound, Users, Wallet, X,
} from 'lucide-react';
import { TABLES, day, decide, fullName, initials, list, money, text, type Row } from '../agentivity';
import { convoOf, useConversations } from '../conversations';
import { AdviserChat } from '../AdviserChat';
import { PersonFace } from '../ui';
import { photoFor } from '../photos';
import { statusName, statusTone } from '../tripStatus';
import { useRows } from '../useRows';
import type { Adviser } from '../SignIn';

const STATUSES = ['planning', 'waiting for client', 'awaiting approval', 'booked', 'on trip', 'done', 'cancelled'];
const codeOf = (b: Row) => { try { const d = JSON.parse(text(b.details) || '{}'); return text(d.confirmationCode ?? d.code ?? d.reference); } catch { return ''; } };
const masked = (n: unknown) => { const s = text(n); return s.length > 4 ? `•••• ${s.slice(-4)}` : s; };
const age = (birth: unknown, on: unknown) => {
  const b = new Date(text(birth)), d = new Date(text(on) || Date.now());
  if (isNaN(b.getTime())) return '';
  let a = d.getFullYear() - b.getFullYear();
  if (d < new Date(d.getFullYear(), b.getMonth(), b.getDate())) a--;
  return `${a} at departure`;
};
/** "Fri: … Sat: … Sun: …" or "Day 1: …", one line a day. */
const daysOf = (plan: string) => plan.split(/\s(?=(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Day\s?\d+)[^:]{0,14}:)/).map((s) => s.trim()).filter(Boolean);

/** The payment of the trip: what the Payment Agent wrote, else what the bookings and requests show. */
function paymentOf(trip: Row, booked: Row[], asks: Row[], payment?: Row) {
  const t = { ...trip, ...(payment ?? {}) };
  const confirmed = booked.filter((b) => /confirm|booked|paid/i.test(text(b.status)));
  const paid = Number(t.amountPaid) || confirmed.reduce((s, b) => s + (Number(b.price) || 0), 0);
  const payAsk = asks.find((a) => /payment/i.test(text(a.kind)));
  const fromAsk = payAsk && (/approved/i.test(text(payAsk.status)) ? 'awaiting payment' : 'refused');
  const status = text(t.paymentStatus) || (confirmed.length ? 'paid' : fromAsk ?? (booked.length ? 'awaiting payment' : 'not started'));
  const due = Number(t.amountDue) || booked.reduce((s, b) => s + (Number(b.price) || 0), 0);
  return { status, paid, due, reference: text(t.paymentReference), at: text(t.paidAt) };
}

export default function TripDetail({ trip, me, back, openClient }: { trip: Row; me: Adviser; back: () => void; openClient: (c: Row) => void }) {
  const client = useAgentivityClient();
  const [t, setT] = useState(trip);
  const clients = useRows(TABLES.clients);
  const bookings = useRows(TABLES.bookings);
  const approvals = useRows(TABLES.approvals);
  const travellers = useRows(TABLES.travellers || TABLES.bookings);
  const payments = useRows(TABLES.payments || TABLES.bookings);
  const trips = useRows(TABLES.trips);
  const { convs, reload: reloadConvs } = useConversations();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Row | 'new'>();
  const [error, setError] = useState<string>();

  const cid = text(t.clientId);
  const c = clients.rows?.find((r) => text(r.clientId) === cid);
  const booked = (bookings.rows ?? []).filter((b) => text(b.tripId) === String(t.id));
  const asks = (approvals.rows ?? []).filter((a) => text(a.clientId) === cid && (!text(a.trip ?? a.tripId) || text(a.trip ?? a.tripId) === String(t.id)));
  const people = TABLES.travellers ? (travellers.rows ?? []).filter((p) => text(p.tripId) === String(t.id)) : [];
  const payment = TABLES.payments ? (payments.rows ?? []).filter((p) => text(p.tripId) === String(t.id)).at(-1) : undefined;
  const pay = paymentOf(t, booked, asks, payment);
  const cur = text(t.currency) || 'EUR';

  async function run(job: () => Promise<unknown>) {
    setBusy(true); setError(undefined);
    try { await job(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  const setStatus = (status: string) => run(async () => setT(await client.dataTables.updateRow(TABLES.trips, t.id, { status })));
  const answer = (a: Row, ok: boolean) => run(async () => {
    if (!(await decide(client, me.name, a, ok, note, convoOf(convs, trips.rows, t)?.executionId))) setError('Decision saved; this trip has no conversation with the team to tell.');
    setNote(''); approvals.reload();
  });

  return (
    <div className="page tripfile">
      <div className="hero" style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }}>
        <button className="ghost back" onClick={back}><ArrowLeft size={15} />Back</button>
        <div className="who">
          <div>
            <span className={`pill static ${statusTone(t.status)}`}>{statusName(t.status)}</span>
            <h1>{text(t.destination)}</h1>
            <p><CalendarDays size={13} /> {day(t.startDate)} → {day(t.endDate)} · {text(t.travelers) || '?'} travellers</p>
          </div>
          {c && <button className="ghost" onClick={() => openClient(c)}><PersonFace initials={initials(fullName(c))} size={24} />{fullName(c)}</button>}
          <select className="status" value={text(t.status).toLowerCase()} disabled={busy} onChange={(e) => void setStatus(e.target.value)} aria-label="Status of the trip">
            {[...new Set([...STATUSES, text(t.status).toLowerCase()])].filter(Boolean).map((s) => <option key={s} value={s}>{statusName(s)}</option>)}
          </select>
        </div>
      </div>
      {error && <p className="err">{error}</p>}

      <div className="tiles">
        <div className="tile"><b>{money(t.budget, cur) || '–'}</b><span>Budget</span></div>
        <div className="tile"><b>{money(pay.due, cur) || '–'}</b><span>Booked total</span></div>
        <div className={`tile pay ${pay.status.replace(/\s/g, '-')}`}><b>{money(pay.paid, cur) || money(0, cur)}{pay.due > pay.paid && <small> of {money(pay.due, cur)}</small>}</b><span><CreditCard size={13} /> {pay.status[0]?.toUpperCase() + pay.status.slice(1)}{pay.reference ? ` · ${pay.reference}` : ''}{pay.at ? ` · ${day(pay.at)}` : ''}</span></div>
        <div className="tile"><b>{people.length || text(t.travelers) || '–'}</b><span>Travellers{people.length ? ' named' : ''}</span></div>
      </div>

      <div className="filecols">
        <div className="maincol">
          <section className="block">
            <h3><Users size={14} />Travellers{TABLES.travellers && <button className="ghost mini" onClick={() => setEditing('new')}><Plus size={13} />Add</button>}</h3>
            {people.length > 0 ? (
              <table className="people"><thead><tr><th>Name as on the passport</th><th>Born</th><th>Nationality</th><th>Document</th><th>Seat · meal</th><th /></tr></thead>
                <tbody>{people.map((p) => (
                  <tr key={p.id}>
                    <td><b>{text(p.fullName)}</b>{/^(true|yes)$/i.test(text(p.isLead)) && <span className="lead">lead</span>}</td>
                    <td>{day(p.birthDate)}<small>{age(p.birthDate, t.startDate)}</small></td>
                    <td>{text(p.nationality)}</td>
                    <td><span className="nowrap">{text(p.documentType) || 'Passport'} {masked(p.documentNumber)}</span><small>{p.documentExpiry ? `until ${day(p.documentExpiry)}` : 'expiry missing'}</small></td>
                    <td>{[text(p.seatPreference), text(p.mealPreference)].filter(Boolean).join(' · ') || '–'}</td>
                    <td><button className="ghost icon" onClick={() => setEditing(p)} aria-label="Edit"><Pencil size={13} /></button></td>
                  </tr>
                ))}</tbody></table>
            ) : (
              <div className="missing">
                <p>{TABLES.travellers ? 'No traveller named yet: the Trip Manager asks before booking flights, or add them here.' : 'Travellers are not recorded yet.'}</p>
                {c && <ul>{[fullName(c) + ' (client)', ...list(c.travelCompanions)].map((p) => <li key={p}><UserRound size={13} />{p}</li>)}</ul>}
              </div>
            )}
          </section>

          <section className="block">
            <h3><Ticket size={14} />Bookings</h3>
            {text(t.flight) && <p className="line"><Plane size={14} />{text(t.flight)}</p>}
            {text(t.lodging) && <p className="line"><BedDouble size={14} />{text(t.lodging)}</p>}
            {booked.length > 0 ? (
              <table className="bk"><tbody>{booked.map((b) => (
                <tr key={b.id}><td><Ticket size={13} />{text(b.kind)}</td><td>{text(b.label)}</td><td>{codeOf(b)}</td><td><span className={`st ${/confirm/i.test(text(b.status)) ? 'ok' : ''}`}>{text(b.status)}</span></td><td>{money(b.price, b.currency)}</td></tr>
              ))}</tbody></table>
            ) : <p className="sub">Nothing booked yet.</p>}
          </section>

          {text(t.itinerary) && (
            <section className="block">
              <h3><CalendarDays size={14} />{daysOf(text(t.itinerary)).length > 1 ? 'Day by day' : 'Plan'}</h3>
              {daysOf(text(t.itinerary)).length > 1 ? (
                <ol className="days">{daysOf(text(t.itinerary)).map((d, i) => { const [h, ...rest] = d.split(':'); return <li key={i}><b>{h}</b><span>{rest.join(':')}</span></li>; })}</ol>
              ) : <p className="line">{text(t.itinerary)}</p>}
            </section>
          )}
        </div>

        <aside className="sidecol">
          <section className="block">
            <h3><Wallet size={14} />Decisions</h3>
            {asks.length === 0 && <p className="sub">The team asked nothing of an adviser for this trip.</p>}
            {asks.map((a) => {
              const open = text(a.status).toLowerCase() === 'pending';
              return (
                <div key={a.id} className={`ask ${open ? 'open' : ''}`}>
                  <div className="row"><b>{text(a.kind)}</b><span>{money(a.amount, a.currency)}</span></div>
                  <small>{text(a.reason)}</small>
                  {open ? (
                    <>
                      <input placeholder="A note with your decision" value={note} onChange={(e) => setNote(e.target.value)} />
                      <div className="row"><button className="ghost" disabled={busy} onClick={() => void answer(a, false)}><X size={14} />Refuse</button><button className="dark" disabled={busy} onClick={() => void answer(a, true)}><Check size={14} />Approve</button></div>
                    </>
                  ) : <em>{text(a.status)} by {text(a.decidedBy) || '—'}{a.adviserNote ? `: ${text(a.adviserNote)}` : ''}</em>}
                </div>
              );
            })}
          </section>

          <section className="block chatbox">
            <h3><MessageSquare size={14} />With the team</h3>
            {convs && trips.rows ? <AdviserChat key={convoOf(convs, trips.rows, t)?.executionId ?? 'new'} executionId={convoOf(convs, trips.rows, t)?.executionId} trip={t} client={c} me={me} started={() => void reloadConvs()}
              hint="No conversation of yours on this trip: write to the team to start one." /> : <p className="sub">Reading…</p>}
          </section>
        </aside>
      </div>
      {editing && <TravellerSheet trip={t} p={editing === 'new' ? undefined : editing} close={() => setEditing(undefined)} saved={() => { setEditing(undefined); travellers.reload(); }} />}
    </div>
  );
}

function TravellerSheet({ trip, p, close, saved }: { trip: Row; p?: Row; close: () => void; saved: () => void }) {
  const client = useAgentivityClient();
  const [f, setF] = useState({
    fullName: text(p?.fullName), birthDate: text(p?.birthDate).slice(0, 10), nationality: text(p?.nationality), documentType: text(p?.documentType) || 'Passport',
    documentNumber: text(p?.documentNumber), documentExpiry: text(p?.documentExpiry).slice(0, 10), seatPreference: text(p?.seatPreference), mealPreference: text(p?.mealPreference),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(undefined);
    try {
      const data = { ...f, tripId: String(trip.id), clientId: text(trip.clientId) };
      if (p) await client.dataTables.updateRow(TABLES.travellers, p.id, data); else await client.dataTables.insertRow(TABLES.travellers, data);
      saved();
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); } finally { setBusy(false); }
  }
  return (
    <div className="overlay" onClick={close}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <header><div><h2>{p ? 'Traveller' : 'Add a traveller'}</h2><p className="sub">As written on the passport: the airline needs it exactly.</p></div><button type="button" className="x" onClick={close} aria-label="Close"><X size={18} /></button></header>
        <label>Full name<input value={f.fullName} onChange={set('fullName')} required autoFocus /></label>
        <div className="two"><label>Born<input type="date" value={f.birthDate} onChange={set('birthDate')} /></label><label>Nationality<input value={f.nationality} onChange={set('nationality')} /></label></div>
        <div className="two"><label>Document<input value={f.documentType} onChange={set('documentType')} /></label><label>Number<input value={f.documentNumber} onChange={set('documentNumber')} /></label><label>Valid until<input type="date" value={f.documentExpiry} onChange={set('documentExpiry')} /></label></div>
        <div className="two"><label>Seat<input value={f.seatPreference} onChange={set('seatPreference')} placeholder="aisle" /></label><label>Meal<input value={f.mealPreference} onChange={set('mealPreference')} placeholder="vegetarian" /></label></div>
        {error && <p className="err">{error}</p>}
        <button className="dark go" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </div>
  );
}
