import '@agentivity-labs/sdk-react/styles.css';
import { useEffect, useMemo, useState } from 'react';
import { AgentivityProvider } from '@agentivity-labs/sdk-react';
import { DeskChat, BASE_URL, CONNECTED, newVisitor } from './DeskChat';
import type { Analysis, Scenario } from './analyze.js';
import { Chart, Mini } from './Chart';
import { WATCHLIST, NAMES, base, fmt, analyzeSymbol, analyzeAt, klines, toCandles, tickers, type Ticker, type Candle, type Kline } from './market';
import { useStore, useStoreState, IN_WORKSPACE, saveAnalysis, saveMany, removeAnalysis, clearReplayed, addAlert, updateAlert, removeAlert, recordOutcome, addVersion, useHistory, outcome, candlesAfter, type Saved, type Alert, type Outcome } from './store';
import { contextOf } from './explain';
import { Modal, PlanReport, ReportBody } from './Report';
import { Learn } from './Learn';
import { Team } from './team';
import { Disclaimer, mustWarn } from './Disclaimer';

type View = 'copilot' | 'analyses' | 'alerts' | 'desks' | 'learn';
const LABEL: Record<View, string> = { copilot: 'Copilot', analyses: 'Analyses', alerts: 'Alerts', desks: 'Desks', learn: 'Start here' };
const TREND: Record<string, string> = { up: 'Uptrend', down: 'Downtrend', correction: 'Correction', recovery: 'Recovery', range: 'Range' };
const day = (t: number) => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const pct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

export default function App() {
  const [view, setView] = useState<View>(() => (new URLSearchParams(location.search).get('v') as View) || 'copilot');
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [tf, setTf] = useState('1d');
  const [ask, setAsk] = useState('');
  const [warn, setWarn] = useState(mustWarn);
  const go = (v: View) => { setView(v); history.replaceState(null, '', `?v=${v}`); };
  // Opens a chart on the Copilot screen, and can send the desk a question about it.
  const openChart = (s: string, t: string, question = '') => { setSymbol(s); setTf(t); setAsk(question); go('copilot'); };
  return (
    <AgentivityProvider baseUrl={BASE_URL || 'https://demo.invalid'} getDemoVisitor={CONNECTED ? newVisitor : undefined} waitNotice={false}>
    <div className="frame"><div className="app">
      <div className="top">
        <div className="brand"><i>◆</i>Market Copilot</div>
        <div className="nav">{(['copilot', 'analyses', 'alerts', 'desks', 'learn'] as View[]).map(v =>
          <a key={v} className={view === v ? 'on' : ''} onClick={() => go(v)}>{LABEL[v]}</a>)}</div>
        <div className="tr"><span className="note"><a className="or" style={{ cursor: 'pointer', fontWeight: 700 }} onClick={() => setWarn(true)}>Concept only, not for trading</a> · live Binance prices · not financial advice · paper trades only</span></div>
      </div>
      {view === 'copilot' && <Copilot symbol={symbol} setSymbol={setSymbol} tf={tf} setTf={setTf} ask={ask} asked={() => setAsk('')} learn={() => go('learn')} />}
      {view === 'analyses' && <Analyses openChart={openChart} />}
      {view === 'alerts' && <Alerts />}
      {view === 'desks' && <Desks />}
      {view === 'learn' && <Learn open={() => openChart('BTCUSDT', '1d')} />}
      {warn && <Disclaimer onClose={() => setWarn(false)} />}
    </div></div>
    </AgentivityProvider>
  );
}

