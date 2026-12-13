import { money, num, obj, text, type Row } from '../agentivity';
import { Img } from '../Img';
import { AGENTS, Face } from '../team';
import { Back } from '../ui';
import { scoredOf, useSearch } from '../useSearch';

// The team writes a kind of value where there is no unit ("n/a", "yes/no", "rating"…): only real units are shown.
const realUnit = (u: string) => !!u && !/^(n\/a|na|none|yes\/no|boolean|bool|rating|text|version|-)$/i.test(u.trim());

/** Side by side: the team's comparison table (each spec in one unit, the better value marked), for up to three products. */
export default function Compare({ searchId, ids, back, openProduct }: { searchId: string; ids?: number[]; back: () => void; openProduct: (p: Row) => void }) {
  const { search, products, comparison, loaded } = useSearch(searchId);
  const scored = scoredOf(products);
  const cols = (ids?.length ? scored.filter((p) => ids.includes(p.id)) : scored).slice(0, 3);
  const cur = search?.currency;
  const best = (vals: (number | undefined)[], low: boolean) => { const k = vals.filter((v): v is number => v != null); return k.length > 1 ? (low ? Math.min(...k) : Math.max(...k)) : undefined; };
  const sc = cols.map((p) => num(p.score)), pr = cols.map((p) => num(p.best_price)), ra = cols.map((p) => num(p.rating));
  const bs = best(sc, false), bp = best(pr, true), br = best(ra, false);

  return (
    <div className="scroll">
      <div className="topbar"><Back onClick={back} /><div className="grow">Compare {cols.length || ''}</div><div style={{ width: 40 }} /></div>
      {!loaded && <p className="empty">Reading the comparison…</p>}
      {loaded && cols.length < 2 && <p className="empty">The team compared fewer than two products for this search.</p>}
      {cols.length >= 2 && <>
        <div style={{ display: 'grid', gridTemplateColumns: `84px repeat(${cols.length},minmax(0,1fr))`, gap: 6, marginBottom: 8 }}>
          <div />
          {cols.map((p) => (
            <button key={p.id} className="card" style={{ padding: 6, textAlign: 'center' }} onClick={() => openProduct(p)}>
              <Img src={text(p.best_image_url)} w="100%" h={70} />
              <div className="tiny clamp" style={{ color: 'var(--ink)', fontWeight: 600, marginTop: 5 }}>{text(p.name)}</div>
            </button>
          ))}
        </div>
        <div className="cmpwrap">
          <table className="cmp">
            <tbody>
              <tr><th>Score</th>{cols.map((p, i) => <td key={p.id} className={sc[i] === bs ? 'best' : ''}>{sc[i] != null ? Math.round(sc[i]!) : '–'}</td>)}</tr>
              <tr><th>Best price</th>{cols.map((p, i) => <td key={p.id} className={pr[i] === bp ? 'best' : ''}>{money(p.best_price, cur) || '–'}</td>)}</tr>
              {(comparison ?? []).map((r) => {
                const values = obj<Record<string, unknown>>(r.values) ?? {};
                return (
                  <tr key={r.id}>
                    <th>{text(r.attribute)}{realUnit(text(r.unit)) ? ` (${text(r.unit)})` : ''}</th>
                    {cols.map((p) => { const v = values[String(p.id)]; return <td key={p.id} className={text(r.best_product_id) === String(p.id) ? 'best' : ''}>{v == null || v === '' ? '–' : typeof v === 'object' ? JSON.stringify(v) : text(v)}</td>; })}
                  </tr>
                );
              })}
              <tr><th>Rating</th>{cols.map((p, i) => <td key={p.id} className={ra[i] === br ? 'best' : ''}>{ra[i] ?? '–'}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <div className="card small" style={{ marginTop: 12 }}>
          <div className="item" style={{ alignItems: 'flex-start' }}>
            <Face agent={AGENTS[8]!} />
            <div className="grow"><div className="tiny" style={{ fontWeight: 600, color: 'var(--ink2)' }}>Report Writer</div>
              The full report, with the team's advice, is in the conversation of this search. Green marks the better value on each line.</div>
          </div>
        </div>
      </>}
    </div>
  );
}
