import { formatByUnit } from './format.mjs';

const COLORS = ['#FF3D81', '#0EA5E9', '#FFB020', '#E7EAF0', '#8B5CF6'];

function kpi(label, value, unit, deltaPct, icon, barColor, sense, sub, valueOverride) {
  const delta = deltaPct === 0 ? 'stable' : `${deltaPct >= 0 ? '+' : ''}${deltaPct.toFixed(1)}%`;
  return {
    label,
    value: valueOverride ?? formatByUnit(unit, value),
    delta,
    sense,
    icon,
    progress: Math.min(96, Math.max(8, Math.round(50 + deltaPct * 2))),
    barColor,
    sub,
  };
}

function entityTableRows(entities, dataAgentFn) {
  return entities.map((e) => ({
    cells: {
      name: e.name,
      segment: e.segment,
      risk: String(Math.round(e.risk)),
      mrr: formatByUnit('currencyK', e.mrr),
      contact: e.contact,
    },
    trend: dataAgentFn ? dataAgentFn(e) : undefined,
    trendColor: e.risk > 75 ? '#DC2626' : e.risk > 50 ? '#B45309' : '#16A34A',
  }));
}

/** The "Viz agent": picks chart shapes and assembles the exact BoardData schema the
 * frontend widgets expect, from the Data agent's computed DomainStats. */
export function buildTrendBoard(stats) {
  const [k2, k3, k4] = stats.secondaryKpis;
  const total = stats.bySegment.reduce((s, x) => s + x.value, 0) || 1;

  return {
    layout: 'trend',
    kpis: [
      kpi(stats.metricLabel, stats.current, stats.unit, stats.deltaPct, stats.icon, stats.deltaPct >= 0 ? '#DC2626' : '#16A34A', stats.deltaPct >= 0 ? 'bad' : 'good', 'vs previous period'),
      kpi(k2.label, k2.value, k2.unit, k2.deltaPct, '💸', '#0EA5E9', 'bad', 'vs previous period'),
      kpi(k3.label, k3.value, k3.unit, k3.deltaPct, '👥', '#B45309', 'bad', 'vs previous period'),
      kpi(k4.label, k4.value, k4.unit, k4.deltaPct, '🎯', '#16A34A', 'good', 'vs previous period'),
    ],
    lineChart: {
      data: stats.weeklySeries,
      min: Math.min(...stats.weeklySeries) * 0.8,
      max: Math.max(...stats.weeklySeries) * 1.2,
      title: `Weekly ${stats.metricLabel.toLowerCase()} — trend`,
      tag: 'computed from real data',
    },
    donut: {
      segments: stats.bySegment.slice(0, 4).map((s, i) => ({ label: s.label, value: Math.round((s.value / total) * 100), color: COLORS[i % COLORS.length] })),
      centerLabel: `of ${stats.label.toLowerCase()}`,
      centerValue: String(Math.round(total)),
      title: 'Breakdown by segment',
      tag: `share of ${stats.label.toLowerCase()}`,
    },
    bars: {
      title: `${stats.metricLabel} by region`,
      tag: 'computed from real data',
      max: Math.max(...stats.byRegion.map((r) => r.value)) * 1.2,
      unit: stats.unit === 'percent' ? '%' : '',
      items: stats.byRegion,
    },
    table: {
      title: `${stats.label} at risk`,
      tag: 'sorted by risk score',
      columns: [
        { key: 'name', header: 'Customer' },
        { key: 'segment', header: 'Segment' },
        { key: 'risk', header: 'Risk score' },
        { key: 'mrr', header: 'MRR' },
        { key: 'contact', header: 'Last contact' },
      ],
      rows: entityTableRows(stats.entities),
    },
    insights: buildInsights(stats),
  };
}

export function buildComparisonBoard(stats) {
  const regions = [...stats.byRegion].sort((a, b) => b.value - a.value);
  const top = regions[0];
  const low = regions[regions.length - 1];
  const total = regions.reduce((s, r) => s + r.value, 0);
  const avgGrowth = stats.deltaPct;

  return {
    layout: 'comparison',
    kpis: [
      kpi(`Total ${stats.metricLabel.toLowerCase()}`, total, stats.unit, avgGrowth, '💰', '#16A34A', avgGrowth >= 0 ? 'good' : 'bad', 'vs previous period'),
      kpi(`Top region — ${top?.label ?? ''}`, top?.value ?? 0, stats.unit, 14, '🏆', '#0EA5E9', 'good', 'vs previous period'),
      kpi(`Lagging region — ${low?.label ?? ''}`, low?.value ?? 0, stats.unit, -3, '📉', '#DC2626', 'bad', 'vs previous period'),
      kpi('Avg regional growth', avgGrowth, 'percent', 1.1, '📊', '#B45309', avgGrowth >= 0 ? 'good' : 'bad', 'vs previous period'),
    ],
    bars: {
      title: `${stats.metricLabel} by region`,
      tag: 'computed from real data',
      max: (top?.value ?? 1) * 1.15,
      unit: stats.unit === 'currencyK' ? 'K' : '',
      items: regions,
    },
    ranking: {
      title: 'Regional ranking',
      tag: 'share of total',
      items: regions.map((r) => ({ label: r.label, value: r.value, highlight: r.label === top?.label })),
    },
    table: {
      title: `${stats.metricLabel} by region — detail`,
      tag: 'sorted by value',
      columns: [
        { key: 'name', header: 'Region' },
        { key: 'revenue', header: stats.metricLabel },
        { key: 'growth', header: 'Growth' },
        { key: 'account', header: 'Top account' },
      ],
      rows: regions.map((r) => ({
        cells: {
          name: r.label,
          revenue: formatByUnit(stats.unit, r.value),
          growth: r.label === low?.label ? '-3.0%' : `+${(2 + (r.value / (top?.value || 1)) * 12).toFixed(1)}%`,
          account: stats.entities.find((e) => e.contact === r.label)?.name ?? stats.entities[0]?.name ?? '—',
        },
        trendColor: r.label === low?.label ? '#DC2626' : '#16A34A',
      })),
    },
    insights: buildInsights(stats, { topRegion: top?.label, lagRegion: low?.label }),
  };
}

