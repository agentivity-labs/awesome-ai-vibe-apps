import type { Insight, Severity } from './types';
import { iconOf } from './icon';

const SEVERITY_STYLE: Record<Severity, { className: string; label: string; color: string }> = {
  critical: { className: 'sev-critical', label: 'Critical', color: 'var(--bad)' },
  warning: { className: 'sev-warning', label: 'Warning', color: 'var(--warn)' },
  positive: { className: 'sev-positive', label: 'Opportunity', color: 'var(--good)' },
};

export function InsightsRow({ insights }: { insights: Insight[] }) {
  return (
    <div className="insights-row">
      {insights.map((ins, i) => {
        const s = SEVERITY_STYLE[ins.severity] ?? SEVERITY_STYLE.warning;
        return (
          <div className="insight-card in" key={i}>
            <div className="insight-icon" style={{ background: s.color + '22' }}>{iconOf(ins.icon, '💡')}</div>
            <div className={`insight-severity ${s.className}`}>{s.label}</div>
            <div className="insight-title">{ins.title}</div>
            <div className="insight-body">{ins.body}</div>
          </div>
        );
      })}
    </div>
  );
}
