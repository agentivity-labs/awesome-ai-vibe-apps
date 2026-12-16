// The plan explained in plain words, in a window over the screen.
import { report, type PlanContext } from './explain';

export function Modal({ onClose, children, wide }: { onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className={'pn modal' + (wide ? ' wide' : '')} onClick={e => e.stopPropagation()}>
        <span className="x" onClick={onClose} title="Close">✕</span>
        {children}
      </div>
    </div>
  );
}

export function ReportBody({ ctx }: { ctx: PlanContext }) {
  const r = report(ctx);
  return (
    <div className="report">
      <div className="lbl">The plan in plain words · {ctx.symbol.replace(/USDT$/, '')} · {ctx.timeframe} · candles up to {new Date(ctx.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
      <h2>{r.title}</h2>
      <p className="sum">{r.summary}</p>
      {r.sections.map(s => <section key={s.title}><h4>{s.title}</h4><ul>{s.points.map(p => <li key={p}>{p}</li>)}</ul></section>)}
      <section><h4>Words used</h4><dl>{r.words.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      <p className="lbl">Every number comes from the analysis script on Binance candles. Analysis only, not financial advice. Paper trades only.</p>
    </div>
  );
}

export function PlanReport({ ctx, onClose, onAsk }: { ctx: PlanContext; onClose: () => void; onAsk?: () => void }) {
  return (
    <Modal onClose={onClose}>
      <ReportBody ctx={ctx} />
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        {onAsk && <div className="btn" style={{ cursor: 'pointer', flex: 1 }} onClick={onAsk}>Ask the desk a question about it</div>}
        <div className="btn2" style={{ cursor: 'pointer', flex: 1 }} onClick={onClose}>Close</div>
      </div>
    </Modal>
  );
}
