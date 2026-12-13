import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { list, money, num, storeName, text, type Row } from '../agentivity';
import { Img } from '../Img';
import { Back, Badge, Score } from '../ui';
import { leftOut, scoredOf, useSearch } from '../useSearch';

type Sort = 'score' | 'price' | 'reviews';

/** The products of a search, ranked: the team's pick first, then the others, and those left out with why. */
export default function Results({ searchId, back, openProduct, openCompare, openTalk }: {
  searchId: string; back: () => void; openProduct: (p: Row) => void; openCompare: () => void; openTalk?: () => void;
}) {
  const { search, products, reports, loaded, error } = useSearch(searchId);
  const [sort, setSort] = useState<Sort>('score');
  const scored = scoredOf(products);
  const pick = scored[0];
  const rest = scored.slice(1).sort((a, b) =>
    sort === 'price' ? Number(a.best_price ?? 1e9) - Number(b.best_price ?? 1e9) : sort === 'reviews' ? Number(b.rating ?? 0) - Number(a.rating ?? 0) : 0);
  const out = leftOut(products);
  const cur = search?.currency;
  const failed = (reports ?? []).filter((r) => !['ok', 'partial'].includes(text(r.status)));
  const read = (reports ?? []).reduce((n, r) => n + Number(r.candidate_count ?? 0), 0);
  const over = (p: Row) => list(p.flags).some((f) => /over budget/i.test(f));
  const flags = (p: Row) => list(p.flags).map((f) => <span key={f} className={`pill ${/over budget/i.test(f) ? 'p-amber' : 'p-grey'} cap`}>{f}</span>);
  const noneFits = scored.length > 0 && scored.every(over);

  return (
    <div className="scroll">
      <div className="topbar">
        <Back onClick={back} />
        <div className="grow clamp" style={{ WebkitLineClamp: 1 }}>{text(search?.product) || 'Results'}</div>
        {openTalk ? <button className="ib" onClick={openTalk} aria-label="The conversation"><MessageCircle size={18} /></button> : <div style={{ width: 40 }} />}
      </div>
      {!loaded && !error && <p className="empty">Reading the team's results…</p>}
      {error && <p className="err">{error}</p>}
      {loaded && !pick && (
        <div className="card center" style={{ padding: 24 }}>
          <div className="name">No comparison this time</div>
          <p className="small muted" style={{ marginTop: 6 }}>The team could not compare products for this search.</p>
          {(reports ?? []).map((r) => <p key={r.id} className="small" style={{ marginTop: 8 }}><b>{storeName(r.store)}</b> · {text(r.reason) || text(r.status)}</p>)}
        </div>
      )}
      {noneFits && <p className="small" style={{ marginBottom: 10 }}>Nothing fits your budget of {money(search?.budget_max, cur)}. These are the closest products, above it.</p>}
      {pick && (
        <button className="card" style={{ padding: 0, overflow: 'hidden', width: '100%', textAlign: 'left' }} onClick={() => openProduct(pick)}>
          <Img src={text(pick.best_image_url)} w="100%" h={240} />
          <div style={{ padding: 14 }}>
            <div className="item">
              <div className="grow">
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}><span className="pill p-ink">The team's pick</span>{flags(pick)}</div>
                <div className="name clamp" style={{ fontSize: 17, marginTop: 6 }}>{text(pick.name)}</div>
                <div className="small"><span className="price">{money(pick.best_price, cur)}</span>{num(pick.best_was_price) ? <span className="was">{money(pick.best_was_price, cur)}</span> : null} · {storeName(pick.best_store)}</div>
              </div>
              <Score value={pick.score} big />
            </div>
            <div className="small muted" style={{ marginTop: 6 }}>{text(pick.must_have_notes) || (text(pick.must_have_met) === 'yes' ? 'Meets your must-haves.' : '')}</div>
          </div>
        </button>
      )}
      {scored.length > 1 && (
        <div className="chips">
          {(['score', 'price', 'reviews'] as Sort[]).map((k) => <button key={k} className={`chip ${sort === k ? 'on' : ''}`} onClick={() => setSort(k)}>{k === 'score' ? 'By score' : k === 'price' ? 'Price' : 'Reviews'}</button>)}
          <button className="chip a" onClick={openCompare}>Compare {Math.min(scored.length, 3)}</button>
        </div>
      )}
      {loaded && pick && <h3>{scored.length} compared out of {read || products?.length} read</h3>}
      {failed.length > 0 && pick && <p className="small muted" style={{ marginBottom: 10 }}>{failed.map((r) => `${storeName(r.store)} did not answer: ${text(r.reason) || text(r.status)}.`).join(' ')} The comparison is from the other store only.</p>}
      <div className="list">
        {rest.map((x) => (
          <button key={x.id} className="card item" style={{ padding: 10, width: '100%', textAlign: 'left' }} onClick={() => openProduct(x)}>
            <Img src={text(x.best_image_url)} w={76} h={76} />
            <div className="grow">
              <div className="name small clamp">{text(x.name)}</div>
              <div className="small"><span className="price">{money(x.best_price, cur)}</span>{num(x.best_was_price) ? <span className="was">{money(x.best_was_price, cur)}</span> : null} · {storeName(x.best_store)}</div>
              <div className="tiny">{num(x.rating) ? `★ ${x.rating}${num(x.review_count) ? ` (${x.review_count})` : ''} · ` : ''}{text(x.must_have_met) === 'yes' ? 'meets your must-haves' : text(x.must_have_met) === 'no' ? 'misses a must-have' : 'must-haves not confirmed'}</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>{list(x.badges).map((b) => <Badge key={b} label={b} />)}{flags(x)}</div>
            </div>
            <Score value={x.score} />
          </button>
        ))}
        {out.length > 0 && <div className="card small muted">Left out: {out.map((p) => `${text(p.name)} (${text(p.excluded_reason)})`).join('; ')}.</div>}
      </div>
    </div>
  );
}
