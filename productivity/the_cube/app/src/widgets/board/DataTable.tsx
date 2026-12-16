import { PanelHead } from './PanelHead';
import { Sparkline } from '../charts/Sparkline';
import type { TableColumn, TableRow } from './types';

export function DataTable({
  title,
  tag,
  columns,
  rows,
}: {
  title: string;
  tag: string;
  columns: TableColumn[];
  rows: TableRow[];
}) {
  return (
    <div className="panel in" style={{ marginBottom: 16 }}>
      <PanelHead title={title} tag={tag} />
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key}>{c.header}</th>
              ))}
              {rows.some((r) => r.trend) && <th>Trend</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map((c, ci) => (
                  <td key={c.key} className={ci === 0 ? 'name' : undefined}>
                    {String((row.cells ?? (row as unknown as Record<string, string>))[c.key] ?? '')}
                  </td>
                ))}
                {row.trend && row.trend.length > 1 && (
                  <td className="trend-cell">
                    <Sparkline data={row.trend} color={row.trendColor ?? '#0EA5E9'} height={22} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
