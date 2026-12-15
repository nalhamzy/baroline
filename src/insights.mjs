// Numbers for the guide pages, from the same run's city series (past hours kept in .history + the fresh
// forecast). Pure: no I/O. Past hours are MET Norway forecasts as fetched by earlier runs, not station readings.
import { at, change, swings, HOUR } from './pressure.mjs';

/** Biggest fall within any `hours`-long stretch that starts and ends in [from, to]. Null if none. */
export function biggestFall(points, from, to, hours = 24) {
  let best = null;
  for (let t = Math.ceil(from / HOUR) * HOUR; t + hours * HOUR <= to; t += HOUR) {
    const a = at(points, t);
    const b = at(points, t + hours * HOUR);
    if (a == null || b == null) continue;
    if (!best || b - a < best.delta) best = { start: t, end: t + hours * HOUR, delta: b - a };
  }
  return best && best.delta < 0 ? best : null;
}

const median = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * series: Map slug -> points. cities: the cities built. now: seconds.
 * Window: up to `back` hours of kept history before now, and `ahead` hours of forecast.
 */
export function weekStats(series, cities, now, { back = 7 * 24, ahead = 48 } = {}) {
  const to = now + ahead * HOUR;
  const falls = [];
  let from = null;
  let big6 = 0;
  let big9 = 0;
  const lowBand = []; // 1003 to 1007 hPa now (Okuma et al. 2015)
  const fall5 = []; // falls 5 hPa or more in the next 24 hours (Kimoto et al. 2011)
  let withNow = 0;
  let n = 0;
  for (const c of cities) {
    const p = series.get(c.slug);
    if (!p || p.length < 24) continue;
    const start = Math.max(now - back * HOUR, Math.ceil(p[0][0] / HOUR) * HOUR);
    if (p[p.length - 1][0] < now + 24 * HOUR) continue; // no usable forecast
    n++;
    from = from == null ? start : Math.min(from, start);
    const f = biggestFall(p, start, to, 24);
    if (f) falls.push({ c, ...f });
    const sw = swings(p, 6, start).filter((s) => s.delta < 0 && s.start < to);
    if (sw.length) big6++;
    if (sw.some((s) => s.delta <= -9)) big9++;
    const v = at(p, now);
    if (v != null) {
      withNow++;
      if (v >= 1003 && v < 1007) lowBand.push({ c, v });
    }
    const d = change(p, now, 24);
    if (d != null && d <= -5) fall5.push({ c, d });
  }
  falls.sort((a, b) => a.delta - b.delta);
  fall5.sort((a, b) => a.d - b.d);
  lowBand.sort((a, b) => a.v - b.v);
  return {
    now, from, to, n, cities: withNow,
    falls, big6, big9, median: median(falls.map((f) => f.delta)), lowBand, fall5,
    example: falls[0] ? { c: falls[0].c, points: series.get(falls[0].c.slug), fall: falls[0] } : null,
  };
}
