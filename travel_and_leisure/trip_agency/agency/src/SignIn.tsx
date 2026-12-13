import { useState, type FormEvent } from 'react';
import { Plane } from 'lucide-react';
import { useAgentivityClient, type AgentivityClient, type UserToken } from '@agentivity-labs/sdk-react';
import { KEY_ID } from './agentivity';

export interface Adviser { name: string; email: string }

/** The adviser stays signed in on this computer: their token (renewed while their session lasts) and who they are. */
const KEPT = 'trip-agency.adviser';
interface Kept { adviser: Adviser; token: UserToken }
const read = (): Kept | undefined => { try { return JSON.parse(localStorage.getItem(KEPT) ?? '') as Kept; } catch { return undefined; } };
const keep = (k: Kept) => localStorage.setItem(KEPT, JSON.stringify(k));

/** Speaks as the adviser, and keeps each next token. */
function speakAs(client: AgentivityClient, adviser: Adviser, token: UserToken) {
  keep({ adviser, token: { token: token.token, expiresAt: token.expiresAt } });
  client.setUserToken(token, async () => {
    const next = await client.keys.renew(KEY_ID);
    keep({ adviser, token: { token: next.token, expiresAt: next.expiresAt } });
    return next;
  });
}

/** The adviser signed in on this computer before, if their session still lasts. */
export async function restore(client: AgentivityClient): Promise<Adviser | undefined> {
  const k = read();
  if (!k) return undefined;
  try {
    client.setUserToken(k.token);
    const fresh = Date.parse(String(k.token.expiresAt)) - Date.now() > 60_000 ? k.token : await client.keys.renew(KEY_ID);
    speakAs(client, k.adviser, fresh);
    return k.adviser;
  } catch {
    client.setUserToken(null);
    localStorage.removeItem(KEPT);
    return undefined;
  }
}

export async function signOut(client: AgentivityClient) {
  localStorage.removeItem(KEPT);
  await client.keys.signOut(KEY_ID).catch(() => undefined);
}

/** Advisers sign in with their own account of the workspace, through the agency's key. */
export function SignIn({ onIn }: { onIn: (a: Adviser) => void }) {
  const client = useAgentivityClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const signed = await client.keys.signIn({ keyId: KEY_ID, email, password });
      const adviser = { name: signed.user.name || email.split('@')[0]!, email: signed.user.email || email };
      speakAs(client, adviser, signed);
      onIn(adviser);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="signin">
      <div className="signin-card">
        <aside className="signin-photo" style={{ backgroundImage: 'url(/img/santorini.jpg)' }}>
          <div className="logo"><Plane size={18} /></div>
          <div>
            <h1>Every trip, planned by the team.<br />Decided by you.</h1>
            <p>The AI team plans and books. You step in where a person is needed.</p>
          </div>
        </aside>
        <form onSubmit={submit}>
          <h2>Advisers' desk</h2>
          <p className="sub">Sign in with your agency account.</p>
          <label>Email<input type="email" autoComplete="username" placeholder="you@agency.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error && <p className="err">{error}</p>}
          <button className="go" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <small className="foot">Trip Agency · example data, made-up bookings</small>
        </form>
      </div>
    </div>
  );
}
