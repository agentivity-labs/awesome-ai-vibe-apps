import type { Kpi } from './types';
import { iconOf } from './icon';

const SENSE_COLOR = { good: '#16A34A', bad: '#E11D48' } as const;

export function KpiRow({ kpis, subFallback }: { kpis: Kpi[]; subFallback: string }) {
  return (
    <div className="kpi-row">
      {kpis.map((k, i) => {
        const color = /^#[0-9a-f]{6}$/i.test(k.barColor ?? '') ? k.barColor : SENSE_COLOR[k.sense] ?? '#8B5CF6';
        const down = /^[-−]/.test(k.delta ?? '');
        return (
          <div className="kpi-card in" key={i}>
            <div className="kpi-icon" style={{ background: color + '1a' }}>{iconOf(k.icon)}</div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
            {k.delta && <div className={`kpi-delta ${k.sense ?? ''}`}>{down ? '▼' : '▲'} {k.delta}</div>}
            <div className="kpi-sub">{k.sub ?? subFallback}</div>
            {typeof k.progress === 'number' && (
              <div className="kpi-progress">
                <span style={{ width: `${Math.max(0, Math.min(100, k.progress))}%`, background: color }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
