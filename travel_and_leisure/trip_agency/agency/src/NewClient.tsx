import { useState, type FormEvent } from 'react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import { X } from 'lucide-react';
import { TABLES, newClientId, type Row } from './agentivity';

const split = (s: string) => s.split(',').map((t) => t.trim()).filter(Boolean);

/** An adviser adds a client: a row of the `clients` table, with the client's id made here, once. */
export function NewClient({ close, added }: { close: () => void; added: (c: Row) => void }) {
  const client = useAgentivityClient();
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', homeCity: '', preferences: '', travelCompanions: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const row = await client.dataTables.insertRow(TABLES.clients, {
        clientId: newClientId(f.firstName),
        firstName: f.firstName.trim(),
        lastName: f.lastName.trim(),
        email: f.email.trim(),
        homeCity: f.homeCity.trim(),
        preferences: split(f.preferences),
        travelCompanions: split(f.travelCompanions),
      });
      added(row);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onClick={close}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <header><div><h2>New client</h2><p className="sub">Their file: the team reads it and keeps it up to date.</p></div><button type="button" className="x" onClick={close} aria-label="Close"><X size={18} /></button></header>
        <div className="two">
          <label>First name<input value={f.firstName} onChange={set('firstName')} required autoFocus /></label>
          <label>Last name<input value={f.lastName} onChange={set('lastName')} required /></label>
        </div>
        <div className="two">
          <label>Email<input type="email" value={f.email} onChange={set('email')} placeholder="name@example.com" /></label>
          <label>Home city<input value={f.homeCity} onChange={set('homeCity')} /></label>
        </div>
        <label>Tastes<input value={f.preferences} onChange={set('preferences')} placeholder="good food, views, no early mornings" /><small>Separated by commas</small></label>
        <label>Travels with<input value={f.travelCompanions} onChange={set('travelCompanions')} placeholder="Hugo (partner)" /></label>
        {error && <p className="err">{error}</p>}
        <button className="dark go" disabled={busy}>{busy ? 'Adding…' : 'Add the client'}</button>
      </form>
    </div>
  );
}
