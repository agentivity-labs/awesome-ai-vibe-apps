import { useEffect, useRef, useState } from 'react';
import type { Feature, HeatmapFeature, RadarFeature, StackedFeature, WaterfallFeature } from '../board/types';

// The charts the Board Designer may add to any board when the numbers fit them. SVG, so they stay sharp and each mark
// carries its own tooltip. Colours: the app's data blue first, then a palette checked for colour-blind separation.
const SERIES = ['#0EA5E9', '#F47230', '#00B894', '#F2A600', '#EE7FAC'];
const UP = '#0EA5E9';
const DOWN = '#FF3D81';
const TOTAL = '#5B6472';
const GRID = 'rgba(16, 24, 40, 0.08)';
const INK = '#12141C';
const DIM = '#5B6472';
const FAINT = '#8F97A6';
// One-hue ramp, light to dark, for the heatmap.
const RAMP = ['#E6F1FE', '#CCE3FD', '#9DC8F7', '#6AABF1', '#338CED', '#2370CD', '#1757AC', '#0F4A96'];

const num = (n: number, digits = 2) => n.toLocaleString('en', { maximumFractionDigits: digits });
const compact = (n: number) => (Math.abs(n) >= 10000 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(n) : num(n, 1));
const withUnit = (text: string, unit?: string) => (!unit ? text : unit === '%' ? `${text}%` : /^[€$£]$/.test(unit) ? `${unit}${text}` : `${text} ${unit}`);
const fmt = (n: number, unit?: string) => withUnit(num(n), unit);
const signed = (n: number, unit?: string) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n), unit);

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="legend">
      {items.map((it) => (
        <span key={it.label} className="legend-item">
          <span className="legend-dot" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

function Radar({ f, W }: { f: RadarFeature; W: number }) {
  const H = 330, cx = W / 2, cy = H / 2 + 2, R = Math.max(60, Math.min(128, W / 2 - 100));
  const n = f.axes.length;
  const max = f.scaleMax > 0 ? f.scaleMax : Math.max(1, ...f.series.flatMap((s) => s.values));
  const at = (i: number, v: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const r = (Math.max(0, Math.min(v, max)) / max) * R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  // Up to 4 shapes stay readable on one radar (the 4 customer segments); more would hide each other.
  const series = f.series.slice(0, 4);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={f.title} style={{ display: 'block' }}>
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <polygon key={k} fill="none" stroke={GRID} strokeWidth={1} points={f.axes.map((_, i) => at(i, max * k).join(',')).join(' ')} />
        ))}
        <text x={cx + 4} y={cy - R * 0.5 + 11} fontSize={9.5} fill={FAINT}>{fmt(max * 0.5, f.unit)}</text>
        <text x={W - 4} y={H - 6} fontSize={9.5} fill={FAINT} textAnchor="end">{`Outer ring: ${fmt(max, f.unit)}`}</text>
        {f.axes.map((label, i) => {
          const [x, y] = at(i, max);
          const [lx, ly] = at(i, max * 1.17);
          const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end';
          return (
            <g key={label}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={GRID} />
              <text x={lx} y={ly + 4} fontSize={11} fontWeight={600} fill={DIM} textAnchor={anchor}>{label}</text>
            </g>
          );
        })}
        {series.map((s, si) => {
          const pts = s.values.slice(0, n).map((v, i) => at(i, v));
          const color = SERIES[si];
          return (
            <g key={s.label}>
              <polygon points={pts.map((p) => p.join(',')).join(' ')} fill={color} fillOpacity={0.1} stroke={color} strokeWidth={2} strokeLinejoin="round" />
              {pts.map(([x, y], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r={4.5} fill={color} stroke="#fff" strokeWidth={2} />
                  <circle cx={x} cy={y} r={11} fill="transparent">
                    <title>{`${s.label} · ${f.axes[i]}: ${fmt(s.values[i], f.unit)}`}</title>
                  </circle>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      <Legend items={series.map((s, i) => ({ label: s.label, color: SERIES[i] }))} />
    </>
  );
}

function Heatmap({ f, W }: { f: HeatmapFeature; W: number }) {
  const all = f.values.flat().filter((v): v is number => typeof v === 'number');
  const lo = Math.min(...all), hi = Math.max(...all);
  const step = (v: number) => (hi === lo ? RAMP.length - 1 : Math.round(((v - lo) / (hi - lo)) * (RAMP.length - 1)));
  const labelW = Math.min(150, 24 + Math.max(...f.rows.map((r) => r.length)) * 6.4);
  const cellGap = 2, top = 26;
  const cw = (W - labelW) / Math.max(1, f.columns.length);
  const ch = Math.max(26, Math.min(34, 260 / Math.max(1, f.rows.length)));
  const H = top + f.rows.length * ch + 4;
  const showValues = cw >= 44;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={f.title} style={{ display: 'block' }}>
        {f.columns.map((c, j) => {
          // A header wider than its column is cut short, the full name in its tooltip: long names must not run together.
          const room = Math.max(3, Math.floor((cw - 4) / 6));
          const shown = c.length > room ? `${c.slice(0, room - 1).trimEnd()}…` : c;
          return (
            <text key={c} x={labelW + j * cw + cw / 2} y={16} fontSize={10.5} fontWeight={600} fill={DIM} textAnchor="middle">
              <title>{c}</title>{shown}
            </text>
          );
        })}
        {f.rows.map((r, i) => (
          <g key={r}>
            <text x={labelW - 10} y={top + i * ch + ch / 2 + 4} fontSize={11.5} fontWeight={600} fill={INK} textAnchor="end">{r}</text>
            {f.columns.map((c, j) => {
              const v = f.values[i]?.[j];
              const has = typeof v === 'number';
              const k = has ? step(v) : 0;
              return (
                <g key={c}>
                  <rect x={labelW + j * cw + cellGap / 2} y={top + i * ch + cellGap / 2} width={cw - cellGap} height={ch - cellGap} rx={4} fill={has ? RAMP[k] : '#F1F3F7'}>
                    <title>{`${r} · ${c}: ${has ? fmt(v, f.unit) : 'no data'}`}</title>
                  </rect>
                  {has && showValues && (
                    <text x={labelW + j * cw + cw / 2} y={top + i * ch + ch / 2 + 4} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={k >= 4 ? '#fff' : INK} pointerEvents="none">
                      {/* In a cell, only a short unit (%, €): a word such as "tickets" is said once, in the tag and legend. */}
                      {f.unit && f.unit.length <= 3 ? withUnit(compact(v), f.unit) : compact(v)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="legend" style={{ alignItems: 'center' }}>
        <span className="legend-item">{fmt(lo, f.unit)}</span>
        <span style={{ display: 'flex', gap: 2 }}>{RAMP.map((c) => <span key={c} style={{ width: 18, height: 8, borderRadius: 2, background: c }} />)}</span>
        <span className="legend-item">{fmt(hi, f.unit)}</span>
      </div>
    </>
  );
}

function Waterfall({ f, W }: { f: WaterfallFeature; W: number }) {
  type Bar = { label: string; from: number; to: number; kind: 'total' | 'up' | 'down'; value: number };
  const bars: Bar[] = [{ label: f.start.label, from: 0, to: f.start.value, kind: 'total', value: f.start.value }];
  let run = f.start.value;
  for (const s of f.steps) {
    bars.push({ label: s.label, from: run, to: run + s.value, kind: s.value >= 0 ? 'up' : 'down', value: s.value });
    run += s.value;
  }
  bars.push({ label: f.end.label, from: 0, to: f.end.value, kind: 'total', value: f.end.value });
  // The changes are small next to the totals: the axis starts just under the lowest running total, and says so.
  const tops = bars.flatMap((b) => (b.kind === 'total' ? [b.to] : [b.from, b.to]));
  const minV = Math.min(...tops), maxV = Math.max(...tops);
  const pad = (maxV - minV) * 0.25 || Math.abs(maxV) * 0.1 || 1;
  const lo = minV > 0 && minV - pad > 0 ? minV - pad : Math.min(0, minV - pad);
  const hi = maxV + pad * 0.6;
  const H = 290, L = 64, B = 40, T = 22;
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const bw = (W - L) / bars.length;
  const color = (b: Bar) => (b.kind === 'total' ? TOTAL : b.kind === 'up' ? UP : DOWN);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={f.title} style={{ display: 'block' }}>
        {[0, 0.5, 1].map((k) => {
          const v = lo + (hi - lo) * k;
          return (
            <g key={k}>
              <line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={L - 8} y={y(v) + 3} fontSize={9.5} fill={FAINT} textAnchor="end">{withUnit(compact(v), f.unit)}</text>
            </g>
          );
        })}
        {bars.map((b, i) => {
          const x = L + i * bw + bw * 0.18;
          const w = bw * 0.64;
          const base = b.kind === 'total' ? Math.max(lo, 0) : b.from;
          const y1 = y(Math.max(base, b.to)), y2 = y(Math.max(lo, Math.min(base, b.to)));
          const next = bars[i + 1];
          return (
            <g key={b.label + i}>
              <rect x={x} y={y1} width={w} height={Math.max(2, y2 - y1)} rx={4} fill={color(b)}>
                <title>{`${b.label}: ${b.kind === 'total' ? fmt(b.value, f.unit) : signed(b.value, f.unit)}`}</title>
              </rect>
              {next && <line x1={x + w} x2={L + (i + 1) * bw + bw * 0.18} y1={y(b.to)} y2={y(b.to)} stroke={FAINT} strokeDasharray="3 3" />}
              <text x={x + w / 2} y={y1 - 6} fontSize={10.5} fontWeight={700} fill={INK} textAnchor="middle">
                {b.kind === 'total' ? withUnit(compact(b.value), f.unit) : (b.value >= 0 ? '+' : '−') + withUnit(compact(Math.abs(b.value)), f.unit)}
              </text>
              <text x={x + w / 2} y={H - B + 16} fontSize={10.5} fill={DIM} textAnchor="middle">{b.label.length > 14 ? b.label.slice(0, 13) + '…' : b.label}</text>
            </g>
          );
        })}
        {lo > 0 && <text x={L} y={H - 6} fontSize={9.5} fill={FAINT}>{`Axis starts at ${fmt(Math.round(lo), f.unit)}`}</text>}
      </svg>
      <Legend items={[{ label: 'Total', color: TOTAL }, { label: 'Gain', color: UP }, { label: 'Loss', color: DOWN }]} />
    </>
  );
}

function Stacked({ f, W }: { f: StackedFeature; W: number }) {
  const series = f.series.slice(0, 5);
  const totals = f.categories.map((_, j) => series.reduce((sum, s) => sum + Math.max(0, s.values[j] ?? 0), 0));
  const max = f.percent ? 100 : Math.max(1, ...totals);
  const unit = f.percent ? '%' : f.unit;
  // The axis labels sit left of the plot: room for the longest one, so "139.75K EUR" is not cut.
  const ticks = [0, 0.5, 1].map((k) => withUnit(compact(max * k), unit));
  const H = 280, B = 34, T = 22, gap = 2;
  const L = Math.max(52, Math.ceil(Math.max(...ticks.map((t) => t.length)) * 5.6) + 14);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const bw = (W - L) / Math.max(1, f.categories.length);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={f.title} style={{ display: 'block' }}>
        {[0, 0.5, 1].map((k, i) => (
          <g key={k}>
            <line x1={L} x2={W} y1={y(max * k)} y2={y(max * k)} stroke={GRID} />
            <text x={L - 8} y={y(max * k) + 3} fontSize={9.5} fill={FAINT} textAnchor="end">{ticks[i]}</text>
          </g>
        ))}
        {f.categories.map((c, j) => {
          const x = L + j * bw + bw * 0.2;
          const w = bw * 0.6;
          let acc = 0;
          return (
            <g key={c}>
              {series.map((s, si) => {
                const raw = Math.max(0, s.values[j] ?? 0);
                const v = f.percent ? (totals[j] ? (raw / totals[j]) * 100 : 0) : raw;
                const yTop = y(acc + v), yBot = y(acc);
                acc += v;
                const h = yBot - yTop - (si < series.length - 1 ? gap : 0);
                return h > 0 ? (
                  <rect key={s.label} x={x} y={yTop} width={w} height={h} rx={si === series.length - 1 || acc >= max ? 4 : 1} fill={SERIES[si]}>
                    <title>{`${c} · ${s.label}: ${fmt(raw, f.unit)}${f.percent ? ` (${num(v, 1)}%)` : ''}`}</title>
                  </rect>
                ) : null;
              })}
              {!f.percent && <text x={x + w / 2} y={y(totals[j]) - 6} fontSize={10.5} fontWeight={700} fill={INK} textAnchor="middle">{withUnit(compact(totals[j]), f.unit)}</text>}
              <text x={x + w / 2} y={H - B + 16} fontSize={10.5} fill={DIM} textAnchor="middle">{c}</text>
            </g>
          );
        })}
      </svg>
      <Legend items={series.map((s, i) => ({ label: s.label, color: SERIES[i] }))} />
    </>
  );
}

// Drawn at the panel's real width, so text keeps its real size whatever the layout.
export function FeatureChart({ feature }: { feature: Feature }) {
  const host = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={host} style={{ width: '100%', minHeight: 40 }}>
      {W > 0 && (
        feature.kind === 'radar' ? <Radar f={feature} W={W} />
        : feature.kind === 'heatmap' ? <Heatmap f={feature} W={W} />
        : feature.kind === 'waterfall' ? <Waterfall f={feature} W={W} />
        : feature.kind === 'stacked' ? <Stacked f={feature} W={W} />
        : null
      )}
    </div>
  );
}
