import { KpiRow } from './KpiRow';
import { FeatureRow } from './FeatureRow';
import { InsightsRow } from './InsightsRow';
import { DataTable } from './DataTable';
import { PanelHead } from './PanelHead';
import { DotMatrixBars } from '../charts/DotMatrixBars';
import type { ComparisonBoardData } from './types';

export function ComparisonBoard({ data }: { data: ComparisonBoardData }) {
  const maxValue = Math.max(...data.ranking.items.map((r) => r.value));
  const ranked = [...data.ranking.items].sort((a, b) => b.value - a.value);

  return (
    <div className="board">
      <KpiRow kpis={data.kpis} subFallback="" />
      <FeatureRow features={data.features} />

      <div className="panels-row">
        <div className="panel in">
          <PanelHead title={data.bars.title} tag={data.bars.tag} />
          <DotMatrixBars items={data.bars.items} max={data.bars.max} unit={data.bars.unit} />
        </div>
        <div className="panel in">
          <PanelHead title={data.ranking.title} tag={data.ranking.tag} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13, marginTop: 4 }}>
            {ranked.map((r) => (
              <div key={r.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                  <span>{r.label}</span>
                  <span style={{ color: 'var(--text-faint)', fontWeight: 600 }}>{typeof r.value === 'number' ? r.value.toLocaleString('en', { maximumFractionDigits: 2 }) : r.value}</span>
                </div>
                <div className="kpi-progress">
                  <span
                    style={{
                      width: `${Math.round((r.value / maxValue) * 100)}%`,
                      background: r.highlight ? '#FF3D81' : '#0EA5E9',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable title={data.table.title} tag={data.table.tag} columns={data.table.columns} rows={data.table.rows} />

      <InsightsRow insights={data.insights} />
    </div>
  );
}
