export type Sense = 'good' | 'bad';
export type Severity = 'critical' | 'warning' | 'positive';

export interface Kpi {
  label: string;
  value: string;
  delta?: string;
  sense: Sense;
  icon?: string;
  progress?: number;
  barColor?: string;
  sub?: string;
}

export interface Insight {
  icon: string;
  severity: Severity;
  title: string;
  body: string;
}

export interface TableColumn {
  key: string;
  header: string;
}

export interface TableRow {
  cells: Record<string, string>;
  trend?: number[];
  trendColor?: string;
}

/** A richer chart the Board Designer may add when the numbers fit it: one or two per board, right under the KPIs. */
export interface RadarFeature {
  kind: 'radar';
  title: string;
  tag: string;
  /** 3 to 8 measures, all on the same scale (0 to scaleMax), e.g. rates in % or an index where the best is 100. */
  axes: string[];
  scaleMax: number;
  unit?: string;
  /** 1 to 3 entities; values follow the order of axes. */
  series: { label: string; values: number[] }[];
}
export interface HeatmapFeature {
  kind: 'heatmap';
  title: string;
  tag: string;
  rows: string[];
  columns: string[];
  /** values[row][column]; null for a cell without data. */
  values: (number | null)[][];
  unit?: string;
}
export interface WaterfallFeature {
  kind: 'waterfall';
  title: string;
  tag: string;
  unit?: string;
  start: { label: string; value: number };
  /** Signed changes, in order; start plus all steps equals end. */
  steps: { label: string; value: number }[];
  end: { label: string; value: number };
}
export interface StackedFeature {
  kind: 'stacked';
  title: string;
  tag: string;
  unit?: string;
  /** The bars, e.g. months. */
  categories: string[];
  /** 2 to 5 parts; values follow the order of categories. */
  series: { label: string; values: number[] }[];
  /** Show each bar as 100% (the split), instead of the totals. */
  percent?: boolean;
}
export type Feature = RadarFeature | HeatmapFeature | WaterfallFeature | StackedFeature;

export interface TrendBoardData {
  layout: 'trend';
  features?: Feature[];
  kpis: Kpi[];
  lineChart: { data: number[]; min: number; max: number; title: string; tag: string };
  donut: { segments: { label: string; value: number; color: string }[]; centerLabel: string; centerValue: string; title: string; tag: string };
  bars: { title: string; tag: string; items: { label: string; value: number }[]; max: number; unit?: string };
  table: { title: string; tag: string; columns: TableColumn[]; rows: TableRow[] };
  insights: Insight[];
}

export interface ComparisonBoardData {
  layout: 'comparison';
  features?: Feature[];
  kpis: Kpi[];
  bars: { title: string; tag: string; items: { label: string; value: number }[]; max: number; unit?: string };
  ranking: { title: string; tag: string; items: { label: string; value: number; highlight?: boolean }[] };
  table: { title: string; tag: string; columns: TableColumn[]; rows: TableRow[] };
  insights: Insight[];
}

export interface AnomalyBoardData {
  layout: 'anomaly';
  features?: Feature[];
  banner: { title: string; tag: string; body: string };
  kpis: Kpi[];
  chart: { data: number[]; anomalyIndex: number; min: number; max: number; title: string; tag: string };
  table: { title: string; tag: string; columns: TableColumn[]; rows: TableRow[] };
  insights: Insight[];
}

export type BoardData = TrendBoardData | ComparisonBoardData | AnomalyBoardData;
