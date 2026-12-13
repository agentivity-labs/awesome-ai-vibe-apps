import { useEffect, useState } from 'react';
import { useAgentivityClient, type AgentivityClient } from '@agentivity-labs/sdk-react';
import { TABLES, money, rowsOf, searchRow, text, type Row } from '../agentivity';
import { Img } from '../Img';
import { isOpen, type Talk } from '../searches';
import { AGENTS, Face } from '../team';
import { Score } from '../ui';

/** A conversation with what the team filed for it: the search, its products, its stores. */
export interface Summary { talk: Talk; searchId: string; search?: Row; products: Row[]; reports: Row[]; top?: Row }

const cache = new Map<string, Summary>();
async function summarize(c: AgentivityClient, talk: Talk): Promise<Summary | undefined> {
  if (!talk.searchId) return undefined;
  const had = cache.get(talk.searchId);
  if (had && text(had.search?.status) === 'scored' && had.products.length) return { ...had, talk };
  const [search, products, reports] = await Promise.all([
    searchRow(c, talk.searchId).catch(() => undefined),
    rowsOf(c, TABLES.products, talk.searchId).catch(() => [] as Row[]),
    rowsOf(c, TABLES.reports, talk.searchId).catch(() => [] as Row[]),
  ]);
  const top = products.filter((p) => p.score != null).sort((a, b) => Number(a.rank ?? 99) - Number(b.rank ?? 99))[0];
  const s = { talk, searchId: talk.searchId, search, products, reports, top };
  cache.set(talk.searchId, s);
  return s;
}

/** What the team filed for each of the shopper's conversations. */
export function useSummaries(talks?: Talk[]) {
  const client = useAgentivityClient();
  const [all, setAll] = useState<Summary[]>();
  useEffect(() => {
    if (!talks) return;
    let live = true;
    void Promise.all(talks.slice(0, 15).map((t) => summarize(client, t).catch(() => undefined))).then((s) => { if (live) setAll(s.filter((x): x is Summary => !!x)); });
    return () => { live = false; };
  }, [client, talks]);
  return all;
}

const when = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');

/** Your searches: the one the team works on, and the reports. */
export default function Searches({ talks, summaries, openTalk, openResults }: {
  talks?: Talk[]; summaries?: Summary[]; openTalk: (executionId: string) => void; openResults: (searchId: string) => void;
}) {
  const done = (summaries ?? []).filter((s) => text(s.search?.status) === 'scored');
  const scoredIds = new Set(done.map((s) => s.talk.executionId));
  const working = (talks ?? []).filter((t) => !scoredIds.has(t.executionId) && isOpen(t.state));
  const compared = done.reduce((n, s) => n + s.products.filter((p) => p.score != null).length, 0);
  const read = (summaries ?? []).reduce((n, s) => n + s.reports.reduce((m, r) => m + Number(r.candidate_count ?? 0), 0), 0);
  const ago = (t: Talk) => (summaries ?? []).find((s) => s.talk.executionId === t.executionId);

  return (
    <div className="scroll">
      <h2 style={{ marginTop: 6 }}>Your searches</h2>
      <div className="card dark" style={{ marginTop: 14 }}>
        <div className="item">
          <div className="team">{[0, 7, 8].map((i) => <Face key={i} agent={AGENTS[i]!} />)}</div>
          <div className="grow"><div className="name small">Your team compared {compared} products</div><div className="tiny muted">{working.length ? `${working.length} search in progress` : 'Nothing in progress'}</div></div>
        </div>
        <div className="stats">
          <div><b>{talks?.length ?? '–'}</b><span className="tiny muted">searches</span></div>
          <div><b>{done.length}</b><span className="tiny muted">reports</span></div>
          <div><b>{read}</b><span className="tiny muted">products read</span></div>
        </div>
      </div>

      {!talks && <p className="empty">Reading your searches…</p>}
      {talks && !talks.length && <p className="empty">No search yet. Ask the assistant what you are shopping for.</p>}

      {!!working.length && <h3>In progress</h3>}
      <div className="list">
        {working.map((t) => (
          <button key={t.executionId} className="card item" style={{ width: '100%', textAlign: 'left' }} onClick={() => openTalk(t.executionId)}>
            <div className="grow">
              <div className="name clamp">{text(ago(t)?.search?.product) || t.asked || 'New search'}</div>
              <div className="small muted">{t.state.toLowerCase() === 'waitingforinput' || t.state.toLowerCase() === 'paused' ? 'The team waits for your answer' : 'The team is reading the stores'}</div>
            </div>
            <span className="pill p-acc">Open</span>
          </button>
        ))}
      </div>

      {!!done.length && <h3>Reports</h3>}
      <div className="list">
        {done.map((s) => (
          <button key={s.searchId} className="card item" style={{ width: '100%', textAlign: 'left' }} onClick={() => openResults(s.searchId)}>
            <Img src={text(s.top?.best_image_url)} w={64} h={64} />
            <div className="grow">
              <div className="name clamp" style={{ WebkitLineClamp: 1 }}>{text(s.search?.product) || s.talk.asked}</div>
              <div className="small muted clamp">{s.top ? `Pick: ${text(s.top.name)} · ${money(s.top.best_price, s.search?.currency)}` : 'No comparison this time'}</div>
              <div className="tiny">{s.products.filter((p) => p.score != null).length} compared · {when(s.talk.createdAt)}</div>
            </div>
            {s.top ? <Score value={s.top.score} /> : <span className="pill p-amber">Try again</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
