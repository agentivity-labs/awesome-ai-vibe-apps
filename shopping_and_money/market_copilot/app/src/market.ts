// Live market data from the public Binance API (no key) and the fixed analysis script.
import { analyze, type Analysis } from './analyze.js';

export type Kline = [number, string, string, string, string, string, ...unknown[]];
export type Candle = { t: number; o: number; h: number; l: number; c: number };

const API = 'https://api.binance.com/api/v3';
export const WATCHLIST = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'LINKUSDT', 'BNBUSDT'];
export const NAMES: Record<string, string> = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', LINK: 'Chainlink', BNB: 'BNB' };
export const base = (s: string) => s.replace(/USDT$/, '');

export async function klines(symbol: string, interval: string, limit = 300, startTime?: number): Promise<Kline[]> {
  const q = new URLSearchParams({ symbol, interval, limit: String(limit) });
  if (startTime) q.set('startTime', String(startTime * 1000));
  const r = await fetch(`${API}/klines?${q}`);
  if (!r.ok) throw new Error(`Binance answered ${r.status} for ${symbol}`);
  return r.json();
}
export const toCandles = (k: Kline[]): Candle[] => k.map(r => ({ t: Math.floor(r[0] / 1000), o: +r[1], h: +r[2], l: +r[3], c: +r[4] }));

export async function analyzeSymbol(symbol: string, timeframe = '1d'): Promise<Analysis> {
  const [w, d, h4] = await Promise.all([klines(symbol, '1w'), klines(symbol, '1d'), klines(symbol, '4h')]);
  return analyze({ w, d, h4 }, { symbol, timeframe });
}

// Analysis as it would have been made at a past time: only the candles known then.
export function analyzeAt(all: { w: Kline[]; d: Kline[]; h4: Kline[] }, endMs: number, symbol: string, timeframe = '1d'): Analysis {
  return analyze({ w: all.w.filter(x => x[0] <= endMs), d: all.d.filter(x => x[0] <= endMs), h4: all.h4.filter(x => x[0] <= endMs) }, { symbol, timeframe });
}

export const fmt = (v: number) => (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(2) : v >= 1 ? v.toFixed(4) : v.toFixed(5));
export const tfSeconds: Record<string, number> = { '4h': 14400, '1d': 86400, '1w': 604800 };

export type Ticker = { symbol: string; last: number; changePct: number };
export async function tickers(symbols: string[]): Promise<Record<string, Ticker>> {
  const r = await fetch(`${API}/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(symbols))}`);
  if (!r.ok) throw new Error(`Binance answered ${r.status}`);
  const out: Record<string, Ticker> = {};
  for (const t of await r.json()) out[t.symbol] = { symbol: t.symbol, last: +t.lastPrice, changePct: +t.priceChangePercent };
  return out;
}
