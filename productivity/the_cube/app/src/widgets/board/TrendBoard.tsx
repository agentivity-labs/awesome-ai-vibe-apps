import { KpiRow } from './KpiRow';
import { FeatureRow } from './FeatureRow';
import { InsightsRow } from './InsightsRow';
import { DataTable } from './DataTable';
import { PanelHead } from './PanelHead';
import { TrendLineChart } from '../charts/TrendLineChart';
import { DonutChart } from '../charts/DonutChart';
import { DotMatrixBars } from '../charts/DotMatrixBars';
import type { TrendBoardData } from './types';

export function TrendBoard({ data }: { data: TrendBoardData }) {
  return (
    <div className="board">
      <KpiRow kpis={data.kpis} subFallback="" />
      <FeatureRow features={data.features} />

      <div className="panels-row">
        <div className="panel in">
          <PanelHead title={data.lineChart.title} tag={data.lineChart.tag} />
          <div className="chart-host">
            <TrendLineChart data={data.lineChart.data} min={data.lineChart.min} max={data.lineChart.max} />
          </div>
        </div>
        <div className="panel in">
          <PanelHead title={data.donut.title} tag={data.donut.tag} />
          <DonutChart segments={data.donut.segments} centerLabel={data.donut.centerLabel} centerValue={data.donut.centerValue} />
        </div>
      </div>

      <div className="panel in" style={{ marginBottom: 16 }}>
        <PanelHead title={data.bars.title} tag={data.bars.tag} />
        <DotMatrixBars items={data.bars.items} max={data.bars.max} unit={data.bars.unit} />
      </div>

      <DataTable title={data.table.title} tag={data.table.tag} columns={data.table.columns} rows={data.table.rows} />

      <InsightsRow insights={data.insights} />
    </div>
  );
}
