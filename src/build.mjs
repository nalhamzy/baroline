// Builds the site into dist/. Usage: node src/build.mjs [--offline] [--only=denver-co,london-uk]
// --offline: no relay calls (pages load the numbers in the browser only). Used by tests.
// History: forecasts from earlier runs are kept in HISTORY_DIR (default .history/, cached by the
// GitHub workflow), so pages can show the past 24 hours and "since yesterday".
import { mkdir, writeFile, readFile, copyFile, rm, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITIES, nearby, slugify } from './cities.mjs';
import { RELAY, SIZE_HPA, SITE_URL } from './config.mjs';
import { liveHtml, esc, when } from './view.mjs';
import { page, href, url, appCta, breadcrumbs, crumbsHtml } from './layout.mjs';
import { HOUR, sorted, mergeHistory, summary, fmt, UNITS } from './pressure.mjs';
import { GUIDES } from './guides.mjs';
import { weekStats } from './insights.mjs';
import { homePage, FEATURED, citiesPage, appPage, guidesIndex, privacyPage, supportPage, notFoundPage, regionOf } from './pages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const HISTORY = process.env.HISTORY_DIR || join(ROOT, '.history');
const args = process.argv.slice(2);
const OFFLINE = args.includes('--offline');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchSeries(c) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${RELAY}/v1/pressure?lat=${c.lat}&lon=${c.lon}`, { signal: AbortSignal.timeout(20000) });
      if (res.ok) return sorted((await res.json()).points);
      if (res.status === 429 || res.status === 503) await sleep(65000);
    } catch {
      await sleep(3000 * attempt);
    }
  }
  return null;
}

async function readHistory(slug) {
  try { return JSON.parse(await readFile(join(HISTORY, `${slug}.json`), 'utf8')); } catch { return []; }
}

async function out(path, html) {
  const file = join(DIST, path.endsWith('/') || path === '' ? join(path, 'index.html') : path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

const shownUnit = (c) => (c.unit === 'mb' ? 'hPa' : c.unit);
const unitWords = (c) => (c.unit === 'inHg' ? 'inHg, hPa' : c.unit === 'kPa' ? 'kPa, hPa' : 'hPa / mb');

function cityTitle(c) {
  const what = c.air ? 'Air Pressure' : 'Barometric Pressure';
  const t = `${what} Today in ${c.label} (${unitWords(c)})`;
  return t.length <= 60 ? t : `${what} Today in ${c.label}`;
}

function cityPage(c, points, now) {
  const near = nearby(c, 6);
  const path = `barometric-pressure/${c.slug}/`;
  const where = c.country === 'US' ? `${c.name}, ${c.regionName}` : c.label;
  const word = c.air ? 'air pressure' : 'barometric pressure';
  const Word = word[0].toUpperCase() + word.slice(1);
  const title = cityTitle(c);
  const about = (place) => `${Word} in ${place} now, in ${unitWords(c).replace(' / ', ' and ')}: rising or falling, change since yesterday, a 48-hour chart and the next big drop.`;
  const description = about(where).length <= 155 ? about(where) : about(c.label);
  const keep = points ? points.filter((p) => p[0] >= now - 25 * HOUR && p[0] <= now + 80 * HOUR) : null;
  const opts = { tz: c.tz, unit: shownUnit(c), size: SIZE_HPA, place: c.label, elevation: c.elevation };
  const live = keep && keep.length > 24 ? liveHtml(keep, now, opts) : '<p class="mute">Loading the forecast…</p>';
  const region = regionOf(c);
  const crumbs = [['Home', ''], ['Cities', 'barometric-pressure/'], [region.name, region.path], [c.label, path]];
  const ft = c.elevation ? Math.round((c.elevation * 3.28084) / 10) * 10 : null;
  const body = `${crumbsHtml(crumbs)}
