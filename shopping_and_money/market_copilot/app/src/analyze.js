// Market Copilot: the deterministic analysis of the Technical desk.
// Input: Binance klines (arrays) for 1w, 1d and 4h. Output: facts, trend per timeframe, levels, two scenarios (bearish and
// bullish) with entry, stop, target, and the drawings the app shows. The same candles always give the same result.
function analyze(K, opts) {
  opts = opts || {};
  const tf = opts.timeframe || '1d';
  const conv = a => a.map(r => ({ t: Math.floor(r[0] / 1000), o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] }));
  const W = conv(K.w), D = conv(K.d), H = conv(K.h4);
  const main = tf === '4h' ? H : tf === '1w' ? W : D;
  const r = x => x >= 1000 ? Math.round(x) : x >= 100 ? +x.toFixed(2) : x >= 1 ? +x.toFixed(4) : +x.toFixed(5);
  const ema = (c, n) => { const k = 2 / (n + 1); let e = c[0].c; return c.map(x => (e = x.c * k + e * (1 - k))); };
  const atrOf = c => { let s = 0; for (let i = c.length - 14; i < c.length; i++) s += Math.max(c[i].h - c[i].l, Math.abs(c[i].h - c[i - 1].c), Math.abs(c[i].l - c[i - 1].c)); return s / 14; };
  const rsiOf = c => { let g = 0, l = 0; for (let i = c.length - 14; i < c.length; i++) { const d = c[i].c - c[i - 1].c; d > 0 ? g += d : l -= d; } return 100 - 100 / (1 + g / (l || 1e-9)); };
  const macdOf = c => { const a = ema(c, 12), b = ema(c, 26), m = a.map((x, i) => x - b[i]); const sig = ema(m.map(v => ({ c: v })), 9); return { macd: m.at(-1), signal: sig.at(-1), hist: m.at(-1) - sig.at(-1), histPrev: m.at(-2) - sig.at(-2) }; };
  const swings = (c, N) => { const hi = [], lo = []; for (let i = N; i < c.length - N; i++) { let isH = true, isL = true; for (let j = i - N; j <= i + N; j++) { if (c[j].h > c[i].h) isH = false; if (c[j].l < c[i].l) isL = false; } if (isH) hi.push(i); if (isL) lo.push(i); } return { hi, lo }; };
  function trend(c) {
    const e50 = ema(c, 50), e200 = ema(c, Math.min(200, c.length - 1)), last = c.at(-1).c, slope = e50.at(-1) - e50.at(-11);
    const dir = last < e50.at(-1) && e50.at(-1) < e200.at(-1) && slope < 0 ? 'down' : last > e50.at(-1) && e50.at(-1) > e200.at(-1) && slope > 0 ? 'up'
      : last < e50.at(-1) && e50.at(-1) > e200.at(-1) ? 'correction' : last > e50.at(-1) && e50.at(-1) < e200.at(-1) ? 'recovery' : 'range';
    return { dir, ema50: r(e50.at(-1)), ema200: r(e200.at(-1)) };
  }
  const T = { '1w': trend(W), '1d': trend(D), '4h': trend(H) };
  const c = main, last = c.at(-1).c, atr = atrOf(c), rsi = rsiOf(c), macd = macdOf(c), e50 = ema(c, 50);
  const { hi, lo } = swings(c, 3);
  // Zones run from the wick extreme to the candle body.
  const resZ = i => ({ lo: Math.max(c[i].o, c[i].c), hi: c[i].h, t: c[i].t, i });
  const supZ = i => ({ lo: c[i].l, hi: Math.min(c[i].o, c[i].c), t: c[i].t, i });
  const touches = z => c.slice(-120).filter(x => x.h >= z.lo && x.l <= z.hi).length;
  // The nearest resistance above price and support below it, within 4 ATR; the next ones for targets.
  const above = hi.map(resZ).filter(z => z.lo > last).sort((a, b) => a.lo - b.lo);
  const below = lo.map(supZ).filter(z => z.hi < last).sort((a, b) => b.hi - a.hi);
  const near = (z, d) => z && Math.abs((z.lo + z.hi) / 2 - last) <= d * atr;
  const R = above.find(z => near(z, 4)), S = below.find(z => near(z, 4));
  const R2 = R && above.find(z => z.lo > R.hi + atr), S2 = S && below.find(z => z.hi < S.lo - atr);
  const recentLow = Math.min(...c.slice(-30).map(x => x.l)), recentHigh = Math.max(...c.slice(-30).map(x => x.h));
  const agree = dir => ['1w', '1d', '4h'].filter(k => T[k].dir === dir || (dir === 'down' && T[k].dir === 'correction') || (dir === 'up' && T[k].dir === 'recovery')).length;
  // Bearish scenario: sell a rejection of the resistance above; bullish: buy a hold of the support below.
  function scenario(side) {
    const zone = side === 'short' ? R : S;
    if (!zone) return { side, available: false, why: side === 'short' ? 'no resistance within 4 ATR above the price' : 'no support within 4 ATR below the price' };
    const mid = (zone.lo + zone.hi) / 2;
    const stop = side === 'short' ? zone.hi + 0.5 * atr : zone.lo - 0.5 * atr;
    let target = side === 'short' ? (S ? S.hi : recentLow) : (R ? R.lo : recentHigh);
    if (side === 'short' && target >= mid - atr) target = S2 ? S2.hi : mid - 2 * atr;
    if (side === 'long' && target <= mid + atr) target = R2 ? R2.lo : mid + 2 * atr;
    const rr = Math.abs(target - mid) / Math.abs(stop - mid);
    const withTrend = side === 'short' ? T[tf].dir === 'down' || T[tf].dir === 'correction' : T[tf].dir === 'up' || T[tf].dir === 'recovery';
    return { side, available: true, withTrend, timeframesAgree: agree(side === 'short' ? 'down' : 'up'),
      entry: { lo: r(zone.lo), hi: r(zone.hi), touches: touches(zone), since: zone.t }, stop: r(stop), target: r(target), rr: +rr.toFixed(1),
      trigger: side === 'short' ? 'a candle that tests the zone and closes back below it' : 'a candle that tests the zone and closes back above it',
      invalidation: side === 'short' ? `a close above ${r(stop)}` : `a close below ${r(stop)}`,
      distanceAtr: +(Math.abs(mid - last) / atr).toFixed(1) };
  }
  const bear = scenario('short'), bull = scenario('long');
  const lead = T[tf].dir === 'down' || T[tf].dir === 'correction' ? 'short' : T[tf].dir === 'up' || T[tf].dir === 'recovery' ? 'long' : null;
  const facts = [];
  const add = (id, text, value) => facts.push({ id, text, value });
  add('trend', `Trend ${tf}: ${T[tf].dir} (price ${r(last)}, EMA 50 ${T[tf].ema50}, EMA 200 ${T[tf].ema200})`);
  add('trend_htf', `Trend 1w: ${T['1w'].dir}; 1d: ${T['1d'].dir}; 4h: ${T['4h'].dir}`);
  add('rsi', `RSI 14 on ${tf}: ${rsi.toFixed(1)}${rsi < 30 ? ' (oversold)' : rsi > 70 ? ' (overbought)' : ''}`, +rsi.toFixed(1));
  add('macd', `MACD histogram ${macd.hist > 0 ? 'positive' : 'negative'} and ${Math.abs(macd.hist) > Math.abs(macd.histPrev) ? 'growing' : 'shrinking'}`);
  add('atr', `Average range (ATR 14): ${r(atr)} (${(atr / last * 100).toFixed(1)}% of price)`, r(atr));
  if (R) add('resistance', `Resistance ${r(R.lo)}–${r(R.hi)}, touched ${touches(R)} times in 120 candles`);
  if (S) add('support', `Support ${r(S.lo)}–${r(S.hi)}, touched ${touches(S)} times in 120 candles`);
  const lc = c.at(-1), body = Math.abs(lc.c - lc.o), range = lc.h - lc.l;
  if (body < 0.1 * range) add('candle', 'Last candle: doji (indecision)');
  else if (Math.min(lc.o, lc.c) - lc.l > 2 * body) add('candle', 'Last candle: long lower wick (buyers defended the low)');
  else if (lc.h - Math.max(lc.o, lc.c) > 2 * body) add('candle', 'Last candle: long upper wick (sellers rejected the high)');
  const drawings = [];
  if (R) drawings.push({ id: 'res', kind: 'zone', by: 'Market Reader', lo: r(R.lo), hi: r(R.hi), from: R.t, label: 'Resistance', why: facts.find(f => f.id === 'resistance').text });
  if (S) drawings.push({ id: 'sup', kind: 'zone', by: 'Market Reader', lo: r(S.lo), hi: r(S.hi), from: S.t, label: 'Support', why: facts.find(f => f.id === 'support').text });
  drawings.push({ id: 'ema50', kind: 'line', by: 'Market Reader', points: c.slice(-120).map((x, i) => [x.t, r(e50[c.length - 120 + i])]), label: 'EMA 50' });
  for (const sc of [bear, bull]) if (sc.available) drawings.push({ id: 'plan_' + sc.side, kind: 'plan', by: 'Setup Builder', side: sc.side, entry: sc.entry, stop: sc.stop, target: sc.target, from: c.at(-1).t, label: sc.side === 'short' ? 'Short scenario' : 'Long scenario' });
  return { symbol: opts.symbol || '', timeframe: tf, at: new Date(c.at(-1).t * 1000).toISOString(), last: r(last), trend: T, rsi: +rsi.toFixed(1), atr: r(atr),
    lead, scenarios: { short: bear, long: bull }, facts, drawings, candles: c.slice(-120).map(x => [x.t, x.o, x.h, x.l, x.c]) };
}
export { analyze };
