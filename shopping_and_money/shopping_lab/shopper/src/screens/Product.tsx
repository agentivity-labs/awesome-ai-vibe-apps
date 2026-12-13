import { Heart } from 'lucide-react';
import { safeHttpUrl } from '@agentivity-labs/sdk-react';
import { list, money, num, obj, storeName, text, type Row } from '../agentivity';
import { Img } from '../Img';
import type { Saved } from '../saved';
import { Back, Badge, Score } from '../ui';

const AXES: [string, string][] = [['match', 'Fits your needs'], ['value', 'Price'], ['reputation', 'Ratings'], ['confidence', 'Review count'], ['savings', 'Discount']];
interface Offer { price?: number; was_price?: number; url?: string; in_stock?: boolean }
interface Signals { recurring_praise?: string[]; recurring_complaints?: string[]; warnings?: string[]; trust?: string }

/** One product: why this score, where to buy it, what reviews repeat, its specs. */
export default function Product({ product: p, search, saved, back, openCompare }: {
  product: Row; search?: Row; saved: Saved; back: () => void; openCompare: () => void;
}) {
  const cur = search?.currency;
  const axes = obj<Record<string, number>>(p.axes) ?? {};
  const weights = obj<Record<string, number>>(search?.weights_pct) ?? {};
  const offers = Object.entries(obj<Record<string, Offer>>(p.offers) ?? {}).sort((a, b) => Number(a[1].price ?? 1e9) - Number(b[1].price ?? 1e9));
  const signals = obj<Signals>(p.review_signals) ?? {};
  const specs = Object.entries(obj<Record<string, unknown>>(p.specs_normalized) ?? obj<Record<string, unknown>>(p.key_specs) ?? {}).slice(0, 10);
  const was = num(p.best_was_price), price = num(p.best_price);
  const off = was && price && was > price ? Math.round((100 * (was - price)) / was) : 0;
  const buy = safeHttpUrl(text(p.best_url));
  const isSaved = !!saved.savedRow(p.id);

  return (
    <>
      <div className="scroll" style={{ paddingBottom: 120 }}>
        <div className="topbar">
          <Back onClick={back} />
          <div className="grow" />
          <button className={`ib ${isSaved ? 'on' : ''}`} onClick={() => void saved.toggle(p, search)} aria-label={isSaved ? 'Remove from saved' : 'Save'}>
            <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <Img src={text(p.best_image_url)} w="100%" h={300} />
        <div className="item" style={{ marginTop: 14 }}>
          <div className="grow">
            <div className="tiny">{[text(p.brand), text(search?.category)].filter(Boolean).join(' · ')}</div>
            <div className="name" style={{ fontSize: 19, letterSpacing: '-.02em' }}>{text(p.name)}</div>
            <div style={{ marginTop: 2 }}><span className="price" style={{ fontSize: 22 }}>{money(price, cur)}</span>{was && off ? <><span className="was">{money(was, cur)}</span> <span className="pill p-green">−{off}%</span></> : null}</div>
          </div>
          <Score value={p.score} big />
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>{list(p.badges).map((b) => <Badge key={b} label={b} />)}{list(p.flags).map((b) => <span key={b} className="pill p-grey">{b}</span>)}</div>
        {p.score != null && (
          <div className="card" style={{ marginTop: 14 }}>
            <div className="name small">Why {Math.round(Number(p.score))}</div>
            {AXES.filter(([k]) => axes[k] != null).map(([k, label]) => (
              <div key={k} className="axis"><span>{label}{weights[k] != null ? ` · ${weights[k]}%` : ''}</span><div className="bar"><i style={{ width: `${Math.max(0, Math.min(100, axes[k]!))}%` }} /></div><b>{Math.round(axes[k]!)}</b></div>
            ))}
            {text(p.must_have_notes) && <p className="small muted" style={{ marginTop: 10 }}>{text(p.must_have_notes)}</p>}
          </div>
        )}
        {offers.length > 0 && <>
          <h3>Where to buy</h3>
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
            {offers.map(([store, o]) => {
              const url = safeHttpUrl(o.url ?? '');
              return (
                <a key={store} className="offer" href={url} target="_blank" rel="noreferrer">
                  <div className="store">{storeName(store)[0]}</div>
                  <div className="grow"><div className="name small">{storeName(store)}</div><div className="tiny">{o.in_stock === false ? 'Out of stock' : o.in_stock ? 'In stock' : 'Stock not shown'}</div></div>
                  <span className="price">{money(o.price, cur)}</span>
                </a>
              );
            })}
          </div>
        </>}
        {(signals.recurring_praise?.length || signals.recurring_complaints?.length || signals.warnings?.length) ? <>
          <h3>What reviews say</h3>
          <div className="card small list">
            {signals.recurring_praise?.map((t) => <div key={t} className="item"><span className="pill p-green">+</span><span className="grow">{t}</span></div>)}
            {signals.recurring_complaints?.map((t) => <div key={t} className="item"><span className="pill p-red">−</span><span className="grow">{t}</span></div>)}
            {signals.warnings?.map((t) => <div key={t} className="item"><span className="pill p-amber">!</span><span className="grow muted">{t}</span></div>)}
            {num(p.rating) ? <div className="tiny">★ {text(p.rating)}{num(p.review_count) ? ` from ${text(p.review_count)} reviews` : ''}</div> : null}
          </div>
        </> : null}
        {specs.length > 0 && <>
          <h3>Specs</h3>
          <div className="card kv">{specs.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><span>{k.replace(/_/g, ' ')}</span><b>{typeof v === 'object' ? JSON.stringify(v) : text(v)}</b></div>)}</div>
        </>}
        <p className="tiny" style={{ marginTop: 16 }}>Prices and stock as the team read them on the store's page. Check them on the store before you buy.</p>
      </div>
      <div className="cta">
        <button className="btn ghost" onClick={openCompare}>Compare</button>
        {buy ? <a className="btn" href={buy} target="_blank" rel="noreferrer">Buy at {storeName(p.best_store)}</a> : <button className="btn" disabled>No store link</button>}
      </div>
    </>
  );
}
