// The plan in plain words, for people who are not analysts. Every number comes from the analysis script; nothing is invented here.
import type { Analysis } from './analyze.js';
import { NAMES, base, fmt } from './market';

/** What a saved plan keeps to be explained again later: the plan and the facts known when it was made. */
export type PlanContext = {
  symbol: string; timeframe: string; side: 'short' | 'long'; last: number; at: string; rsi: number; atr: number;
  trend: Record<'1w' | '1d' | '4h', string>; withTrend: boolean; timeframesAgree: number;
  entry: { lo: number; hi: number; touches: number }; stop: number; target: number; rr: number; distanceAtr: number;
  other?: { lo: number; hi: number }; facts: { id: string; text: string }[];
};

export function contextOf(a: Analysis, side: 'short' | 'long'): PlanContext | null {
  const sc = a.scenarios[side]; if (!sc.available) return null;
  const o = a.drawings.find(d => d.id === (side === 'short' ? 'sup' : 'res'));
  return {
    symbol: a.symbol, timeframe: a.timeframe, side, last: a.last, at: a.at, rsi: a.rsi, atr: a.atr,
    trend: { '1w': a.trend['1w'].dir, '1d': a.trend['1d'].dir, '4h': a.trend['4h'].dir }, withTrend: sc.withTrend, timeframesAgree: sc.timeframesAgree,
    entry: { lo: sc.entry.lo, hi: sc.entry.hi, touches: sc.entry.touches }, stop: sc.stop, target: sc.target, rr: sc.rr, distanceAtr: sc.distanceAtr,
    other: o && o.kind === 'zone' ? { lo: o.lo, hi: o.hi } : undefined, facts: a.facts.map(f => ({ id: f.id, text: f.text })),
  };
}

const TF: Record<string, { name: string; candle: string; period: string }> = {
  '1w': { name: 'weekly', candle: 'one week', period: 'week' }, '1d': { name: 'daily', candle: 'one day', period: 'day' }, '4h': { name: '4-hour', candle: 'four hours', period: '4-hour period' },
};
const MOVE: Record<string, string> = {
  up: 'going up', down: 'going down', correction: 'falling back inside a longer rise', recovery: 'bouncing inside a longer fall', range: 'moving sideways',
};
const pct = (from: number, to: number) => `${Math.abs((to - from) / from * 100).toFixed(1)}%`;

export type Report = { title: string; summary: string; sections: { title: string; points: string[] }[]; words: [string, string][] };

