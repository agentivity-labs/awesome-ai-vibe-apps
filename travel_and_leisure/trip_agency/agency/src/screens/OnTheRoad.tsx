import { useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarDays, MapPin, RefreshCw } from 'lucide-react';
import { TABLES, day, fullName, initials, text, today, type Row } from '../agentivity';
import { convoOf, useConversations } from '../conversations';
import { AdviserChat } from '../AdviserChat';
import { PersonFace } from '../ui';
import { photoFor } from '../photos';
import { useRows } from '../useRows';
import type { Adviser } from '../SignIn';

const DAY = 86_400_000;
const dayN = (t: Row) => Math.floor((Date.parse(today()) - Date.parse(text(t.startDate))) / DAY) + 1;
const length = (t: Row) => Math.round((Date.parse(text(t.endDate)) - Date.parse(text(t.startDate))) / DAY) + 1;
/** Today's line of the plan, if the plan is written day by day. */
function todayLine(t: Row) {
  const parts = text(t.itinerary).split(/\s(?=(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Day\s?\d+)[^:]{0,14}:)/).map((s) => s.trim()).filter(Boolean);
  const wd = new Date().toLocaleDateString('en-GB', { weekday: 'short' });
  return parts.find((p) => p.startsWith(wd) || p.startsWith(`Day ${dayN(t)}`) || p.startsWith(`Day${dayN(t)}`)) ?? parts[dayN(t) - 1];
}

/** The clients travelling today: where they are, today's plan, what the team did when something changed, and what needs an adviser. */
export default function OnTheRoad({ me, openTrip }: { me: Adviser; openTrip: (t: Row) => void }) {
  const trips = useRows(TABLES.trips, 'startDate asc');
  const clients = useRows(TABLES.clients);
  const approvals = useRows(TABLES.approvals);
  const [pick, setPick] = useState<number>();
  const { convs, reload: reloadConvs } = useConversations();

  const now = today();
  const away = (trips.rows ?? []).filter((t) => {
    const s = text(t.status).toLowerCase();
    return s !== 'cancelled' && (s === 'on trip' || (text(t.startDate) <= now && text(t.endDate) >= now));
  });
  const soon = (trips.rows ?? []).filter((t) => text(t.startDate) > now && Date.parse(text(t.startDate)) - Date.parse(now) <= 14 * DAY && !/cancel/i.test(text(t.status)));
  const who = (t: Row) => clients.rows?.find((c) => text(c.clientId) === text(t.clientId));
  const open = (t: Row) => (approvals.rows ?? []).filter((a) => text(a.clientId) === text(t.clientId) && text(a.status).toLowerCase() === 'pending');
  const sel = away.find((t) => t.id === pick) ?? away[0];

  return (
    <div className="page roadpage">
      <div className="head">
        <div><h1>On the road</h1><p className="sub">{trips.rows ? `${away.length} ${away.length === 1 ? 'client travels' : 'clients travel'} today · ${away.reduce((n, t) => n + open(t).length, 0)} need an adviser` : 'Reading…'}</p></div>
        <button className="ghost" onClick={() => { trips.reload(); approvals.reload(); }}><RefreshCw size={14} />Refresh</button>
      </div>
      {trips.rows && !away.length && <div className="block"><p className="sub">Nobody is travelling today.</p></div>}
      {away.length > 0 && (
        <div className="road2">
          <ul className="away">
            {away.map((t) => {
              const c = who(t); const asks = open(t);
              return (
                <li key={t.id} className={sel?.id === t.id ? 'on' : ''} onClick={() => setPick(t.id)}>
                  <span className="ph" style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }} />
                  <div><b>{c ? fullName(c) : text(t.clientId)}</b><small><MapPin size={11} /> {text(t.destination).split(',')[0]} · day {dayN(t)} of {length(t)}</small></div>
                  {asks.length > 0 ? <span className="flag"><AlertTriangle size={12} />{asks.length}</span> : <span className="ok">●</span>}
                </li>
              );
            })}
          </ul>
          {sel && (
            <article className="today">
              <div className="hero" style={{ backgroundImage: `url(${photoFor(text(sel.destination))})` }}>
                <div className="who">
                  {who(sel) && <PersonFace initials={initials(fullName(who(sel)!))} size={48} />}
                  <div><h1>{who(sel) ? fullName(who(sel)!) : text(sel.clientId)}</h1><p><MapPin size={13} /> {text(sel.destination)} · day {dayN(sel)} of {length(sel)} · home {day(sel.endDate)}</p></div>
                  <button className="ghost" onClick={() => openTrip(sel)}>Trip file<ArrowRight size={14} /></button>
                </div>
              </div>
              <div className="todaycols">
                <section className="block">
                  <h3><CalendarDays size={14} />Today</h3>
                  <p className="plan">{todayLine(sel) ?? 'No plan written for today.'}</p>
                  {text(sel.lodging) && <p className="sub">Staying: {text(sel.lodging)}</p>}
                  {open(sel).map((a) => (
                    <div key={a.id} className="alertbox"><AlertTriangle size={14} /><div><b>{text(a.kind)}</b><small>{text(a.reason)}</small><button className="dark mini" onClick={() => openTrip(sel)}>Decide in the trip file</button></div></div>
                  ))}
                </section>
                <section className="block chatbox">
                  <h3>With the team, live</h3>
                  {convs && <AdviserChat key={`${sel.id}-${convoOf(convs, trips.rows, sel)?.executionId ?? 'new'}`} trip={sel} executionId={convoOf(convs, trips.rows, sel)?.executionId} client={who(sel)} me={me} started={() => void reloadConvs()}
                    hint={`No conversation with the team for this trip yet: tell them what ${text(who(sel)?.firstName) || 'your client'} needs.`} />}
                </section>
              </div>
            </article>
          )}
        </div>
      )}
      {soon.length > 0 && (
        <section className="leaving">
          <h3>Leaving in the next two weeks</h3>
          <div className="soon">{soon.map((t) => (
            <button key={t.id} className="soon-card" onClick={() => openTrip(t)} style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }}>
              <div><b>{text(t.destination).split(',')[0]}</b><small>{who(t) ? fullName(who(t)!) : text(t.clientId)} · {day(t.startDate)}</small></div>
            </button>
          ))}</div>
        </section>
      )}
    </div>
  );
}