<h1>${Word} in ${esc(c.label)} today</h1>
<p class="lead">Live ${word} for ${esc(where)}, at sea level: whether it is rising or falling, how it compares with yesterday, and the next rise or fall.</p>
<div class="units" role="group" aria-label="Units">${['inHg', 'hPa', 'kPa', 'mmHg'].map((u) => `<button type="button" data-unit="${u}"${u === shownUnit(c) ? ' aria-pressed="true"' : ''}>${u === 'hPa' ? 'hPa / mb' : u}</button>`).join('')}</div>
<section id="live" data-lat="${c.lat}" data-lon="${c.lon}" data-tz="${c.tz}" data-unit="${shownUnit(c)}" data-place="${esc(c.label)}"${c.elevation ? ` data-elevation="${c.elevation}"` : ''} aria-live="polite">
${live}
</section>
${keep ? `<script type="application/json" id="snap">${JSON.stringify(keep)}</script>` : ''}
<section class="explain">
<h2>Is the pressure high or low in ${esc(c.name)}?</h2>
<p>The average at sea level is 1013.25 hPa (29.92 inHg, 101.3 kPa). Most days fall between about 1000 and 1030 hPa (29.53 to 30.42 inHg). Above about 1022 hPa (30.18 inHg) is high and usually means settled weather; below 1009 hPa (29.80 inHg) is low, with cloud, wind and rain more likely. The change matters more than the number: a fall of 6 hPa (0.18 inHg) or more in 12 hours is a big one. <a href="${href('guides/normal-barometric-pressure/')}">Normal barometric pressure</a> · <a href="${href('guides/how-much-pressure-change/')}">How big is a big change?</a> · <a href="${href('guides/pressure-drop-before-storm/')}">Pressure drop before a storm</a></p>
<h2>Why a barometer in ${esc(c.name)} may read differently</h2>
<p>These are sea-level values, the figure weather reports use so that places at different heights can be compared. ${c.country === 'US' ? 'In the US it is usually given in inches of mercury (inHg); forecasters also use hectopascals (hPa), which equal millibars (mb).' : c.country === 'Canada' ? 'Canadian forecasts give it in kilopascals (kPa); 1 kPa is 10 hPa (millibars).' : 'Here it is usually given in hectopascals (hPa), the same as millibars (mb).'} ${ft ? `${esc(c.name)} sits about ${ft.toLocaleString('en-US')} ft (${c.elevation.toLocaleString('en-US')} m) up, so a barometer or phone sensor here reads well below these numbers unless it is set to sea level.` : 'A barometer at home reads a little lower than this unless it is set to sea level.'} <a href="${href('guides/barometric-pressure-altitude/')}">Sea-level vs station pressure</a></p>
</section>
<section class="near"><h2>Nearby cities</h2><ul class="chips">${near.map((n) => `<li><a href="${href(`barometric-pressure/${n.slug}/`)}">${esc(n.label)}</a></li>`).join('')}</ul>
<p><a href="${href(region.path)}">All of ${esc(region.name)}</a> · <a href="${href('barometric-pressure/map/')}">Where pressure is dropping today</a></p></section>
${appCta('city')}`;
  const jsonld = [
    breadcrumbs(crumbs),
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url: url(path),
      about: { '@type': 'Place', name: where, geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lon } },
    },
  ];
  return { path, html: page({ path, title, description, body, jsonld, current: 'barometric-pressure/', scripts: `<script type="module" src="${href('assets/js/site.js')}"></script>` }) };
}

/** One row of numbers per city, for hub pages and the drops board. */
function rowOf(c, points, now) {
  if (!points) return null;
  const s = summary(points, now, SIZE_HPA);
  if (s.value == null) return null;
  return { c, s };
}

function rowsTable(rows, now, unitPick, note = true) {
  const tr = rows.map(({ c, s }) => {
    const u = unitPick(c);
    const sw = s.upcoming[0];
    const next = sw ? `${sw.delta < 0 ? '↓ Fall' : '↑ Rise'} ${fmt(Math.abs(sw.delta), u)} ${UNITS[u].label} from ${esc(when(Math.max(sw.start, s.now), c.tz))}` : 'Steady';
    return `<tr><td><a href="${href(`barometric-pressure/${c.slug}/`)}">${esc(c.label)}</a></td><td class="num">${fmt(s.value, u)} ${UNITS[u].label}</td><td class="${s.trend}">${s.trend}</td><td class="num">${s.next24 == null ? '' : `${fmt(s.next24, u, true)} ${UNITS[u].label}`}</td><td>${next}</td></tr>`;
  });
  return `<table class="board"><thead><tr><th>City</th><th>Now</th><th>Trend</th><th>Next 24 h</th><th>Next big change</th></tr></thead><tbody>${tr.join('')}</tbody></table>${note ? `
<p class="mute small">Sea-level pressure, as of ${new Date(now * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC. Trend is the last 3 hours. City pages update live.</p>` : ''}`;
}

/** The home page's numbers: how many cities are falling or rising, the big cities, and the biggest falls ahead. */
function homeNow(rows, now) {
  const big = FEATURED.map((slug) => rows.find((r) => r.c.slug === slug)).filter(Boolean);
  if (!big.length) return null;
  const n = (t) => rows.filter((r) => r.s.trend === t).length;
  const falls = rows.filter((r) => r.s.next24 != null && r.s.next24 < 0).sort((a, b) => a.s.next24 - b.s.next24).slice(0, 5);
  return {
    counts: `Of the ${rows.length} cities we track, pressure is falling in ${n('falling')}, rising in ${n('rising')} and steady in ${n('steady')}. Pick a city for its live number and 48-hour chart.`,
    featured: rowsTable(big, now, shownUnit),
    falls: falls.length ? rowsTable(falls, now, shownUnit, false) : '',
  };
}

function regionPage(region, rows, now, cities) {
  const crumbs = [['Home', ''], ['Cities', 'barometric-pressure/'], [region.name, region.path]];
  const air = region.name === 'United Kingdom' || region.name === 'Ireland';
  const word = air ? 'Air Pressure' : 'Barometric Pressure';
  const full = `${word} Today in ${region.name}: All Cities`;
  const title = full.length <= 60 ? full : `${word} Today in ${region.name}`;
  const description = `${word} today across ${region.name}: the reading now in each city, rising or falling, the next 24 hours and the next big drop or rise.`;
  const unitPick = (c) => shownUnit(c);
  const sortedRows = rows.slice().sort((a, b) => a.c.name.localeCompare(b.c.name));
  const body = `${crumbsHtml(crumbs)}<h1>${word.toLowerCase().replace(/^./, (x) => x.toUpperCase())} today in ${esc(region.name)}</h1>