/* ---------------- Copilot ---------------- */
type CopilotProps = { symbol: string; setSymbol: (s: string) => void; tf: string; setTf: (t: string) => void; ask: string; asked: () => void; learn: () => void };
function Copilot({ symbol, setSymbol, tf, setTf, ask, asked, learn }: CopilotProps) {
  const [explain, setExplain] = useState(false);
  const [question, setQuestion] = useState('');
  const [a, setA] = useState<Analysis | null>(null);
  const [err, setErr] = useState('');
  const [other, setOther] = useState(false);
  const [tick, setTick] = useState<Record<string, Ticker>>({});
  const [leads, setLeads] = useState<Record<string, Analysis>>({});
  const [saved, setSaved] = useState('');

  useEffect(() => { let on = true; setErr(''); setOther(false); setSaved('');
    analyzeSymbol(symbol, tf).then(x => on && setA(x)).catch(e => on && setErr(String(e.message || e)));
    return () => { on = false; }; }, [symbol, tf]);
  useEffect(() => { const f = () => tickers(WATCHLIST).then(setTick).catch(() => {}); f(); const i = setInterval(f, 30000); return () => clearInterval(i); }, []);
  useEffect(() => { WATCHLIST.forEach(s => analyzeSymbol(s, '1d').then(x => setLeads(p => ({ ...p, [s]: x }))).catch(() => {})); }, []);

  if (err) return <div className="view on"><div className="pn" style={{ padding: 24 }}>Could not read Binance: {err}</div></div>;
  if (!a || a.symbol !== symbol) return <div className="view on"><div className="pn" style={{ padding: 24, color: '#8c8c8c' }}>Reading {base(symbol)} candles from Binance (1w, 1d, 4h)…</div></div>;

  const lead = a.lead ?? (best(a) as 'short' | 'long' | null);
  const side = lead ? (other ? (lead === 'short' ? 'long' : 'short') : lead) : null;
  const sc: Scenario | null = side ? a.scenarios[side] : null;
  const t = tick[symbol];
  const save = async () => { if (!side || !sc || !sc.available) return;
    setSaved('Saving…');
    const s = await saveAnalysis(a, side); if (!s) { setSaved('Could not save. See the message at the top of Analyses.'); return; }
    const sell = side === 'short', b = base(symbol), source = 'From a saved plan';
    await addAlert({ symbol, dir: sell ? 'above' : 'below', level: sell ? sc.entry.lo : sc.entry.hi, label: `${b} reaches the ${sell ? 'sell' : 'buy'} zone`, source, analysisId: s.id });
    await addAlert({ symbol, dir: sell ? 'below' : 'above', level: sc.target, label: `${b} reaches the target`, source, analysisId: s.id });
    await addAlert({ symbol, dir: sell ? 'above' : 'below', level: sc.stop, label: `${b} hits the stop`, source, analysisId: s.id });
    setSaved(`Saved to Analyses${IN_WORKSPACE ? ' in your workspace' : ' in this browser'}, with three alerts.`);
  };
  const ctx = side ? contextOf(a, side) : null;
  const sendToDesk = (q: string) => { setExplain(false); setQuestion(q); };

  return (
    <div className="view on">
      <div className="left">
        <div className="pn">
          <b style={{ fontSize: 15 }}>The copilot's plan</b>
          <span className="lbl">Computed from the candles. You don't pick the side: the plan follows the trend.</span>
          {sc && sc.available ? <>
            <div className="dir"><div className="arrow">{side === 'short' ? '↘' : '↗'}</div>
              <div><b>{side === 'short' ? 'Bearish · short scenario' : 'Bullish · long scenario'}</b>
                <div className="lbl">{sc.withTrend ? `With the ${tf} trend (${TREND[a.trend[tf as '1d'].dir].toLowerCase()})` : `Against the ${tf} trend: riskier`}</div></div></div>
            <div className="fld"><div className="k"><span>{side === 'short' ? 'Sell zone' : 'Buy zone'}</span><span>{sc.distanceAtr} ATR away</span></div><div className="v or">{fmt(sc.entry.lo)} – {fmt(sc.entry.hi)}</div></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="fld"><div className="k"><span>Stop</span></div><div className="v">{fmt(sc.stop)}</div></div>
              <div className="fld"><div className="k"><span>Target</span></div><div className="v">{fmt(sc.target)}</div></div>
            </div>
            <div className="fld"><div className="k"><span>Timeframes that agree</span><span>Reward / risk {sc.rr}</span></div>
              <div className="v">{sc.timeframesAgree} of 3</div><div className="meter"><i style={{ width: `${sc.timeframesAgree / 3 * 100}%` }} /></div></div>
            <div className="lbl" style={{ lineHeight: 1.5 }}>Enter on {sc.trigger}. Wrong on {sc.invalidation}.</div>
            <div className="btn2" style={{ cursor: 'pointer', border: '1px solid #d9773f', color: '#d9773f' }} onClick={() => setExplain(true)}>Explain this plan in plain words</div>
            <div className="btn" style={{ cursor: 'pointer' }} onClick={() => void save()}>Save to Analyses</div>
            {saved && <div className="lbl or">{saved}</div>}
          </> : <div className="fld">{sc && !sc.available ? `No ${side} plan: ${sc.why}.` : 'No clear trend: no plan.'}</div>}
          {lead && <div className="btn2" style={{ cursor: 'pointer' }} onClick={() => setOther(!other)}>{other ? 'Back to the copilot\'s plan' : `Show the ${lead === 'short' ? 'bullish' : 'bearish'} scenario`}</div>}
          <span className="lbl" style={{ cursor: 'pointer' }} onClick={learn}>New to charts? <span className="or">Start here</span></span>
        </div>
        {explain && ctx && <PlanReport ctx={ctx} onClose={() => setExplain(false)} onAsk={CONNECTED ? () => sendToDesk(`Explain the ${side} plan on this chart to a beginner, step by step.`) : undefined} />}
        <div className="pn" style={{ flex: 1, overflow: 'auto' }}>
          <b>Details</b>
          {[['RSI 14', a.rsi], ['ATR 14', fmt(a.atr)], ...(['1w', '1d', '4h'] as const).map(k => [`Trend ${k}`, TREND[a.trend[k].dir]]), ['EMA 50', fmt(a.trend[tf as '1d'].ema50)], ['EMA 200', fmt(a.trend[tf as '1d'].ema200)]]
            .map(([k, v]) => <div className="kv" key={k}><span>{k}</span>{v}</div>)}
        </div>
      </div>

      <div className="mid">
        <div className="pn head">
          <div className="coin"><i>{base(symbol)[0]}</i><div><b>{NAMES[base(symbol)]}</b><div className="lbl">{base(symbol)} / USDT</div></div></div>
          <div><div className="lbl">Price</div><div className="big">{fmt(t?.last ?? a.last)}</div></div>
          <div><div className="lbl">24h</div><div className={'big ' + ((t?.changePct ?? 0) >= 0 ? 'wh' : 'or')}>{t ? pct(t.changePct) : '…'}</div></div>
          <div><div className="lbl">Trend {tf}</div><div className="big">{TREND[a.trend[tf as '1d'].dir]}</div></div>
          <div><div className="lbl">Copilot view</div><div className="big or">{a.lead === 'short' ? 'Bearish' : a.lead === 'long' ? 'Bullish' : 'Wait'}</div></div>
        </div>
        <div className="pn chartp">
          <div className="ctl">{['4h', '1d', '1w'].map(x => <span key={x} className={tf === x ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={() => setTf(x)}>{x.toUpperCase()}</span>)}
            <span className="sep" /><span className="lbl">Last candle {new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>
          <div style={{ flex: 1, minHeight: 0, display: 'flex', marginTop: 8 }}><Chart a={a} side={side} /></div>
          <div className="legend"><b>Orange box</b>: the zone to act in · <span style={{ color: '#9fd3ae' }}>green</span> / <span style={{ color: '#ef9a8c' }}>red</span> boxes: what the plan can gain / lose · dashed arrow: the path it expects · grey box: the level on the other side · thin line: EMA 50</div>
        </div>
        <div className="tiles">{WATCHLIST.filter(s => s !== symbol).slice(0, 4).map(s => { const x = leads[s], tk = tick[s]; return (
          <div key={s} className="pn tile" style={{ cursor: 'pointer' }} onClick={() => setSymbol(s)}>
            <div className="t"><b>{base(s)}</b><span className="tag">{x ? (x.lead === 'short' ? 'Bearish' : x.lead === 'long' ? 'Bullish' : 'Wait') : '…'}</span></div>
            <div className="pr">{tk ? fmt(tk.last) : '…'} <span className={'lbl ' + ((tk?.changePct ?? 0) >= 0 ? 'wh' : 'or')}>{tk ? pct(tk.changePct) : ''}</span></div>
            {x && <Mini candles={x.candles} h={40} />}
          </div>); })}</div>
      </div>

      {CONNECTED ? <DeskChat symbol={symbol} tf={tf} ask={question || ask} asked={() => { setQuestion(''); asked(); }} /> : (
        <div className="pn right">
          <h3>Ask the desk</h3>
          <div className="lbl" style={{ marginTop: 6 }}>The desk is not connected to a workspace (see .env.example). Here is what the numbers say.</div>
          <div className="msgs" style={{ marginTop: 12, overflow: 'auto' }}>
            <div className="a"><div className="who">Technical desk · computed</div>
              {a.facts.map(f => <div key={f.id} className="res" style={{ display: 'block' }}>{f.text}</div>)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
const best = (a: Analysis) => { const s = a.scenarios.short, l = a.scenarios.long;
  if (s.available && (!l.available || s.rr >= l.rr)) return 'short'; return l.available ? 'long' : null; };

/* ---------------- Analyses ---------------- */
type Row = Saved & { out: Outcome; mini: [number, number, number, number, number][] };
function Analyses({ openChart }: { openChart: (s: string, tf: string, question?: string) => void }) {
  const list = useStore<Saved>('analyses');
  const { ready, error } = useStoreState();
  const [open, setOpen] = useState<string | null>(null);
  const [series, setSeries] = useState<Record<string, Candle[]>>({});
  const [filter, setFilter] = useState<'all' | 'live' | 'target' | 'stop'>('all');
  const [busy, setBusy] = useState('');

  const keys = useMemo(() => [...new Set(list.map(s => `${s.symbol}|${s.timeframe}`))], [list]);
  useEffect(() => { keys.filter(k => !series[k]).forEach(k => { const [s, tf] = k.split('|');
    klines(s, tf, 1000).then(r => setSeries(p => ({ ...p, [k]: toCandles(r) }))).catch(() => {}); }); }, [keys.join()]);

  const rows: Row[] = list.map(s => { const all = series[`${s.symbol}|${s.timeframe}`] || [];
    const out = all.length ? outcome(s, candlesAfter(s, all)) : { status: 'waiting' as const, r: null };
    const end = out.at ?? (all.at(-1)?.t ?? s.savedAt);
    const mini = all.filter(x => x.t > s.savedAt - 25 * 86400 && x.t <= end + 3 * 86400).map(x => [x.t, x.o, x.h, x.l, x.c] as [number, number, number, number, number]);
    return { ...s, out, mini }; }).sort((x, y) => y.savedAt - x.savedAt);
  const closed = rows.filter(r => r.out.status === 'target' || r.out.status === 'stop');
  const totalR = closed.reduce((s, r) => s + (r.out.r ?? 0), 0);
  const withT = closed.filter(r => r.withTrend), againstT = closed.filter(r => !r.withTrend);
  const curve = closed.slice().sort((x, y) => (x.out.at ?? 0) - (y.out.at ?? 0)).reduce<number[]>((acc, r) => [...acc, (acc.at(-1) ?? 0) + (r.out.r ?? 0)], [0]);
  // The status in the table follows what the candles did.
  useEffect(() => { rows.forEach(r => { if (series[`${r.symbol}|${r.timeframe}`]) recordOutcome(r, r.out); }); }, [series, list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = rows.filter(r => filter === 'all' || (filter === 'live' ? r.out.status === 'waiting' || r.out.status === 'triggered' : r.out.status === filter));

  const replay = async () => {
    setBusy('Replaying the copilot on past dates…');
    const out: Saved[] = [];
    for (const s of ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT']) {
      const [w, d] = await Promise.all([klines(s, '1w', 1000), klines(s, '1d', 1000)]);
      for (let ago = 240; ago >= 40; ago -= 25) {
        const end = d[d.length - 1 - ago][0];
        const h4: Kline[] = await fetch(`https://api.binance.com/api/v3/klines?symbol=${s}&interval=4h&limit=300&endTime=${end}`).then(r => r.json());
        const a = analyzeAt({ w, d, h4 }, end, s, '1d');
        const side = a.lead; if (!side) continue;
        const sc = a.scenarios[side]; if (!sc.available) continue;
        out.push({ id: crypto.randomUUID(), symbol: s, timeframe: '1d', side, withTrend: sc.withTrend, entryLo: sc.entry.lo, entryHi: sc.entry.hi, stop: sc.stop, target: sc.target, rr: sc.rr,
          lastAtSave: a.last, savedAt: Math.floor(end / 1000), replayed: true, version: 1, context: contextOf(a, side) ?? undefined });
      }
    }
    clearReplayed(); saveMany(out); setBusy('');
  };

  return (
    <div className="view on"><div className="col">
      <div className="stats">
        <div className="pn st"><div className="lbl">Analyses</div><div className="v">{rows.length}</div><div className="s">{rows.filter(r => !r.replayed).length} saved by you</div></div>
        <div className="pn st"><div className="lbl">Reached target</div><div className="v">{closed.filter(r => r.out.status === 'target').length}</div><div className="s">of {closed.length} closed</div></div>
        <div className="pn st"><div className="lbl">Stopped</div><div className="v or">{closed.filter(r => r.out.status === 'stop').length}</div><div className="s">each counts −1 R</div></div>
        <div className="pn st"><div className="lbl">Result</div><div className={'v ' + (totalR >= 0 ? 'wh' : 'or')}>{totalR >= 0 ? '+' : ''}{totalR.toFixed(1)} R</div><div className="s">R = what the stop risked</div></div>
        <div className="pn st"><div className="lbl">Cumulative R, plan after plan</div><RCurve pts={curve} />
          <div className="s">With the trend: {withT.filter(r => r.out.status === 'target').length} of {withT.length} hit the target · against: {againstT.filter(r => r.out.status === 'target').length} of {againstT.length}</div></div>
      </div>
      <div className="lbl">{error ? <span className="or">{error}</span> : !ready ? 'Reading your analyses from the workspace…'
        : IN_WORKSPACE ? 'Your saved plans are kept in the team\'s tables in your workspace. Replays stay in this browser. Click a card to open it.'
        : 'Your saved plans are kept in this browser (the workspace is not connected). Click a card to open it.'}</div>
      <div className="filters">
        {(['all', 'live', 'target', 'stop'] as const).map(f => <span key={f} className={filter === f ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={() => setFilter(f)}>{{ all: 'All', live: 'Live', target: 'Target', stop: 'Stopped' }[f]}</span>)}
        <span className="r" style={{ cursor: 'pointer' }} onClick={() => !busy && replay()}>{busy || 'Add past analyses (replay)'}</span>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        {!rows.length && <div className="pn" style={{ padding: 24, color: '#9a9a9a', lineHeight: 1.6 }}>No analysis yet. Save the copilot's plan from the Copilot screen, or add past analyses: the app replays the same script on past dates, with only the candles known then, and checks what happened next.</div>}
        <div className="cards">{shown.map(r => <Card key={r.id} r={r} onOpen={() => setOpen(r.id)} />)}</div>
      </div>
      {open && rows.find(r => r.id === open) && <Detail r={rows.find(r => r.id === open)!} close={() => setOpen(null)} openChart={openChart} />}
    </div></div>
  );
}
function Badge({ o }: { o: Outcome }) {
  return o.status === 'target' ? <span className="r2 win">Target +{o.r} R</span> : o.status === 'stop' ? <span className="r2 l">Stopped −1 R</span>
    : o.status === 'expired' ? <span className="r2" style={{ background: '#262626', color: '#9a9a9a' }}>Zone never reached</span>
    : o.status === 'triggered' ? <span className="r2 y">In play {o.r! >= 0 ? '+' : ''}{o.r} R</span> : <span className="r2 y">Waiting for the zone</span>;
}
function Card({ r, onOpen }: { r: Row; onOpen: () => void }) {
  const o = r.out, live = o.status === 'waiting' || o.status === 'triggered';
  const badge = <Badge o={o} />;
  return (
    <div className={'pn card' + (live && !r.replayed ? ' live' : '')} style={{ cursor: 'pointer' }} onClick={onOpen}>
      <div className="h"><b>{base(r.symbol)}</b><span className={'side ' + (r.side === 'short' ? 's' : 'l')}>{r.side === 'short' ? 'SHORT' : 'LONG'}</span><span className="d">{day(r.savedAt)} · {r.timeframe}</span></div>
      <div className="tt">{r.side === 'short' ? 'Sell' : 'Buy'} {fmt(r.entryLo)}–{fmt(r.entryHi)} · stop {fmt(r.stop)} · target {fmt(r.target)}</div>
      <Mini candles={r.mini} lines={[{ v: r.stop, c: '#777' }, { v: r.target, c: '#d9773f' }]} />
      <div className="f">{badge}<span>{r.replayed ? 'Replay' : 'Saved by you'} · {r.withTrend ? 'with trend' : 'counter-trend'}</span>
        <span style={{ cursor: 'pointer' }} title="Remove" onClick={e => { e.stopPropagation(); if (r.replayed || confirm('Remove this analysis from your workspace? Its versions and comments stay in the tables.')) void removeAnalysis(r.id); }}>✕</span></div>
    </div>
  );
}
// One saved analysis: what the candles did, the plan in plain words, its versions and the comments.
function Detail({ r, close, openChart }: { r: Row; close: () => void; openChart: (s: string, tf: string, question?: string) => void }) {
  const { versions, comments, comment } = useHistory(r);
  const [say, setSay] = useState(''), [note, setNote] = useState(''), [tab, setTab] = useState<'plan' | 'history'>('plan');
  const update = async () => { setNote('Reading the latest candles…'); try { setNote(await addVersion(r, await analyzeSymbol(r.symbol, r.timeframe))); } catch (e) { setNote(String(e)); } };
  const sell = r.side === 'short', mid = (r.entryLo + r.entryHi) / 2;
  const what = r.out.status === 'target' ? `The price came into the zone${r.out.enteredAt ? ` on ${day(r.out.enteredAt)}` : ''} and reached the target on ${day(r.out.at!)}: +${r.out.r} R.`
    : r.out.status === 'stop' ? `The price came into the zone${r.out.enteredAt ? ` on ${day(r.out.enteredAt)}` : ''}, then went past the stop on ${day(r.out.at!)}: −1 R. The plan was wrong this time.`
    : r.out.status === 'expired' ? 'The price never came back to the zone within 30 candles: no trade, nothing lost.'
    : r.out.status === 'triggered' ? `The price came into the zone${r.out.enteredAt ? ` on ${day(r.out.enteredAt)}` : ''}. The plan is in play: ${r.out.r! >= 0 ? '+' : ''}${r.out.r} R so far.`
    : `Waiting: the price has not come back to the zone yet (${fmt(r.entryLo)}–${fmt(r.entryHi)}).`;
  return (
    <Modal onClose={close} wide>
      <div className="detail">
        <div className="h"><b style={{ fontSize: 18 }}>{NAMES[base(r.symbol)] ?? base(r.symbol)}</b><span className={'side ' + (sell ? 's' : 'l')}>{sell ? 'SHORT' : 'LONG'}</span>
          <span className="lbl">{r.timeframe} · saved {day(r.savedAt)} · version {r.version}{r.replayed ? ' · replay' : ''}</span><span style={{ marginLeft: 'auto' }}><Badge o={r.out} /></span></div>
        <div className="row">
          <div className="pn" style={{ flex: 1, padding: 12 }}>
            <Mini candles={r.mini} h={150} w={520} lines={[{ v: r.stop, c: '#ef9a8c' }, { v: r.target, c: '#9fd3ae' }, { v: mid, c: '#d9773f' }]} />
            <div className="lbl" style={{ marginTop: 6 }}>From the save to today. Orange: entry · green: target · red: stop.</div>
          </div>
          <div style={{ width: 260, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="fld"><div className="k"><span>{sell ? 'Sell zone' : 'Buy zone'}</span><span>R/R {r.rr}</span></div><div className="v or">{fmt(r.entryLo)} – {fmt(r.entryHi)}</div></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div className="fld"><div className="k"><span>Stop</span></div><div className="v">{fmt(r.stop)}</div></div>
              <div className="fld"><div className="k"><span>Target</span></div><div className="v">{fmt(r.target)}</div></div>
            </div>
            <div className="lbl" style={{ lineHeight: 1.5, color: '#cfcfcf' }}>{what}</div>
          </div>
        </div>
        <div className="filters" style={{ margin: '12px 0 4px' }}>
          <span className={tab === 'plan' ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={() => setTab('plan')}>The plan in plain words</span>
          <span className={tab === 'history' ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={() => setTab('history')}>Versions and comments ({versions.length + comments.length})</span>
          <span className="r" style={{ cursor: 'pointer' }} onClick={() => openChart(r.symbol, r.timeframe)}>Open the chart</span>
          {CONNECTED && !r.replayed && <span style={{ cursor: 'pointer' }} onClick={() => openChart(r.symbol, r.timeframe, `Review my saved ${r.side} plan on ${base(r.symbol)} ${r.timeframe}: zone ${r.entryLo}–${r.entryHi}, stop ${r.stop}, target ${r.target}, saved ${day(r.savedAt)}. Status: ${r.out.status}. What do the candles since say?`)}>Discuss with the desk</span>}
        </div>
        {tab === 'plan' ? (r.context ? <ReportBody ctx={r.context} /> : <p className="lbl">This analysis was saved before plain-language reports existed: open the chart to read today's plan.</p>) : (
          <div className="hist">
            <h4>Versions</h4>
            {versions.map(v => <div className="kv" key={v.id}><span>v{v.version} · {day(v.at)}</span><div style={{ textAlign: 'right' }}>{v.whatChanged}<div className="lbl">zone {fmt(v.entryLo)}–{fmt(v.entryHi)} · stop {fmt(v.stop)} · target {fmt(v.target)} · R/R {v.rr}</div></div></div>)}
            {!r.replayed && r.out.status === 'waiting' && <div className="btn2" style={{ cursor: 'pointer', marginTop: 8 }} onClick={() => void update()}>Update the plan on the latest candles (new version)</div>}
            {note && <div className="lbl or" style={{ marginTop: 6 }}>{note}</div>}
            <h4>Comments</h4>
            {!comments.length && <div className="lbl">No comment yet. Write what you think of the plan, or what you learned once it closed.</div>}
            {comments.map(c => <div className="cm" key={c.id}><b>{c.author}</b><span className="lbl"> · {day(c.at)}</span><p>{c.text}</p></div>)}
            {!r.replayed && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input value={say} onChange={e => setSay(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { void comment(say); setSay(''); } }} placeholder="Add a comment…" style={{ ...sel, flex: 1, padding: '9px 12px' }} />
              <span className="lk" style={{ cursor: 'pointer', alignSelf: 'center' }} onClick={() => { void comment(say); setSay(''); }}>Add</span></div>}
          </div>)}
      </div>
    </Modal>
  );
}
function RCurve({ pts }: { pts: number[] }) {
  if (pts.length < 2) return <div className="s" style={{ height: 44 }}>No closed plan yet.</div>;
  const w = 300, h = 44, hi = Math.max(...pts, 0), lo = Math.min(...pts, 0), y = (v: number) => h - 2 - ((v - lo) / (hi - lo || 1)) * (h - 4);
  return <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none"><line x1={0} x2={w} y1={y(0)} y2={y(0)} stroke="#333" strokeDasharray="3 3" />
    <polyline fill="none" stroke="#d9773f" strokeWidth={2} points={pts.map((v, i) => `${i / (pts.length - 1) * w},${y(v)}`).join(' ')} /></svg>;
}

/* ---------------- Alerts ---------------- */
function Alerts() {
  const list = useStore<Alert>('alerts');
  const [tick, setTick] = useState<Record<string, Ticker>>({});
  const [form, setForm] = useState({ symbol: 'BTCUSDT', dir: 'above' as 'above' | 'below', level: '' });
  const syms = [...new Set([...list.filter(a => a.on).map(a => a.symbol), 'BTCUSDT'])];
  useEffect(() => { const f = () => tickers(syms).then(t => { setTick(t);
      list.filter(a => a.on && t[a.symbol]).forEach(a => { const p = t[a.symbol].last;
        if (a.dir === 'above' ? p >= a.level : p <= a.level) updateAlert(a.id, { on: false, firedAt: Math.floor(Date.now() / 1000) }); }); }).catch(() => {});
    f(); const i = setInterval(f, 30000); return () => clearInterval(i); }, [list.length, syms.join()]);
  const fired = list.filter(a => a.firedAt).sort((x, y) => y.firedAt! - x.firedAt!);
  const watching = list.filter(a => !a.firedAt);
  const add = () => { const v = parseFloat(form.level); if (!v) return;
    void addAlert({ symbol: form.symbol, dir: form.dir, level: v, label: `${base(form.symbol)} goes ${form.dir} ${fmt(v)}`, source: 'Set by you' }); setForm({ ...form, level: '' }); };
  const meaning = (a: Alert) => a.label.includes('sell zone') ? 'The plan says: wait for a candle that tests the zone and closes back below it before acting.'
    : a.label.includes('buy zone') ? 'The plan says: wait for a candle that tests the zone and closes back above it before acting.'
    : a.label.includes('target') ? 'The plan reached its target. Open Analyses to see the result.'
    : a.label.includes('stop') ? 'The plan was wrong: the price went past the level that invalidates it.' : 'Your level was crossed.';
  return (
    <div className="view on">
      <div className="pn feed" style={{ overflow: 'auto' }}>
        <b style={{ fontSize: 15 }}>What happened</b>
        <div className="lbl" style={{ margin: '4px 0 8px' }}>The app checks Binance prices every 30 seconds while it is open. Saved plans add their zone, target and stop here; your own levels too.</div>
        {!fired.length && <div className="lbl" style={{ padding: '16px 0' }}>Nothing yet.</div>}
        {fired.map(a => <div className="ev" key={a.id}><div className="ic">{a.label.includes('stop') ? '✕' : a.label.includes('target') ? '✓' : '◆'}</div>
          <div><b>{a.label}</b><span className="m">{new Date(a.firedAt! * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            <p>{fmt(a.level)} crossed. {meaning(a)}</p><span className="lk">{a.source}</span></div></div>)}
      </div>
      <div className="pn watch" style={{ overflow: 'auto' }}>
        <b style={{ fontSize: 15 }}>Watching for you</b>
        <div className="lbl" style={{ marginTop: 4 }}>Saving a plan adds its three levels here: the zone, the target and the stop.</div>
        {watching.map(a => { const p = tick[a.symbol]?.last; return (
          <div className="w" key={a.id}><div className="x"><b>{a.label}</b><span className="m">{a.dir} {fmt(a.level)}{p ? ` · now ${fmt(p)}` : ''} · {a.source}</span></div>
            <div className="tog" style={{ cursor: 'pointer', background: a.on ? '#d9773f' : '#3a3a3a' }} title={a.on ? 'Pause' : 'Resume'} onClick={() => updateAlert(a.id, { on: !a.on })} />
            <span className="lbl" style={{ cursor: 'pointer' }} title="Remove" onClick={() => void removeAlert(a.id)}>✕</span></div>); })}
        <div className="say" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={form.symbol} onChange={e => setForm({ ...form, symbol: e.target.value })} style={sel}>{WATCHLIST.map(s => <option key={s} value={s}>{base(s)}</option>)}</select>
          <select value={form.dir} onChange={e => setForm({ ...form, dir: e.target.value as 'above' })} style={sel}><option value="above">goes above</option><option value="below">goes below</option></select>
          <input value={form.level} onChange={e => setForm({ ...form, level: e.target.value })} placeholder="price" style={{ ...sel, width: 90 }} />
          <span className="lk" style={{ cursor: 'pointer' }} onClick={add}>Add</span>
        </div>
      </div>
    </div>
  );
}
const sel = { background: '#151515', color: '#ececec', border: '1px solid #2a2a2a', borderRadius: 8, padding: '6px 8px' } as const;

/* ---------------- Desks ---------------- */
function Desks() {
  const desks = [
    { n: 'Technical', on: true, d: 'Japanese candles on 1w, 1d and 4h: trend, two key levels, a plan with entry, stop and target.', s: 'Binance candles · fixed script for RSI, MACD, ATR, EMA' },
    { n: 'Flow', d: 'Who is buying: order book depth, funding, open interest, large trades.', s: 'Binance depth and futures data' },
    { n: 'Fundamentals', d: 'Supply, unlocks, fees and activity of the network behind the coin.', s: 'Public on-chain and project data' },
    { n: 'Sentiment', d: 'Fear and greed, news tone, what the crowd is saying.', s: 'Public indexes and news feeds' },
  ];
  return (
    <div className="view on"><div className="col">
      <div className="lbl" style={{ fontSize: 13 }}>One approach at a time. Every desk returns the same shape (a view, a confidence, facts, drawings and a plan), so a new desk plugs into the same screens.</div>
      <div className="desks">{desks.map(k => <div key={k.n} className={'pn dk' + (k.on ? ' on' : '')}>
        <span className={'badge' + (k.on ? ' on' : '')}>{k.on ? 'ACTIVE' : 'SOON'}</span><h3>{k.n}</h3><p>{k.d}<span style={{ marginTop: 8 }}>{k.s}</span></p>{k.on && <Team size={36} />}</div>)}</div>
    </div></div>
  );
}
