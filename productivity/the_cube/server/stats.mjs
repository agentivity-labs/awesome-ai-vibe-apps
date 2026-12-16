export function sum(arr, f) {
  return arr.reduce((s, x) => s + (f ? f(x) : x), 0);
}
export function mean(arr, f) {
  return arr.length ? sum(arr, f) / arr.length : 0;
}
export function groupBy(arr, keyFn) {
  const map = new Map();
  for (const item of arr) {
    const k = keyFn(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  }
  return map;
}
export function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}
export function pctDelta(current, previous) {
  if (!previous) return 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

/** Buckets a list of date-stamped events into N consecutive weekly counts ending at `today`. */
export function weeklyCounts(items, dateFn, today, weeks = 12) {
  const out = new Array(weeks).fill(0);
  for (const item of items) {
    const d = dateFn(item);
    if (!d) continue;
    const daysAgo = daysBetween(d, today);
    const weekIdx = weeks - 1 - Math.floor(daysAgo / 7);
    if (weekIdx >= 0 && weekIdx < weeks) out[weekIdx]++;
  }
  return out;
}

/** Daily counts for the last N days ending at `today` (inclusive). */
export function dailyCounts(items, dateFn, today, days = 14) {
  const out = new Array(days).fill(0);
  for (const item of items) {
    const d = dateFn(item);
    if (!d) continue;
    const daysAgo = daysBetween(d, today);
    const idx = days - 1 - daysAgo;
    if (idx >= 0 && idx < days) out[idx]++;
  }
  return out;
}

/** Simple z-score based spike detection: returns the index of the largest positive outlier. */
export function detectSpike(series) {
  const m = mean(series);
  const variance = mean(series, (v) => (v - m) ** 2);
  const sd = Math.sqrt(variance) || 1;
  let bestIdx = 0;
  let bestZ = -Infinity;
  series.forEach((v, i) => {
    const z = (v - m) / sd;
    if (z > bestZ) {
      bestZ = z;
      bestIdx = i;
    }
  });
  const baseline = mean(series.filter((_, i) => i !== bestIdx));
  return { index: bestIdx, baseline, peak: series[bestIdx], z: bestZ };
}
