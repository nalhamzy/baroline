// The live block of a city page as HTML. Pure: used by the build (snapshot) and the browser (live).
import { summary, fmt, at, HOUR, UNITS, stationHpa, trendWord } from './pressure.mjs';
import { chartSvg } from './chart.mjs';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function when(t, tz, withDay = true) {
  const o = { timeZone: tz, hour: 'numeric', minute: undefined };
  if (withDay) o.weekday = 'short';
  return new Intl.DateTimeFormat('en-US', o).format(new Date(t * 1000));
}

export function clock(t, tz) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', weekday: 'short' }).format(new Date(t * 1000));
}

/** "1016.2 hPa" or "30.01 inHg"; second unit in brackets. */
export function both(hpa, unit, signed = false) {
  const other = unit === 'inHg' ? 'hPa' : 'inHg';
  return `${fmt(hpa, unit, signed)} ${UNITS[unit].label} <span class="alt">(${fmt(hpa, other, signed)} ${UNITS[other].label})</span>`;
}

const ALSO = { inHg: ['hPa', 'mmHg'], hPa: ['inHg', 'mmHg'], mb: ['inHg', 'mmHg'], kPa: ['hPa', 'inHg'], mmHg: ['hPa', 'inHg'] };

const arrow = (w) => (w === 'falling' ? '↓' : w === 'rising' ? '↑' : '→');

export function changeSentence(s, now, tz, unit, size) {
  const sw = s.upcoming[0];
  if (!sw) return `No rise or fall of ${size} hPa or more in the next three days.`;
  const kind = sw.delta < 0 ? 'fall' : 'rise';
  const amount = both(Math.abs(sw.delta), unit);
  if (sw.start <= now) return `A ${kind} is under way: ${amount} in all, until ${when(sw.end, tz)}.`;
  return `Next ${kind}: ${amount}, from ${when(sw.start, tz)} to ${when(sw.end, tz)}.`;
}

/** The whole live block. points = relay series; now = seconds. */
export function liveHtml(points, now, { tz, unit = 'hPa', size = 6, place = '', elevation = null }) {
  const s = summary(points, now, size);
  if (s.value == null) {
    return `<p class="mute">The forecast for ${esc(place)} could not be loaded. Try again in a minute.</p>`;
  }
  const t = s.trend;
  const rows = [];
  const start = Math.ceil(s.from / (3 * HOUR)) * 3 * HOUR;
  for (let k = start; k <= s.now + 48 * HOUR; k += 3 * HOUR) {
    const v = at(points, k);
    const d = at(points, k - 3 * HOUR) != null && v != null ? v - at(points, k - 3 * HOUR) : null;
    if (v == null) continue;
    const w = d == null ? '' : Math.abs(d) < 0.5 ? 'steady' : d < 0 ? 'falling' : 'rising';
    rows.push(
      `<tr${k <= s.now ? ' class="was"' : ''}><td>${esc(when(k, tz))}</td><td class="num">${fmt(v, unit)}</td><td class="num">${fmt(v, unit === 'inHg' ? 'hPa' : 'inHg')}</td><td class="${w}">${d == null ? '' : `${arrow(w)} ${fmt(d, unit, true)}`}</td></tr>`,
    );
  }
  const lo = s.lo48;
  const hi = s.hi48;
  return `
<div class="reading">
  <div class="now-val"><span class="big">${fmt(s.value, unit)}</span> <span class="u">${UNITS[unit].label}</span></div>
  <div class="now-alt">${ALSO[unit].map((o) => `${fmt(s.value, o)} ${o === 'hPa' ? 'hPa (mb)' : o}`).join(' · ')} · ${esc(s.band)}</div>
  <div class="trend ${t}"><span class="arr">${arrow(t)}</span> ${t === 'steady' ? 'Steady' : t === 'falling' ? 'Falling' : 'Rising'} — ${fmt((s.trendFromPast ? s.past3 : s.next3) ?? 0, unit, true)} ${UNITS[unit].label} ${s.trendFromPast ? 'in the last' : 'over the next'} 3 hours</div>
  ${s.since24 != null ? `<div class="since">Since this time yesterday: <b class="${trendWord(s.since24)}">${fmt(s.since24, unit, true)} ${UNITS[unit].label}</b></div>` : ''}
  <p class="stamp">Sea-level pressure at ${esc(clock(s.now, tz))} local time.${elevation ? ` At about ${Math.round(elevation * 3.28084 / 10) * 10 >= 1000 ? (Math.round(elevation * 3.28084 / 10) * 10).toLocaleString('en-US') : Math.round(elevation * 3.28084 / 10) * 10} ft, a barometer here reads near ${fmt(stationHpa(s.value, elevation), unit)} ${UNITS[unit].label} (station pressure).` : ''}</p>
</div>
<p class="next">${changeSentence(s, s.now, tz, unit, size)}</p>
<figure class="chart-wrap">
  ${chartSvg(points, { from: s.from, to: s.now + 48 * HOUR, now: s.now, unit, tz, size, title: `Barometric pressure in ${place}: ${s.from < s.now - 3 * HOUR ? 'past 24 hours and ' : ''}next 48 hours` })}
  <figcaption>${s.from < s.now - 3 * HOUR ? 'Past 24 hours (grey) and next' : 'Next'} 48 hours. Shaded: a rise (green) or fall (orange) of ${size} hPa or more within 12 hours.${lo && hi ? ` Range: ${fmt(lo.v, unit)} to ${fmt(hi.v, unit)} ${UNITS[unit].label}.` : ''}</figcaption>
</figure>
<details class="hourly"><summary>Hour by hour, every 3 hours${s.from < s.now - 3 * HOUR ? ' (past 24 and next 48)' : ' (next 48)'}</summary>
<table><thead><tr><th>Time</th><th>${UNITS[unit].label}</th><th>${unit === 'inHg' ? 'hPa' : 'inHg'}</th><th>3-hour change</th></tr></thead><tbody>${rows.join('')}</tbody></table>
</details>`;
}

/** One-line text for meta descriptions and summaries. */
export function plainLine(points, now, { tz, unit = 'hPa', size = 6 }) {
  const s = summary(points, now, size);
  if (s.value == null) return '';
  const sw = s.upcoming[0];
  const next = sw
    ? `${sw.delta < 0 ? 'Next fall' : 'Next rise'} ${fmt(Math.abs(sw.delta), unit)} ${UNITS[unit].label} from ${when(Math.max(sw.start, s.now), tz)}.`
    : 'Steady for the next three days.';
  return `${fmt(s.value, unit)} ${UNITS[unit].label} and ${s.trend}. ${next}`;
}