<p class="lead">The pressure now in every ${esc(region.name)} city we cover, which way it is moving, and the next big change. Pick a city for its chart and hourly numbers.</p>
${sortedRows.length ? rowsTable(sortedRows, now, unitPick) : `<ul class="chips">${cities.map((c) => `<li><a href="${href(`barometric-pressure/${c.slug}/`)}">${esc(c.label)}</a></li>`).join('')}</ul>`}
<p><a href="${href('barometric-pressure/map/')}">Where pressure is dropping today</a> · <a href="${href('barometric-pressure/')}">All cities</a></p>
${appCta('default', 'hub')}`;
  return { path: region.path, html: page({ path: region.path, title, description, body, jsonld: [breadcrumbs(crumbs)], current: 'barometric-pressure/' }) };
}

function mapSvg(rows) {
  // Lower 48 only, plain projection; colour by the change over the next 24 hours.
  const us = rows.filter(({ c }) => c.country === 'US' && c.lat < 50 && c.lat > 24 && c.lon > -125);
  const W = 720, H = 400, x = (lon) => ((lon + 125) / 58) * (W - 20) + 10, y = (lat) => ((50 - lat) / 26) * (H - 20) + 10;
  const dots = us
    .filter(({ s }) => s.next24 != null)
    .map(({ c, s }) => {
      const d = s.next24;
      const cls = Math.abs(d) < 2 ? 'm-steady' : d < 0 ? (d <= -6 ? 'm-fall2' : 'm-fall') : d >= 6 ? 'm-rise2' : 'm-rise';
      return `<a href="${href(`barometric-pressure/${c.slug}/`)}"><circle class="${cls}" cx="${x(c.lon).toFixed(1)}" cy="${y(c.lat).toFixed(1)}" r="6"><title>${esc(c.label)}: ${fmt(d, 'inHg', true)} inHg (${fmt(d, 'hPa', true)} hPa) in 24 h</title></circle></a>`;
    });
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="US cities coloured by the pressure change over the next 24 hours">${dots.join('')}</svg>
<p class="legend"><span class="k m-fall2"></span>Falls 6+ hPa <span class="k m-fall"></span>Falls 2–6 <span class="k m-steady"></span>Within 2 <span class="k m-rise"></span>Rises 2–6 <span class="k m-rise2"></span>Rises 6+</p>`;
}

function mapPage(rows, now) {
  const path = 'barometric-pressure/map/';
  const crumbs = [['Home', ''], ['Cities', 'barometric-pressure/'], ['Map', path]];
  const withNext = rows.filter((r) => r.s.next24 != null);
  const falls = withNext.slice().sort((a, b) => a.s.next24 - b.s.next24).slice(0, 15).filter((r) => r.s.next24 < 0);
  const rises = withNext.slice().sort((a, b) => b.s.next24 - a.s.next24).slice(0, 10).filter((r) => r.s.next24 > 0);
  const unitPick = (c) => shownUnit(c);
  const body = `${crumbsHtml(crumbs)}<h1>Where barometric pressure is dropping today</h1>
<p class="lead">US cities coloured by how much the pressure will change over the next 24 hours, and the biggest falls and rises anywhere we cover. Big falls often come before storms; many people also watch them for headaches or joint pain.</p>
${mapSvg(rows)}
<p>How big is a big fall? See <a href="${href('guides/pressure-drop-before-storm/')}">how much pressure drops before a storm</a>, and <a href="${href('guides/what-pressure-causes-migraines/')}">what studies found about pressure and migraines</a>.</p>
<h2>Biggest falls in the next 24 hours</h2>${rowsTable(falls, now, unitPick)}
<h2>Biggest rises in the next 24 hours</h2>${rowsTable(rises, now, unitPick)}
${appCta('default', 'map')}`;
  return {
    path,
    html: page({ path, title: 'Barometric Pressure Map Today: Where Pressure Is Dropping', description: 'Barometric pressure map for today: US cities coloured by the change over the next 24 hours, plus the biggest drops and rises, updated every few hours.', body, jsonld: [breadcrumbs(crumbs)], current: 'barometric-pressure/' }),
  };
}

