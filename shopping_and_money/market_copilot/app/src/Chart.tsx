// Candle chart with the copilot's drawings: the plan zone, the trade drawn as a position (reward and risk boxes, the expected
// path), stop, target, the opposite level and the EMA 50.
import { useEffect, useRef } from 'react';
import { createChart, CrosshairMode, type IChartApi, type ISeriesApi, type Time } from 'lightweight-charts';
import type { Analysis } from './analyze.js';
import { fmt } from './market';

const ORANGE = '#d9773f', LIGHT = '#ecebe8';

export function Chart({ a, side, small }: { a: Analysis; side: 'short' | 'long' | null; small?: boolean }) {
  const box = useRef<HTMLDivElement>(null), ov = useRef<HTMLCanvasElement>(null);
  const chart = useRef<IChartApi | null>(null), ser = useRef<ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    const el = box.current!;
    const c = createChart(el, {
      autoSize: true, layout: { background: { color: 'transparent' }, textColor: '#8c8c8c', fontSize: 11 },
      grid: { vertLines: { visible: false }, horzLines: { color: '#242424' } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.06 } },
      timeScale: { borderVisible: false, rightOffset: small ? 2 : 30 }, crosshair: { mode: CrosshairMode.Normal },
      handleScroll: !small, handleScale: !small,
    });
    chart.current = c;
    ser.current = c.addCandlestickSeries({ upColor: LIGHT, downColor: ORANGE, borderVisible: false, wickUpColor: '#8f8e8b', wickDownColor: '#9c5a33', priceLineVisible: false, lastValueVisible: true });
    return () => { c.remove(); chart.current = null; };
  }, [small]);

  useEffect(() => {
    const c = chart.current!, s = ser.current!;
    s.setData(a.candles.map(([t, o, h, l, cl]) => ({ time: t as Time, open: o, high: h, low: l, close: cl })));
    s.applyOptions({ priceFormat: { type: 'price', precision: a.last >= 100 ? 2 : a.last >= 1 ? 4 : 5, minMove: a.last >= 100 ? 0.01 : 0.0001 } });
    const ema = a.drawings.find(d => d.kind === 'line');
    const line = c.addLineSeries({ color: 'rgba(236,235,232,.35)', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    if (ema && ema.kind === 'line' && !small) line.setData(ema.points.map(([t, v]) => ({ time: t as Time, value: v })));
    const sc = side ? a.scenarios[side] : null;
    // The price scale also shows the plan's levels, even when they are outside the candles.
    s.applyOptions({ autoscaleInfoProvider: (base: () => { priceRange: { minValue: number; maxValue: number } } | null) => {
      const r = base(); if (!r || !sc || !sc.available) return r;
      return { ...r, priceRange: { minValue: Math.min(r.priceRange.minValue, sc.target, sc.stop, sc.entry.lo), maxValue: Math.max(r.priceRange.maxValue, sc.target, sc.stop, sc.entry.hi) } }; } });
    const lines = sc && sc.available ? [
      s.createPriceLine({ price: sc.stop, color: '#b5b5b5', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: small ? '' : 'Stop' }),
      s.createPriceLine({ price: sc.target, color: ORANGE, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: small ? '' : 'Target' }),
    ] : [];
    c.timeScale().fitContent();

    // Zones are painted on a canvas above the chart, following its price and time scales.
    const draw = () => {
      const cv = ov.current, el = box.current; if (!cv || !el) return;
      const w = el.clientWidth, h = el.clientHeight, dpr = devicePixelRatio || 1;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
      const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const plotW = w - c.priceScale('right').width();
      const lastT = a.candles.at(-1)![0], lx = c.timeScale().timeToCoordinate(lastT as Time);
      const end = small || lx == null ? plotW : Math.min(plotW, lx + 6);
      const zone = (lo: number, hi: number, from: number, fill: string, stroke: string, label: string) => {
        const y1 = s.priceToCoordinate(hi), y2 = s.priceToCoordinate(lo); if (y1 == null || y2 == null) return;
        const xc = c.timeScale().timeToCoordinate(from as Time); const x: number = xc == null || xc < 0 ? 0 : xc;
        g.fillStyle = fill; g.fillRect(x, y1, end - x, Math.max(2, y2 - y1));
        g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(x + .5, y1 + .5, end - x - 1, Math.max(2, y2 - y1) - 1);
        if (!small && label) { g.font = '600 11px Segoe UI, Arial'; const tw = g.measureText(label).width + 14;
          g.fillStyle = '#151515'; g.beginPath(); g.roundRect(x + 8, y1 - 22 < 2 ? y2 + 4 : y1 - 22, tw, 18, 9); g.fill();
          g.fillStyle = stroke; g.fillText(label, x + 15, (y1 - 22 < 2 ? y2 + 4 : y1 - 22) + 13); }
      };
      // The trade as a position, right of the last candle: the reward box (entry to target), the risk box (entry to stop),
      // and the path the plan expects: first to the zone, then to the target.
      const position = (g: CanvasRenderingContext2D, lx: number, plotW: number, p: { entry: { lo: number; hi: number }; stop: number; target: number; rr: number }, last: number) => {
        const mid = (p.entry.lo + p.entry.hi) / 2, short = side === 'short';
        const ym = s.priceToCoordinate(mid), ys = s.priceToCoordinate(p.stop), yt = s.priceToCoordinate(p.target), yl = s.priceToCoordinate(last);
        if (ym == null || ys == null || yt == null) return;
        const x1 = lx + 18, x2 = plotW - 8; if (x2 - x1 < 60) return;
        const box = (ya: number, yb: number, fill: string, stroke: string) => { const y = Math.min(ya, yb), hh = Math.abs(yb - ya);
          g.fillStyle = fill; g.fillRect(x1, y, x2 - x1, hh); g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(x1 + .5, y + .5, x2 - x1 - 1, hh - 1); };
        box(ym, yt, 'rgba(122,184,140,.16)', 'rgba(122,184,140,.7)');
        box(ym, ys, 'rgba(214,96,80,.18)', 'rgba(214,96,80,.75)');
        g.strokeStyle = LIGHT; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x1, ym); g.lineTo(x2, ym); g.stroke();
        // The expected path.
        if (yl != null) { g.setLineDash([4, 4]); g.strokeStyle = 'rgba(236,235,232,.8)'; g.lineWidth = 1.5; g.beginPath();
          g.moveTo(lx, yl); g.lineTo(x1 + 12, ym); g.lineTo(x2 - 14, yt + (short ? -6 : 6)); g.stroke(); g.setLineDash([]);
          const ang = Math.atan2(yt + (short ? -6 : 6) - ym, x2 - 14 - (x1 + 12)), ax = x2 - 14, ay = yt + (short ? -6 : 6);
          g.fillStyle = 'rgba(236,235,232,.9)'; g.beginPath(); g.moveTo(ax, ay);
          g.lineTo(ax - 9 * Math.cos(ang - .45), ay - 9 * Math.sin(ang - .45)); g.lineTo(ax - 9 * Math.cos(ang + .45), ay - 9 * Math.sin(ang + .45)); g.fill(); }
        const tag = (text: string, y: number, color: string, bg = '#151515') => { g.font = '600 11px Segoe UI, Arial'; const tw = g.measureText(text).width + 14;
          const x = Math.max(x1 + 4, x2 - tw - 4); g.fillStyle = bg; g.beginPath(); g.roundRect(x, y - 9, tw, 18, 9); g.fill(); g.fillStyle = color; g.fillText(text, x + 7, y + 4); };
        const pc = (v: number) => { const x = (v - mid) / mid * 100; return `${x > 0 ? "+" : ""}${x.toFixed(1)}%`; };
        const fit = (ya: number, yb: number) => Math.abs(yb - ya) >= 30; // room for a tag inside the box
        tag(`Target ${fmt(p.target)} · ${pc(p.target)} · +${p.rr} R`, fit(ym, yt) ? yt + (short ? -12 : 12) : yt + (short ? 12 : -12), '#9fd3ae');
        tag(`Stop ${fmt(p.stop)} · ${pc(p.stop)} · −1 R`, fit(ym, ys) ? ys + (short ? 12 : -12) : ys + (short ? -12 : 12), '#ef9a8c');
        tag(`${short ? 'SHORT' : 'LONG'} · zone ${fmt(p.entry.lo)}–${fmt(p.entry.hi)}`, ym, '#151515', LIGHT);
      };
      if (sc && sc.available) {
        const other = side === 'short' ? a.drawings.find(d => d.id === 'sup') : a.drawings.find(d => d.id === 'res');
        if (other && other.kind === 'zone') zone(other.lo, other.hi, other.from, 'rgba(236,235,232,.05)', 'rgba(236,235,232,.35)', other.label);
        zone(sc.entry.lo, sc.entry.hi, sc.entry.since, 'rgba(217,119,63,.16)', ORANGE, small ? '' : side === 'short' ? 'Sell zone' : 'Buy zone');
        if (!small && lx != null) position(g, lx, plotW, sc, a.last);
      }
    };
    const ro = new ResizeObserver(() => requestAnimationFrame(draw)); ro.observe(box.current!);
    c.timeScale().subscribeVisibleLogicalRangeChange(draw);
    const t = setTimeout(draw, 50);
    return () => { clearTimeout(t); ro.disconnect(); if (chart.current !== c) return; // the chart itself is already gone
      c.timeScale().unsubscribeVisibleLogicalRangeChange(draw); lines.forEach(l => s.removePriceLine(l)); c.removeSeries(line); };
  }, [a, side, small]);

  return <div ref={box} style={{ position: 'relative', flex: 1, minHeight: 0, height: '100%' }}><canvas ref={ov} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 4 }} /></div>;
}

