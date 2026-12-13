import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { money, text } from '../agentivity';
import { Img } from '../Img';
import { AGENTS, Face } from '../team';
import type { Shopper } from '../SignIn';
import type { Summary } from './Searches';

const EXAMPLES = ['White running shoes, size 9', 'A light jacket for spring', 'Laptop for school under $800'];
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

/** The first screen: the assistant and one question. The last finished report is one tap away. */
export default function Assistant({ me, last, ask, openResults }: {
  me: Shopper; last?: Summary; ask: (said: string) => void; openResults: (searchId: string) => void;
}) {
  const [said, setSaid] = useState('');
  const go = (t: string) => { if (t.trim()) ask(t.trim()); };
  return (
    <div className="scroll" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="item" style={{ marginTop: 4 }}>
        <div className="grow"><div className="tiny">{hello()}</div><div className="name">{me.name.split(' ')[0] || 'Welcome'}</div></div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', minHeight: 420 }}>
        <div className="team" style={{ justifyContent: 'center', marginBottom: 16 }}>{[0, 2, 3, 7, 8].map((i) => <Face key={i} agent={AGENTS[i]!} size={34} />)}</div>
        <h2 style={{ fontSize: 30, margin: 0 }}>What are you<br />shopping for?</h2>
        <p className="muted small" style={{ margin: '10px 18px 0' }}>Say it in your own words. Nine agents compare the stores and tell you which one to buy.</p>
        <form className="ask" style={{ marginTop: 22, textAlign: 'left' }} onSubmit={(e) => { e.preventDefault(); go(said); }}>
          <textarea rows={1} value={said} placeholder="Headphones under $250…" onChange={(e) => setSaid(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(said); } }} />
          <button className="send" disabled={!said.trim()} aria-label="Ask the team"><ArrowRight size={18} /></button>
        </form>
        <div className="chips" style={{ justifyContent: 'center' }}>{EXAMPLES.map((x) => <button key={x} className="chip" onClick={() => go(x)}>{x}</button>)}</div>
      </div>
      {last?.top && (
        <button className="card item" style={{ padding: 10, marginBottom: 6, textAlign: 'left' }} onClick={() => openResults(last.searchId)}>
          <Img src={text(last.top.best_image_url)} w={48} h={48} />
          <div className="grow"><div className="name small clamp" style={{ WebkitLineClamp: 1 }}>{text(last.search?.product) || 'Your search'} · report ready</div>
            <div className="tiny clamp" style={{ WebkitLineClamp: 1 }}>The team picked {text(last.top.name)} · {money(last.top.best_price, last.search?.currency)}</div></div>
          <div className="ib" style={{ width: 34, height: 34 }}><ArrowRight size={16} /></div>
        </button>
      )}
    </div>
  );
}