async function copyDir(from, to) {
  await mkdir(to, { recursive: true });
  for (const e of await readdir(from, { withFileTypes: true })) {
    if (e.isDirectory()) await copyDir(join(from, e.name), join(to, e.name));
    else await copyFile(join(from, e.name), join(to, e.name));
  }
}

async function main() {
  const t0 = Date.now();
  await rm(DIST, { recursive: true, force: true });
  await mkdir(HISTORY, { recursive: true });
  await copyDir(join(ROOT, 'assets'), join(DIST, 'assets'));
  await mkdir(join(DIST, 'assets/js'), { recursive: true });
  for (const f of ['pressure.mjs', 'chart.mjs', 'view.mjs']) await copyFile(join(ROOT, 'src', f), join(DIST, 'assets/js', f));
  await writeFile(join(DIST, '.nojekyll'), '');

  const cities = ONLY.length ? CITIES.filter((c) => ONLY.includes(c.slug)) : CITIES;
  const now = Math.floor(Date.now() / 1000);
  const rows = [];
  const series = new Map(); // slug -> kept history + fresh forecast, for the guide pages' numbers
  let ok = 0;
  const failed = [];
  for (const [i, c] of cities.entries()) {
    let points = null;
    if (!OFFLINE) {
      const fresh = await fetchSeries(c);
      const old = await readHistory(c.slug);
      const hist = mergeHistory(old, fresh ?? [], now - 8 * 24 * HOUR).filter((p) => p[0] <= now + 24 * HOUR);
      if (hist.length) await writeFile(join(HISTORY, `${c.slug}.json`), JSON.stringify(hist));
      const full = mergeHistory(old, fresh ?? [], now - 8 * 24 * HOUR);
      if (full.length) series.set(c.slug, full);
      if (fresh) {
        ok++;
        points = mergeHistory(old.filter((p) => p[0] < fresh[0][0]), fresh, now - 26 * HOUR);
      } else {
        failed.push(c.slug);
        points = hist.length > 24 && hist[hist.length - 1][0] > now + 6 * HOUR ? hist : null; // an older forecast beats none
      }
    }
    const row = rowOf(c, points, now);
    if (row) rows.push(row);
    const p = cityPage(c, points, now);
    await out(p.path, p.html);
    if (!OFFLINE && i < cities.length - 1) await sleep(1100); // the relay allows 60 a minute per caller
  }

  const regions = new Map();
  for (const c of CITIES) {
    const r = regionOf(c);
    if (!regions.has(r.path)) regions.set(r.path, { region: r, rows: [] });
  }
  for (const row of rows) regions.get(regionOf(row.c).path).rows.push(row);
  const regionPages = [...regions.values()].map(({ region, rows: rs }) => regionPage(region, rs, now, CITIES.filter((c) => regionOf(c).path === region.path)));

  const stats = weekStats(series, cities, now);
  const pages = [
    homePage(homeNow(rows, now)), citiesPage(), appPage(), guidesIndex(), privacyPage(), supportPage(), mapPage(rows, now),
    ...regionPages,
    ...GUIDES.map((g) => g.render({ stats })),
  ];
  for (const p of pages) await out(p.path, p.html);
  await out('404.html', notFoundPage().html);

  // Small city list for "use my location" (nearest city link).
  await writeFile(join(DIST, 'assets/cities.json'), JSON.stringify(CITIES.map((c) => [c.slug, c.label, c.lat, c.lon])));

  const today = new Date().toISOString().slice(0, 10);
  const locs = [...pages.map((p) => p.path), ...CITIES.map((c) => `barometric-pressure/${c.slug}/`)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locs
    .map((l) => `<url><loc>${url(l)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  await writeFile(join(DIST, 'sitemap.xml'), sitemap);
  // Google Search Console ownership file (verified 2026-12-13). Never remove it.
  await writeFile(join(DIST, 'google11eb2464de7a4bd0.html'), 'google-site-verification: google11eb2464de7a4bd0.html');
  await writeFile(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);

  console.log(`built ${cities.length} city pages (${ok} with fresh data${failed.length ? `, failed: ${failed.join(',')}` : ''}), ${pages.length} other pages in ${Math.round((Date.now() - t0) / 1000)} s`);
  if (!OFFLINE && cities.length && ok < cities.length * 0.8) {
    console.error('fewer than 80% of cities got data; not deploying a mostly empty site');
    process.exit(1);
  }
}

export { cityPage, slugify };
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