// Small static candles for cards and tiles.
export function Mini({ candles, w = 220, h = 54, lines = [] }: { candles: [number, number, number, number, number][]; w?: number; h?: number; lines?: { v: number; c: string }[] }) {
  const cs = candles.slice(-40); if (!cs.length) return null;
  const hi = Math.max(...cs.map(x => x[2]), ...lines.map(l => l.v)), lo = Math.min(...cs.map(x => x[3]), ...lines.map(l => l.v));
  const y = (v: number) => h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6), step = w / cs.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none">
      {lines.map((l, i) => <line key={i} x1={0} x2={w} y1={y(l.v)} y2={y(l.v)} stroke={l.c} strokeDasharray="3 3" strokeWidth={1} />)}
      {cs.map(([, o, hh, ll, c], i) => { const x = i * step + step / 2, up = c >= o; return (
        <g key={i}><line x1={x} x2={x} y1={y(hh)} y2={y(ll)} stroke={up ? '#8f8e8b' : '#9c5a33'} strokeWidth={1} />
          <rect x={x - step * 0.28} width={step * 0.56} y={y(Math.max(o, c))} height={Math.max(1, Math.abs(y(o) - y(c)))} rx={1.5} fill={up ? LIGHT : ORANGE} /></g>); })}
    </svg>
  );
}
