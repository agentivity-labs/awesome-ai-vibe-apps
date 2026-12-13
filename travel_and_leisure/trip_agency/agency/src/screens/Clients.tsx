import { useState } from 'react';
import { Plus } from 'lucide-react';
import { TABLES, fullName, initials, list, text, type Row } from '../agentivity';
import { PersonFace } from '../ui';
import { photoFor } from '../photos';
import { headlineTrip, statusName } from '../tripStatus';
import { useRows } from '../useRows';
import { NewClient } from '../NewClient';

const short = (iso: unknown) => {
  const d = new Date(text(iso));
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

/** The agency's clients (the `clients` table), each with their next trip, or their latest. */
export default function Clients({ open }: { open: (c: Row) => void }) {
  const clients = useRows(TABLES.clients);
  const trips = useRows(TABLES.trips);
  const [adding, setAdding] = useState(false);
  const error = clients.error ?? trips.error;

  return (
    <div className="page">
      <div className="head">
        <div><h1>Clients</h1><p className="sub">{clients.rows ? `${clients.rows.length} clients` : 'Reading…'}</p></div>
        <button className="dark" onClick={() => setAdding(true)}><Plus size={15} />New client</button>
      </div>
      {error && <p className="err">{error}</p>}
      <div className="grid4">
        {clients.rows?.map((c) => {
          const name = fullName(c);
          const mine = (trips.rows ?? []).filter((t) => text(t.clientId) === text(c.clientId));
          const t = headlineTrip(mine);
          return (
            <button key={c.id} className="client" onClick={() => open(c)}>
              <div className={`cv${t ? '' : ' empty'}`} style={t ? { backgroundImage: `url(${photoFor(text(t.destination))})` } : undefined}>
                {t && <span className="next">{text(t.destination).split(',')[0]} · {short(t.startDate)}</span>}
                {t && <span className="state">{statusName(t.status)}</span>}
                {!t && <span className="none">No trip yet</span>}
              </div>
              <div className="body">
                <PersonFace initials={initials(name)} size={44} />
                <b>{name}</b>
                <small>{[text(c.homeCity), text(c.clientId)].filter(Boolean).join(' · ')}{mine.length > 1 ? ` · ${mine.length} trips` : ''}</small>
                <div className="tags">{list(c.preferences).slice(0, 3).map((p) => <span key={p}>{p}</span>)}</div>
              </div>
            </button>
          );
        })}
      </div>
      {adding && <NewClient close={() => setAdding(false)} added={(c) => { setAdding(false); clients.reload(); open(c); }} />}
    </div>
  );
}
