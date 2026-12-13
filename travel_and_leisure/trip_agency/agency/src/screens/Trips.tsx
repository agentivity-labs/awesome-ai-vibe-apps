import { useEffect, useState } from 'react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import { TABLES, day, money, text, type Row } from '../agentivity';
import { photoFor } from '../photos';
import { statusName } from '../tripStatus';

const STAGES = [
  { key: 'planning', name: 'Team planning' },
  { key: 'awaiting approval', name: 'Waiting for an adviser' },
  { key: 'booked', name: 'Booked' },
  { key: 'on trip', name: 'On the road' },
];

/** The trips as the team writes them (the `trips` table), by stage. */
export default function Trips({ openTrip, names }: { openTrip: (t: Row) => void; names: Record<string, string> }) {
  const client = useAgentivityClient();
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string>();
  useEffect(() => {
    client.dataTables.listRowsPage(TABLES.trips, { orderBy: 'createdAt desc', limit: 200 }).then((p) => setRows(p.rows)).catch((e) => setError(String(e?.message ?? e)));
  }, [client]);
  const known = new Set(STAGES.map((s) => s.key));
  const stages = [...STAGES, ...[...new Set(rows.map((r) => text(r.status).toLowerCase()))].filter((s) => s && !known.has(s)).map((s) => ({ key: s, name: statusName(s) }))];

  return (
    <div className="page">
      <div className="head"><div><h1>Trips</h1><p className="sub">From the first message to the trip home</p></div></div>
      {error && <p className="err">{error}</p>}
      <div className="board">
        {stages.map((s) => {
          const cards = rows.filter((t) => text(t.status).toLowerCase() === s.key);
          return (
            <section key={s.key} className="col">
              <h3>{s.name}<span>{cards.length}</span></h3>
              {cards.map((t) => (
                <button key={t.id} className="tcard" onClick={() => openTrip(t)}>
                  <span className="tph" style={{ backgroundImage: `url(${photoFor(text(t.destination))})` }} />
                  <b>{text(t.destination)}</b>
                  <small>{names[text(t.clientId)] || text(t.clientId)}</small>
                  <small>{day(t.startDate)} → {day(t.endDate)} · {text(t.travelers)} {Number(t.travelers) === 1 ? 'traveller' : 'travellers'} · {money(t.budget, t.currency)}</small>
                </button>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
