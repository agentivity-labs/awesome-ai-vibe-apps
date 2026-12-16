import { KpiRow } from './KpiRow';
import { FeatureRow } from './FeatureRow';
import { InsightsRow } from './InsightsRow';
import { DataTable } from './DataTable';
import { PanelHead } from './PanelHead';
import { AnomalyChart } from '../charts/AnomalyChart';
import type { AnomalyBoardData } from './types';

export function AnomalyBoard({ data }: { data: AnomalyBoardData }) {
  return (
    <div className="board">
      <div className="panel in" style={{ marginBottom: 16, borderLeft: '4px solid var(--bad)' }}>
        <PanelHead title={`⚠️ ${data.banner.title}`} tag={data.banner.tag} />
        <div style={{ fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.6 }}>{data.banner.body}</div>
      </div>

      <KpiRow kpis={data.kpis} subFallback="" />
      <FeatureRow features={data.features} />

      <div className="panel in" style={{ marginBottom: 16 }}>
        <PanelHead title={data.chart.title} tag={data.chart.tag} />
        <AnomalyChart data={data.chart.data} anomalyIndex={data.chart.anomalyIndex} min={data.chart.min} max={data.chart.max} />
      </div>

      <DataTable title={data.table.title} tag={data.table.tag} columns={data.table.columns} rows={data.table.rows} />

      <InsightsRow insights={data.insights} />
    </div>
  );
}
