import { ArrowLeft, BedDouble, CalendarDays, Plane, Sparkles, Ticket, Users, Wallet } from 'lucide-react';
import { TABLES, day, fullName, initials, list, money, text, type Row } from '../agentivity';
import { PersonFace } from '../ui';
import { photoFor } from '../photos';
import { headlineTrip, statusName, statusTone } from '../tripStatus';
import { useRows } from '../useRows';

const codeOf = (b: Row) => {
  try {
    const d = JSON.parse(text(b.details) || '{}');
    return text(d.confirmationCode ?? d.code ?? d.reference);
  } catch {
    return '';
  }
};

/** Everything about one client: who they are, what waits for an adviser, and each trip with its bookings. */
export default function ClientDetail({ c, back, plan, openTrip }: { c: Row; back: () => void; plan: (c: Row) => void; openTrip: (t: Row) => void }) {
  const trips = useRows(TABLES.trips, 'startDate desc');
  const bookings = useRows(TABLES.bookings);
  const approvals = useRows(TABLES.approvals);
  const name = fullName(c);
  const mine = (trips.rows ?? []).filter((t) => text(t.clientId) === text(c.clientId));
  const waiting = (approvals.rows ?? []).filter((a) => text(a.clientId) === text(c.clientId) && text(a.status).toLowerCase() === 'pending');
  const top = headlineTrip(mine);
  const error = trips.error ?? bookings.error ?? approvals.error;

  return (
    <div className="page detail">
      <div className="hero" style={{ backgroundImage: `url(${top ? photoFor(text(top.destination)) : '/img/plane.jpg'})` }}>
        <button className="ghost back" onClick={back}><ArrowLeft size={15} />Clients</button>
        <div className="who">
          <PersonFace initials={initials(name)} size={64} />
          <div>
            <h1>{name}</h1>
            <p>{[text(c.homeCity), text(c.email), text(c.clientId)].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="acts">
            <button className="dark" onClick={() => plan(c)}><Sparkles size={15} />Plan a trip</button>
          </div>
        </div>
      </div>

      <div className="cols">
        <aside className="facts">
          <h3>Travels with</h3>
          {list(c.travelCompanions).length ? <ul>{list(c.travelCompanions).map((p) => <li key={p}><Users size={13} />{p}</li>)}</ul> : <p className="sub">Alone, as far as we know</p>}
          <h3>Tastes</h3>
          <div className="tags">{list(c.preferences).map((p) => <span key={p}>{p}</span>)}{!list(c.preferences).length && <p className="sub">The team learns them in the chat</p>}</div>
          {list(c.documentTypes).length > 0 && (<><h3>Documents</h3><ul>{list(c.documentTypes).map((d, i) => <li key={d}>{d}{list(c.documentExpiryDates)[i] ? ` · until ${day(list(c.documentExpiryDates)[i])}` : ''}</li>)}</ul></>)}
          {waiting.length > 0 && (
            <>
              <h3>Needs an adviser</h3>
              {waiting.map((a) => <div key={a.id} className="ask"><b>{text(a.kind)}</b><span>{money(a.amount, a.currency)}</span><small>{text(a.reason ?? a.summary).slice(0, 140)}</small></div>)}
            </>
          )}
        </aside>

        <section className="trips">
          <h3>Trips <span>{mine.length}</span></h3>
          {error && <p className="err">{error}</p>}
          {trips.rows && !mine.length && <div className="empty-trip"><p>No trip yet.</p><button className="dark" onClick={() => plan(c)}><Sparkles size={15} />Plan the first one</button></div>}
          {mine.map((t) => {
            const booked = (bookings.rows ?? []).filter((b) => text(b.tripId) === String(t.id));
            const spent = booked.reduce((s, b) => s + (Number(b.price) || 0), 0);
            return (
              <button key={t.id} className="trip-card" onClick={() => openTrip(t)}>
                <div className="ph" style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }}><span className={`pill ${statusTone(t.status)}`}>{statusName(t.status)}</span></div>
                <div className="info">
                  <h2>{text(t.destination)}</h2>
                  <div className="meta">
                    <span><CalendarDays size={13} />{day(t.startDate)} → {day(t.endDate)}</span>
                    <span><Users size={13} />{text(t.travelers) || '?'} travellers</span>
                    <span><Wallet size={13} />{money(t.budget, t.currency) || 'No budget'}{spent ? ` · ${money(spent, t.currency)} booked` : ''}</span>
                  </div>
                  {text(t.flight) && <p><Plane size={13} />{text(t.flight)}</p>}
                  {text(t.lodging) && <p><BedDouble size={13} />{text(t.lodging)}</p>}
                  {text(t.itinerary) && <p className="plan">{text(t.itinerary)}</p>}
                  {booked.length > 0 && (
                    <table className="bk">
                      <tbody>{booked.map((b) => (
                        <tr key={b.id}><td><Ticket size={13} />{text(b.kind)}</td><td>{text(b.label)}</td><td>{codeOf(b)}</td><td>{money(b.price, b.currency)}</td></tr>
                      ))}</tbody>
                    </table>
                  )}
                </div>
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}