/** The plain-language report of a plan. */
export function report(p: PlanContext): Report {
  const name = NAMES[base(p.symbol)] ?? base(p.symbol), tf = TF[p.timeframe] ?? TF['1d'], short = p.side === 'short';
  const mid = (p.entry.lo + p.entry.hi) / 2, zone = `${fmt(p.entry.lo)}–${fmt(p.entry.hi)}`;
  const fact = (id: string) => p.facts.find(f => f.id === id)?.text ?? '';
  const risk = pct(mid, p.stop), gain = pct(mid, p.target);

  const against = p.withTrend ? '' : ` This is the scenario against the trend: riskier than the copilot's own plan, shown so you can compare.`;
  const title = short ? `${name}: sell only if the price climbs back to ${zone}` : `${name}: buy only if the price dips back to ${zone}`;
  const summary = short
    ? `On the ${tf.name} chart, ${name} is ${MOVE[p.trend[p.timeframe as '1d']] ?? 'moving'}. The copilot does not sell now. It waits for the price to climb back to ${zone}, a level where sellers stepped in before. If a ${tf.name} candle reaches that zone and closes back below it, that is the signal. The idea is wrong above ${fmt(p.stop)}; it aims for ${fmt(p.target)}. For every 1 it risks, it hopes to make ${p.rr}.${against}`
    : `On the ${tf.name} chart, ${name} is ${MOVE[p.trend[p.timeframe as '1d']] ?? 'moving'}. The copilot does not buy now. It waits for the price to dip back to ${zone}, a level where buyers stepped in before. If a ${tf.name} candle reaches that zone and closes back above it, that is the signal. The idea is wrong below ${fmt(p.stop)}; it aims for ${fmt(p.target)}. For every 1 it risks, it hopes to make ${p.rr}.${against}`;

  const chart = [
    `Each candle on this chart is ${tf.candle} of trading. It shows where the price opened, closed, and how high and low it went.`,
    `Weekly: ${MOVE[p.trend['1w']]}. Daily: ${MOVE[p.trend['1d']]}. 4-hour: ${MOVE[p.trend['4h']]}. ${p.timeframesAgree === 3 ? 'All three agree with this plan, which makes the direction more reliable.' : p.timeframesAgree === 0 ? 'None of the three agree with this plan.' : `${p.timeframesAgree} of the 3 agree with this plan.`}`,
    `The price was ${fmt(p.last)} when the plan was made. In a typical ${tf.period}, it moves about ${fmt(p.atr)} (the "average range").`,
  ];
  const why = [
    short
      ? `Between ${zone}, the price turned back down ${p.entry.touches} times in the last 120 candles. Traders remember these levels and sellers tend to show up there again. This is called a resistance.`
      : `Between ${zone}, the price turned back up ${p.entry.touches} times in the last 120 candles. Traders remember these levels and buyers tend to show up there again. This is called a support.`,
    p.other ? `On the other side, ${fmt(p.other.lo)}–${fmt(p.other.hi)} is where the price ${short ? 'found buyers' : 'met sellers'} before: the grey box on the chart.` : '',
  ].filter(Boolean);
  const steps = [
    `Wait. When the plan was made, the price was ${p.distanceAtr} average range${p.distanceAtr === 1 ? '' : 's'} away from the zone. Nothing happens until it gets there.`,
    short ? `The signal: a ${tf.name} candle goes into ${zone} and closes back below it. That shows sellers pushed the price away again.`
      : `The signal: a ${tf.name} candle goes into ${zone} and closes back above it. That shows buyers pushed the price up again.`,
    short ? `Short means betting on a fall: you sell first and buy back lower. Here it is a paper trade, nothing is bought or sold.`
      : `Long means betting on a rise: you buy, and sell higher. Here it is a paper trade, nothing is bought or sold.`,
    `The stop, ${fmt(p.stop)} (about ${risk} away): past this price the idea is wrong. You leave with a small loss you knew in advance.`,
    `The target, ${fmt(p.target)} (about ${gain} away): where the plan takes its gain, ${short ? 'just above the next support' : 'just below the next resistance'}.`,
    `Reward / risk ${p.rr}: for every 1 the plan can lose, it can make ${p.rr}. Many traders skip plans under 1.5, because a few losses would erase the wins.`,
  ];
  const wrong = [
    !p.withTrend ? `This plan goes against the ${tf.name} trend. Those plans fail more often.` : '',
    p.withTrend && p.timeframesAgree < 3 ? `Not every timeframe agrees (${p.timeframesAgree} of 3).` : '',
    short && p.rsi < 30 ? `The RSI is ${p.rsi}: the price has fallen fast ("oversold"). It often bounces before falling again, which is why the plan waits for a rise into the zone.` : '',
    !short && p.rsi > 70 ? `The RSI is ${p.rsi}: the price has risen fast ("overbought"). It often dips before rising again, which is why the plan waits for a dip into the zone.` : '',
    short && /positive/.test(fact('macd')) ? 'The MACD is positive: the fall is slowing down for now.' : '',
    !short && /negative/.test(fact('macd')) ? 'The MACD is negative: the rise is slowing down for now.' : '',
    short && /lower wick/.test(fact('candle')) ? 'The last candle has a long lower tail: buyers defended the low.' : '',
    !short && /upper wick/.test(fact('candle')) ? 'The last candle has a long upper tail: sellers pushed back the high.' : '',
    p.distanceAtr > 2 ? `The zone is far from the price. It may never be reached: then the plan simply expires after 30 candles, with no trade.` : '',
    'No method wins every time. The stop is there for the times it does not.',
  ].filter(Boolean);
  const change = [
    short ? `A ${tf.name} close above ${fmt(p.stop)}: the sellers lost, the plan is cancelled.` : `A ${tf.name} close below ${fmt(p.stop)}: the buyers lost, the plan is cancelled.`,
    p.withTrend ? `The ${tf.name} trend turning ${short ? 'up' : 'down'}: the copilot would then look at the ${short ? 'bullish' : 'bearish'} scenario instead.`
      : `The ${tf.name} trend turning ${short ? 'down' : 'up'}: only then would this scenario go with the trend and become the copilot's own plan.`,
  ];
  return {
    title, summary,
    sections: [
      { title: 'What the chart says', points: chart },
      { title: 'Why this zone', points: why },
      { title: 'The plan, step by step', points: steps },
      { title: 'What could go wrong', points: wrong },
      { title: 'What would change the view', points: change },
    ],
    words: [
      ['Candle', `One period of trading (${tf.candle} here): open, close, high and low.`],
      ['Trend', 'The general direction. The app compares the price with its 50- and 200-candle averages (EMA).'],
      [short ? 'Resistance' : 'Support', short ? 'A price where sellers stepped in several times.' : 'A price where buyers stepped in several times.'],
      ['Stop', 'The price where you admit the idea was wrong and leave.'],
      ['Target', 'The price where you take the gain.'],
      ['R', `What the stop risks. "+${p.rr} R" means a gain of ${p.rr} times that risk.`],
      ['RSI', 'Speed of the recent moves, from 0 to 100. Under 30: fell fast. Over 70: rose fast.'],
      ['MACD', 'Whether the move is speeding up or slowing down.'],
    ],
  };
}

/** One line for a card or a table row. */
export const oneLine = (p: PlanContext) => report(p).title;
