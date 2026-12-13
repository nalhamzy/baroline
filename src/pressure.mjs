// Pressure maths shared by the build (Node) and the pages (browser). No imports, no I/O.
// Mirrors the app: lib/domain/series.dart and lib/domain/swings.dart.
// A series is [[unixSeconds, hPaAtSeaLevel], ...] as the relay returns it.

export const HOUR = 3600;

export const UNITS = {
  inHg: { label: 'inHg', from: (h) => h * 0.0295299830714, digits: 2, step: 0.01 },
  hPa: { label: 'hPa', from: (h) => h, digits: 1, step: 0.1 },
  mb: { label: 'mb', from: (h) => h, digits: 1, step: 0.1 },
  mmHg: { label: 'mmHg', from: (h) => h * 0.750061683, digits: 1, step: 0.1 },
  kPa: { label: 'kPa', from: (h) => h / 10, digits: 2, step: 0.01 },
};

export function fmt(hpa, unit, signed = false) {
  const u = UNITS[unit] ?? UNITS.hPa;
  const v = u.from(hpa);
  const s = Math.abs(v).toFixed(u.digits);
  if (!signed) return s;
  if (Number(s) === 0) return s;
  return (v < 0 ? '−' : '+') + s;
}

export function sorted(points) {
  return (points ?? [])
    .filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    .slice()
    .sort((a, b) => a[0] - b[0]);
}

/** Value at time t (seconds), straight line between points; null outside or in a gap over 7 h. */
export function at(points, t) {
  if (!points.length || t < points[0][0] || t > points[points.length - 1][0]) return null;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] < t) lo = mid + 1;
    else hi = mid;
  }
  const b = points[lo];
  if (b[0] === t) return b[1];
  const a = points[lo - 1];
  const gap = b[0] - a[0];
  if (gap > 7 * HOUR) return null;
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / gap;
}

/** Change from t to t + hours (negative hours look back). */
export function change(points, t, hours) {
  const a = at(points, t);
  const b = at(points, t + hours * HOUR);
  return a == null || b == null ? null : hours >= 0 ? b - a : a - b;
}

/** Steady under 0.5 hPa in 3 hours, as in the app. */
export function trendWord(delta) {
  if (delta == null) return null;
  if (Math.abs(delta) < 0.5) return 'steady';
  return delta < 0 ? 'falling' : 'rising';
}

/** Stretches where pressure moves at least `size` hPa within 12 hours (app: findSwings). */
export function swings(points, size = 6, from = null) {
  if (!points.length) return [];
  const W = 12;
  const first = points[0][0];
  const begin = Math.ceil(first / HOUR) * HOUR;
  const end = points[points.length - 1][0];
  const values = [];
  for (let t = begin; t <= end; t += HOUR) values.push(at(points, t));
  const time = (i) => begin + i * HOUR;
  const move = (i) => {
    if (i + W >= values.length) return null;
    const a = values[i];
    const b = values[i + W];
    return a == null || b == null ? null : b - a;
  };
  const out = [];
  let i = 0;
  while (i < values.length) {
    const m = move(i);
    if (m == null || Math.abs(m) < size) { i++; continue; }
    const down = m < 0;
    let last = i;
    for (;;) {
      const n = move(last + 1);
      if (n == null || Math.abs(n) < size || (n < 0) !== down) break;
      last++;
    }
    const hi = last + W;
    let a = i;
    for (let k = i; k <= i + W && k <= hi; k++) {
      const v = values[k];
      if (v == null) continue;
      if (down ? v >= values[a] : v <= values[a]) a = k;
    }
    let b = hi;
    for (let k = hi; k > a && k >= last; k--) {
      const v = values[k];
      if (v == null) continue;
      if (down ? v <= values[b] : v >= values[b]) b = k;
    }
    if (b > a) {
      const delta = values[b] - values[a];
      if (Math.abs(delta) >= size) out.push({ start: time(a), end: time(b), delta });
    }
    i = b > last ? b : last + 1;
  }
  return from == null ? out : out.filter((s) => s.end > from);
}

/** Lowest and highest value in [from, to]. */
export function range(points, from, to) {
  let lo = null;
  let hi = null;
  for (let t = Math.ceil(from / HOUR) * HOUR; t <= to; t += HOUR) {
    const v = at(points, t);
    if (v == null) continue;
    if (!lo || v < lo.v) lo = { t, v };
    if (!hi || v > hi.v) hi = { t, v };
  }
  return { lo, hi };
}

/** Station pressure (what a barometer at that height reads), standard atmosphere. */
export function stationHpa(seaLevelHpa, metres) {
  return seaLevelHpa * Math.pow(1 - 2.25577e-5 * metres, 5.25588);
}

/**
 * Keeps the past: merges an older series (history) with a newer forecast.
 * Newer values win where both have a time. Returns points from `keepFrom` on.
 */
export function mergeHistory(history, fresh, keepFrom) {
  const map = new Map();
  for (const [t, v] of sorted(history)) if (t >= keepFrom) map.set(t, v);
  for (const [t, v] of sorted(fresh)) if (t >= keepFrom) map.set(t, v);
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

/** Plain-language word for a sea-level value, using the usual weather bands. */
export function band(hpa) {
  if (hpa == null) return null;
  if (hpa < 1000) return 'low';
  if (hpa < 1009) return 'below average';
  if (hpa <= 1022) return 'about average';
  if (hpa <= 1030) return 'high';
  return 'very high';
}

/** Everything a page shows, computed for `now` (seconds). */
export function summary(points, now, size = 6) {
  const p = sorted(points);
  const nowT = Math.min(Math.max(now, p.length ? p[0][0] : now), p.length ? p[p.length - 1][0] : now);
  const value = at(p, nowT);
  const next3 = change(p, nowT, 3);
  const next24 = change(p, nowT, 24);
  const upcoming = swings(p, size, nowT).filter((s) => s.start < nowT + 72 * HOUR);
  const small = swings(p, 4, nowT).filter((s) => s.start < nowT + 48 * HOUR);
  const r48 = range(p, nowT, nowT + 48 * HOUR);
  const past3 = change(p, nowT, -3);
  const since24 = change(p, nowT, -24); // null until 24 h of history exist
  const first = p.length ? p[0][0] : nowT;
  return {
    now: nowT, value, next3, past3, since24, trend: trendWord(past3 ?? next3), trendFromPast: past3 != null,
    next24, upcoming, small, lo48: r48.lo, hi48: r48.hi, band: band(value),
    from: Math.max(first, nowT - 24 * HOUR),
  };
}
