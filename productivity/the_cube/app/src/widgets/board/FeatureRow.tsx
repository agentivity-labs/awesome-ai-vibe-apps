import { PanelHead } from './PanelHead';
import { FeatureChart } from '../charts/FeatureChart';
import type { Feature } from './types';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const nums = (a: unknown, n?: number) => Array.isArray(a) && a.every(isNum) && (n === undefined || a.length === n);

/** A chart is drawn only when its numbers hold together; otherwise it is left out rather than drawn wrong. */
function valid(f: Feature): boolean {
  switch (f?.kind) {
    case 'radar':
      return Array.isArray(f.axes) && f.axes.length >= 3 && Array.isArray(f.series) && f.series.length >= 1 && f.series.every((s) => nums(s.values, f.axes.length));
    case 'heatmap':
      return Array.isArray(f.rows) && Array.isArray(f.columns) && f.rows.length > 0 && f.columns.length > 0 && Array.isArray(f.values)
        && f.values.length === f.rows.length && f.values.every((r) => Array.isArray(r) && r.length === f.columns.length && r.every((v) => v === null || isNum(v)))
        && f.values.flat().some(isNum);
    case 'waterfall': {
      if (!isNum(f.start?.value) || !isNum(f.end?.value) || !Array.isArray(f.steps) || !f.steps.every((s) => isNum(s.value))) return false;
      const sum = f.start.value + f.steps.reduce((a, s) => a + s.value, 0);
      return Math.abs(sum - f.end.value) <= Math.max(0.01, Math.abs(f.end.value) * 0.0005);
    }
    case 'stacked':
      return Array.isArray(f.categories) && f.categories.length > 0 && Array.isArray(f.series) && f.series.length >= 2 && f.series.every((s) => nums(s.values, f.categories.length));
    default:
      return false;
  }
}

/** The one or two richer charts of a board, under its KPIs. Two share a row; one takes the whole width. */
export function FeatureRow({ features }: { features?: Feature[] }) {
  const shown = (Array.isArray(features) ? features : []).filter(valid).slice(0, 2);
  if (!shown.length) return null;
  return (
    <div className={shown.length === 2 ? 'feature-row two' : 'feature-row'}>
      {shown.map((f, i) => (
        <div key={i} className="panel in">
          <PanelHead title={f.title} tag={f.tag} />
          <FeatureChart feature={f} />
        </div>
      ))}
    </div>
  );
}
