import { useState } from 'react';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import { TABLES, day, fullName, money, text, today, type Row } from '../agentivity';
import { photoFor } from '../photos';
import { statusName, statusTone } from '../tripStatus';
import { useRows } from '../useRows';
import { NewClient } from '../NewClient';
import type { Adviser } from '../SignIn';

const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

/** The adviser's day: what needs them, the trips leaving soon, and the two things they start: a client, a trip. */
export default function Home({ me, go, open, plan, openTrip }: {
  me: Adviser; go: (s: 'requests' | 'trips') => void; open: (c: Row) => void; plan: (c?: Row) => void; openTrip: (t: Row) => void;
}) {
  const clients = useRows(TABLES.clients);
  const trips = useRows(TABLES.trips, 'startDate asc');
  const approvals = useRows(TABLES.approvals);
  const [adding, setAdding] = useState(false);
  const byId = new Map((clients.rows ?? []).map((c) => [text(c.clientId), c]));
  const waiting = (approvals.rows ?? []).filter((a) => text(a.status).toLowerCase() === 'pending');
  const all = trips.rows ?? [];
  const count = (k: string) => all.filter((t) => text(t.status).toLowerCase() === k).length;
  const soon = all.filter((t) => text(t.startDate) >= today()).slice(0, 4);

  return (
    <div className="page home">
      <div className="head">
        <div>
          <h1>{hello()}, {me.name.split(' ')[0]}.</h1>
          <p className="sub">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · the team works on {count('planning')} {count('planning') === 1 ? 'trip' : 'trips'}</p>
        </div>
        <button className="ghost" onClick={() => setAdding(true)}><Plus size={15} />New client</button>
        <button className="dark" onClick={() => plan()}><Sparkles size={15} />Plan a trip</button>
      </div>

      <div className="tiles">
        <button className={`tile${waiting.length ? ' hot' : ''}`} onClick={() => go('requests')}><b>{approvals.rows ? waiting.length : '–'}</b><span>Need you</span><ArrowRight size={15} /></button>
        <button className="tile" onClick={() => go('trips')}><b>{trips.rows ? count('planning') : '–'}</b><span>Team planning</span><ArrowRight size={15} /></button>
        <button className="tile" onClick={() => go('trips')}><b>{trips.rows ? count('booked') : '–'}</b><span>Booked</span><ArrowRight size={15} /></button>
        <div className="tile"><b>{clients.rows ? clients.rows.length : '–'}</b><span>Clients</span></div>
      </div>

      <div className="homecols">
        <section>
          <h3>Needs you</h3>
          {approvals.rows && !waiting.length && <p className="sub">Nothing waits for an adviser. The team carries on.</p>}
          {waiting.slice(0, 4).map((a) => {
            const c = byId.get(text(a.clientId));
            return (
              <button key={a.id} className="needs" onClick={() => go('requests')}>
                <span className="kind">{text(a.kind)}</span>
                <b>{c ? fullName(c) : text(a.clientId)}</b>
                <small>{text(a.reason ?? a.summary).slice(0, 110)}</small>
                <span className="amt">{money(a.amount, a.currency)}</span>
              </button>
            );
          })}
        </section>
        <section>
          <h3>Leaving soon</h3>
          {trips.rows && !soon.length && <p className="sub">No trip on the calendar yet.</p>}
          <div className="soon">
            {soon.map((t) => {
              const c = byId.get(text(t.clientId));
              return (
                <button key={t.id} className="soon-card" onClick={() => openTrip(t)} style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }}>
                  <span className={`pill ${statusTone(t.status)}`}>{statusName(t.status)}</span>
                  <div><b>{text(t.destination).split(',')[0]}</b><small>{c ? fullName(c) : text(t.clientId)} · {day(t.startDate)}</small></div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
      {adding && <NewClient close={() => setAdding(false)} added={(c) => { setAdding(false); open(c); }} />}
    </div>
  );
}
