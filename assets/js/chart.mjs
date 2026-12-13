// The pressure chart as an SVG string. Shared by the build and the browser.
// Colours come from CSS classes (see style.css), so it follows light and dark mode.
import { at, swings, UNITS, HOUR } from './pressure.mjs';

const W = 720;
const H = 260;
const PAD = { l: 66, r: 14, t: 18, b: 38 };

function niceStep(span, unit) {
  const raw = span / 4;
  const base = UNITS[unit]?.step ?? 0.1;
  const steps = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].map((m) => m * base);
  return steps.find((s) => s >= raw) ?? steps[steps.length - 1];
}

function localParts(t, tz) {
  const d = new Date(t * 1000);
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23', weekday: 'short' });
  const parts = Object.fromEntries(f.formatToParts(d).map((p) => [p.type, p.value]));
  return { hour: Number(parts.hour), weekday: parts.weekday };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * points: relay series; from/to: seconds; unit: key of UNITS; tz: IANA zone; size: swing hPa.
 */
export function chartSvg(points, { from, to, now = from, unit = 'hPa', tz = 'UTC', size = 6, title = 'Pressure chart' }) {
  const u = UNITS[unit] ?? UNITS.hPa;
  const xs = [];
  for (let t = Math.ceil(from / HOUR) * HOUR; t <= to; t += HOUR) {
    const v = at(points, t);
    if (v != null) xs.push([t, u.from(v)]);
  }
  if (xs.length < 2) return '';
  let lo = Math.min(...xs.map((p) => p[1]));
  let hi = Math.max(...xs.map((p) => p[1]));
  const minSpan = u.from(1016) - u.from(1008); // never zoom past an 8 hPa window
  if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
  const step = niceStep(hi - lo, unit);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const x = (t) => PAD.l + ((t - from) / (to - from)) * (W - PAD.l - PAD.r);
  const y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const out = [];
  out.push(`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">`);
  // horizontal grid + labels
  for (let v = lo; v <= hi + step / 2; v += step) {
    const yy = y(v).toFixed(1);
    out.push(`<line class="grid" x1="${PAD.l}" x2="${W - PAD.r}" y1="${yy}" y2="${yy}"/>`);
    out.push(`<text class="axis" x="${PAD.l - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v.toFixed(unit === 'inHg' ? 2 : unit === 'kPa' ? 1 : 0)}</text>`);
  }
  // local midnights + day names
  for (let t = Math.ceil(from / HOUR) * HOUR; t <= to; t += HOUR) {
    const p = localParts(t, tz);
    if (p.hour === 0) {
      const xx = x(t).toFixed(1);
      out.push(`<line class="day" x1="${xx}" x2="${xx}" y1="${PAD.t}" y2="${H - PAD.b}"/>`);
    }
    if (p.hour === 12) out.push(`<text class="axis" x="${x(t).toFixed(1)}" y="${H - 8}" text-anchor="middle">${p.weekday}</text>`);
  }
  // swing bands
  for (const s of swings(points, size, from)) {
    const a = Math.max(s.start, from);
    const b = Math.min(s.end, to);
    if (b <= a) continue;
    out.push(`<rect class="${s.delta < 0 ? 'band-fall' : 'band-rise'}" x="${x(a).toFixed(1)}" y="${PAD.t}" width="${(x(b) - x(a)).toFixed(1)}" height="${H - PAD.t - PAD.b}"/>`);
  }
  const line = xs.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  out.push(`<path class="area" d="${line}L${x(xs[xs.length - 1][0]).toFixed(1)},${H - PAD.b}L${x(xs[0][0]).toFixed(1)},${H - PAD.b}Z"/>`);
  out.push(`<path class="line" d="${line}"/>`);
  const nv = at(points, now);
  if (nv != null && now >= from && now <= to) {
    if (now > from) out.push(`<rect class="past" x="${PAD.l}" y="${PAD.t}" width="${(x(now) - PAD.l).toFixed(1)}" height="${H - PAD.t - PAD.b}"/>`);
    out.push(`<line class="now" x1="${x(now).toFixed(1)}" x2="${x(now).toFixed(1)}" y1="${PAD.t}" y2="${H - PAD.b}"/>`);
    out.push(`<circle class="dot" cx="${x(now).toFixed(1)}" cy="${y(u.from(nv)).toFixed(1)}" r="5"/>`);
  }
  out.push('</svg>');
  return out.join('');
}