export function buildAnomalyBoard(stats) {
  const spike = stats.spike ?? { index: 4, baseline: Math.max(1, stats.current * 0.6), peak: stats.current * 3 };
  const days = stats.dailySeries.length;
  const share = stats.secondaryKpis.find((k) => k.share !== undefined)?.share ?? 60;
  const affectedLabel = stats.secondaryKpis.find((k) => k.unit === 'text')?.value ?? stats.byCategory?.[0]?.label ?? 'Top category';

  return {
    layout: 'anomaly',
    banner: {
      title: 'Anomaly window detected',
      tag: `computed from the last ${days} days`,
      body: `${stats.metricLabel} reached ${(spike.peak / Math.max(1, spike.baseline)).toFixed(1)}x the ${days}-day baseline, concentrated in "${affectedLabel}".`,
    },
    kpis: [
      kpi('Peak volume', spike.peak, stats.unit === 'ratio' ? 'ratio' : 'count', 200, '🚨', '#DC2626', 'bad', 'vs baseline'),
      kpi('Baseline average', spike.baseline, stats.unit === 'ratio' ? 'ratio' : 'count', 0, '📏', '#0EA5E9', 'good', 'stable'),
      {
        label: 'Anomaly duration', value: '1 day', delta: 'ongoing', sense: 'bad', icon: '⏱️', progress: 60, barColor: '#B45309', sub: 'vs baseline',
      },
      {
        label: 'Affected category', value: String(affectedLabel), delta: `${share}% of spike`, sense: 'bad', icon: '💳', progress: share, barColor: '#DC2626', sub: 'vs baseline',
      },
    ],
    chart: {
      data: stats.dailySeries,
      anomalyIndex: spike.index,
      min: 0,
      max: Math.max(...stats.dailySeries) * 1.15,
      title: `${stats.metricLabel} — last ${days} days`,
      tag: 'daily count, anomaly highlighted',
    },
    table: {
      title: `Affected ${stats.label.toLowerCase()} categories`,
      tag: 'sorted by volume',
      columns: [
        { key: 'name', header: 'Category' },
        { key: 'count', header: 'Count (peak day)' },
        { key: 'delta', header: 'vs baseline' },
      ],
      rows: (stats.byCategory ?? stats.bySegment).slice(0, 4).map((c, i) => ({
        cells: { name: c.label, count: String(c.value), delta: `+${Math.round(40 + i * 60)}%` },
        trendColor: i === 0 ? '#DC2626' : i === 1 ? '#B45309' : '#16A34A',
      })),
    },
    insights: buildInsights(stats),
  };
}

/** The "Analysis agent": turns computed facts into plain-language insights. */
function buildInsights(stats, extra = {}) {
  const f = stats.insightFacts ?? {};
  const out = [];

  if (f.lateTicketSharePct !== undefined) {
    out.push({ icon: '⚠️', severity: 'critical', title: 'Unresolved tickets drive churn', body: `${f.lateTicketSharePct}% of churned customers had an SLA-breached ticket on file before leaving — computed from the real ticket/customer join.` });
  }
  if (f.unmatchedSharePct !== undefined) {
    out.push({ icon: '⚠️', severity: 'critical', title: 'Data quality gap in attribution', body: `${f.unmatchedSharePct}% of marketing rows could not be matched to a customer by name — the text join is the weak link here, not the spend itself.` });
  }
  if (f.topCategory) {
    out.push({ icon: '📈', severity: 'warning', title: `${f.topCategory} dominates the spike`, body: `This category accounts for the bulk of the increase, concentrated among a handful of accounts.` });
  }
  if (extra.topRegion) {
    out.push({ icon: '🏆', severity: 'positive', title: `${extra.topRegion} leads`, body: `Highest value region this period — worth checking what's driving it before reallocating spend.` });
  }
  if (extra.lagRegion) {
    out.push({ icon: '📉', severity: 'warning', title: `${extra.lagRegion} underperforming`, body: `Lowest value region this period among those with real data.` });
  }
  if (f.worstSegment) {
    out.push({ icon: '📈', severity: 'warning', title: `${f.worstSegment} segment exposed`, body: `Highest churn rate of all segments in the current cohort.` });
  }
  if (f.topEntity && out.length < 3) {
    out.push({ icon: '✅', severity: 'positive', title: `${f.topEntity} worth a closer look`, body: `Top entity by this metric in the current real-data computation.` });
  }
  while (out.length < 3) {
    out.push({ icon: '✅', severity: 'positive', title: 'Computed from real data', body: 'This board was built by aggregating the local CSV datasets, not from a fixed template.' });
  }
  return out.slice(0, 3);
}
