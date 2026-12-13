import { useState } from 'react';
import { Heart } from 'lucide-react';
import { money, storeName, text, type Row } from '../agentivity';
import { Img } from '../Img';
import type { Saved } from '../saved';
import { Score } from '../ui';

/** The products the shopper saved, by category; two of the same search compare side by side. */
export default function SavedScreen({ saved, openSaved, compare }: { saved: Saved; openSaved: (r: Row) => void; compare: (searchId: string, ids: number[]) => void }) {
  const [cat, setCat] = useState('');
  const rows = saved.rows ?? [];
  const cats = [...new Set(rows.map((r) => text(r.category)).filter(Boolean))];
  const shown = rows.filter((r) => !cat || text(r.category) === cat);
  const bySearch = Object.values(shown.reduce<Record<string, Row[]>>((m, r) => { (m[text(r.search_id)] ??= []).push(r); return m; }, {})).sort((a, b) => b.length - a.length)[0];
  const searches = new Set(rows.map((r) => text(r.search_id))).size;

  return (
    <div className="scroll">
      <h2 style={{ marginTop: 6 }}>Saved</h2>
      <p className="small muted">{rows.length} product{rows.length === 1 ? '' : 's'} from {searches} search{searches === 1 ? '' : 'es'}</p>
      {cats.length > 1 && (
        <div className="chips">
          <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>All</button>
          {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
        </div>
      )}
      {saved.error && <p className="err">{saved.error}</p>}
      {saved.rows && !rows.length && <p className="empty">Tap the heart on a product to keep it here.</p>}
      <div className="grid2" style={{ marginTop: 14 }}>
        {shown.map((r) => (
          <div key={r.id} className="tilecard">
            <button style={{ width: '100%', textAlign: 'left' }} onClick={() => openSaved(r)}>
              <Img src={text(r.image_url)} w="100%" h={130} />
              <div className="name small clamp" style={{ marginTop: 8 }}>{text(r.name)}</div>
              <div className="small price">{money(r.best_price, r.currency)}</div>
            </button>
            <div className="item" style={{ marginTop: 4 }}><span className="tiny grow">{storeName(r.best_store)}</span><Score value={r.score} /></div>
            <button className="heart" aria-label="Remove from saved" onClick={() => void saved.toggle({ id: Number(r.product_id), createdAt: '', updatedAt: '' })}><Heart size={15} fill="currentColor" /></button>
          </div>
        ))}
      </div>
      {bySearch && bySearch.length >= 2 && (
        <button className="btn" style={{ marginTop: 14 }} onClick={() => compare(text(bySearch[0]!.search_id), bySearch.map((r) => Number(r.product_id)))}>
          Compare {Math.min(bySearch.length, 3)} {text(bySearch[0]!.category).toLowerCase() || 'products'}
        </button>
      )}
    </div>
  );
}
