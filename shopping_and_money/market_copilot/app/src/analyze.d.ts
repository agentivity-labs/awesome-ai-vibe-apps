export type Trend = { dir: 'up' | 'down' | 'correction' | 'recovery' | 'range'; ema50: number; ema200: number };
export type Scenario =
  | { side: 'short' | 'long'; available: false; why: string }
  | {
      side: 'short' | 'long'; available: true; withTrend: boolean; timeframesAgree: number;
      entry: { lo: number; hi: number; touches: number; since: number }; stop: number; target: number; rr: number;
      trigger: string; invalidation: string; distanceAtr: number;
    };
export type Drawing =
  | { id: string; kind: 'zone'; by: string; lo: number; hi: number; from: number; label: string; why: string }
  | { id: string; kind: 'line'; by: string; points: [number, number][]; label: string }
  | { id: string; kind: 'plan'; by: string; side: 'short' | 'long'; entry: { lo: number; hi: number }; stop: number; target: number; from: number; label: string };
export type Analysis = {
  symbol: string; timeframe: string; at: string; last: number; trend: Record<'1w' | '1d' | '4h', Trend>; rsi: number; atr: number;
  lead: 'short' | 'long' | null; scenarios: { short: Scenario; long: Scenario };
  facts: { id: string; text: string; value?: number }[]; drawings: Drawing[]; candles: [number, number, number, number, number][];
};
export function analyze(K: { w: unknown[]; d: unknown[]; h4: unknown[] }, opts?: { symbol?: string; timeframe?: string }): Analysis;
