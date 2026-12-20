import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { at, change, swings, summary, fmt, trendWord, mergeHistory, stationHpa, HOUR } from '../src/pressure.mjs';
import { homePage } from '../src/pages.mjs';
import { CITIES, nearby } from '../src/cities.mjs';
import { liveHtml } from '../src/view.mjs';
import { chartSvg } from '../src/chart.mjs';
import { biggestFall, weekStats } from '../src/insights.mjs';
import { GA_SNIPPET } from '../src/analytics.mjs';

const T0 = Date.UTC(2026, 11, 3) / 1000;
const line = (vals) => vals.map((v, i) => [T0 + i * HOUR, v]);
const h = (n) => T0 + n * HOUR;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Same cases as the app's test/domain_test.dart, so web and app agree.
test('a fall is found from where it starts to where it stops', () => {
  const s = line([...rep(12, () => 1015), ...rep(8, (i) => 1015 - (i + 1)), ...rep(20, () => 1007)]);
  const found = swings(s, 6);
  assert.equal(found.length, 1);
  assert.equal(found[0].delta, -8);
  assert.equal(found[0].start, h(11));
  assert.equal(found[0].end, h(19));
  assert.deepEqual(swings(s, 9), []);
});

test('a fall then a rise are two swings', () => {
  const s = line([...rep(14, () => 1015), ...rep(10, (i) => 1014 - i), ...rep(14, () => 1005), ...rep(10, (i) => 1006 + i), ...rep(14, () => 1015)]);
  assert.deepEqual(swings(s, 6).map((x) => x.delta), [-10, 10]);
});

test('a sharp V is a fall and then the whole rise', () => {
  const s = line([...rep(14, () => 1015), ...rep(9, (i) => 1014 - i), ...rep(9, (i) => 1007 + i), ...rep(20, () => 1015)]);
  const found = swings(s, 6);
  assert.deepEqual(found.map((x) => x.delta), [-9, 9]);
  assert.equal(found[0].end, found[1].start);
});

test('a long fall is one swing, and slow drift is none', () => {
  const long = line([...rep(5, () => 1020), ...rep(30, (i) => 1019 - i), ...rep(14, () => 990)]);
  const found = swings(long, 6);
  assert.equal(found.length, 1);
  assert.equal(found[0].delta, -30);
  assert.deepEqual(swings(line(rep(100, (i) => 1020 - i * 0.2)), 4), []);
});

test('six-hourly values, and what is over is dropped', () => {
  const s = rep(12, (i) => [h(i * 6), i < 4 ? 1015 : i < 6 ? 1015 - (i - 3) * 5 : 1005]);
  assert.equal(swings(s, 6).length, 1);
  assert.deepEqual(swings(s, 6, h(60)), []);
});

test('interpolation, gaps and change', () => {
  const s = [[h(0), 1010], [h(2), 1012], [h(12), 1000]];
  assert.equal(at(s, h(1)), 1011);
  assert.equal(at(s, h(5)), null); // 10-hour gap
  assert.equal(at(s, h(13)), null);
  assert.equal(change(s, h(0), 2), 2);
  assert.equal(trendWord(-0.4), 'steady');
  assert.equal(trendWord(-0.6), 'falling');
});

test('unit formatting', () => {
  assert.equal(fmt(1013.25, 'inHg'), '29.92');
  assert.equal(fmt(1013.25, 'mmHg'), '760.0');
  assert.equal(fmt(-3.4, 'hPa', true), '−3.4');
});

test('summary and live block from a synthetic forecast', () => {
  const s = line([...rep(6, () => 1015), ...rep(10, (i) => 1014 - i), ...rep(60, () => 1005)]);
  const sum = summary(s, h(0), 6);
  assert.equal(sum.value, 1015);
  assert.equal(sum.upcoming.length, 1);
  const html = liveHtml(s, h(0), { tz: 'America/Denver', unit: 'inHg', size: 6, place: 'Test' });
  assert.match(html, /Next fall/);
  assert.match(html, /<svg class="chart"/);
  assert.match(chartSvg(s, { from: h(0), to: h(48), tz: 'Europe/London' }), /band-fall/);
});

test('cities: unique slugs, real time zones, nearby is close', () => {
  assert.ok(CITIES.length >= 350, `only ${CITIES.length} cities`);
  assert.equal(new Set(CITIES.map((c) => c.slug)).size, CITIES.length);
  for (const c of CITIES) {
    assert.doesNotThrow(() => new Intl.DateTimeFormat('en-US', { timeZone: c.tz }), c.slug);
    assert.ok(Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180, c.slug);
  }
  const denver = CITIES.find((c) => c.slug === 'denver-co');
  assert.ok(nearby(denver, 3).every((c) => c.region === 'CO' || c.region === 'WY'));
});

test('offline build: every page, no broken internal links, sane titles, GA tag and tagged store buttons', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  execFileSync(process.execPath, ['src/build.mjs', '--offline'], { cwd: root, env: { ...process.env, SITE_URL: 'https://example.test/baroline', APP_STORE_URL: 'https://apps.apple.com/app/id6843331627', PLAY_URL: 'https://play.google.com/store/apps/details?id=com.idealai.baroline' } });
  const dist = join(root, 'dist');
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith('.html') && !f.startsWith('google') && files.push(join(d, f))));
  walk(dist);
  assert.ok(files.length >= CITIES.length + 10);
  const titles = new Set();
  let storeButtons = 0;
  for (const f of files) {
    const html = readFileSync(f, 'utf8');
    // The studio GA4 tag, exactly once, inside <head>.
    assert.equal(html.split('googletagmanager.com/gtag/js?id=G-LGG5NC67BR').length - 1, 1, `GA tag count in ${f}`);
    assert.ok(html.slice(0, html.indexOf('</head>')).includes(GA_SNIPPET), `GA snippet not in <head> of ${f}`);
    // Every store button sends store_click and carries campaign tags.
    for (const [a] of html.matchAll(/<a [^>]*(?:apps\.apple\.com|play\.google\.com)[^>]*>/g)) {
      storeButtons++;
      assert.match(a, /onclick="window\.gtag&amp;&amp;gtag\('event','store_click',\{store:'(ios|android)',placement:'[a-z_]+'\}\)"/, `store button without store_click in ${f}: ${a}`);
      assert.ok(/ct=[a-z_]+&amp;mt=8/.test(a) || /referrer=utm_source%3Dbaroline-web%26utm_medium%3Dsite%26utm_campaign%3D[a-z_]+/.test(a), `store link without campaign tags in ${f}: ${a}`);
    }
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    assert.ok(title, `no title in ${f}`);
    assert.ok(!titles.has(title) || f.endsWith('404.html'), `duplicate title ${title}`);
    titles.add(title);
    if (!f.endsWith("404.html")) assert.ok(/<meta name="description" content="[^"]{50,170}">/.test(html), `description length in ${f}`);
    for (const [, path] of html.matchAll(/href="\/baroline\/([^"#?]*)"/g)) {
      const target = join(dist, path, path === '' || path.endsWith('/') ? 'index.html' : '');
      assert.ok(existsSync(target), `${f} links to missing /${path}`);
    }
  }
  assert.ok(storeButtons >= 2 * CITIES.length, `only ${storeButtons} store buttons`);
  const privacy = readFileSync(join(dist, 'privacy.html'), 'utf8');
  assert.match(privacy, /We use Google Analytics to count visits/);
  assert.match(privacy, /tools\.google\.com\/dlpage\/gaoptout/);
  assert.doesNotMatch(privacy, /website has no cookies|no analytics, in the app and on this website/);
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>https:\/\/example\.test\/baroline\/([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= CITIES.length + 60, `sitemap has ${locs.length}`);
  for (const l of locs) assert.ok(existsSync(join(dist, l, l === '' || l.endsWith('/') ? 'index.html' : '')), `sitemap lists missing ${l}`);
});

test('history: newer values win, old ones are trimmed, and since-yesterday appears', () => {
  const old = rep(30, (i) => [h(i), 1010]);
  const fresh = rep(60, (i) => [h(24 + i), 1000 + (i === 0 ? 0 : 0)]);
  const m = mergeHistory(old, fresh, h(2));
  assert.equal(m[0][0], h(2));
  assert.equal(at(m, h(10)), 1010);
  assert.equal(at(m, h(26)), 1000);
  const s = summary(m, h(30), 6);
  assert.equal(s.since24, 1000 - 1010);
  assert.ok(s.trendFromPast);
  const html = liveHtml(m, h(30), { tz: 'America/Denver', unit: 'kPa', size: 6, place: 'Denver', elevation: 1609 });
  assert.match(html, /Since this time yesterday/);
  assert.match(html, /station pressure/);
  assert.match(html, /kPa/);
});

test('station pressure in Denver is near 24.6 inHg when sea level is 29.92', () => {
  assert.equal(fmt(stationHpa(1013.25, 1609), 'inHg'), '24.64');
});

test('guide numbers: biggest 24-hour fall and the week stats', () => {
  const s = line([...rep(30, () => 1015), ...rep(12, (i) => 1014 - i), ...rep(60, () => 1003)]);
  const f = biggestFall(s, h(0), h(101), 24);
  assert.equal(f.delta, -12);
  assert.equal(biggestFall(line(rep(60, (i) => 1000 + i)), h(0), h(59), 24), null);
  const cities = [{ slug: 'a', label: 'A', tz: 'UTC' }, { slug: 'b', label: 'B', tz: 'UTC' }];
  const flat = line(rep(102, () => 1010));
  const st = weekStats(new Map([['a', s], ['b', flat]]), cities, h(36), { back: 36, ahead: 48 });
  assert.equal(st.n, 2);
  assert.equal(st.falls.length, 1);
  assert.equal(st.falls[0].c.slug, 'a');
  assert.equal(st.big6, 1);
  assert.equal(st.big9, 1);
  assert.equal(st.example.c.slug, 'a');
  assert.ok(st.lowBand.length === 0 && st.fall5.length === 1);
});

test('home page shows the build numbers when there are any, and the plain city list when there are none', () => {
  const now = { counts: 'Of the 2 cities we track', featured: '<table class="board"></table>', falls: '' };
  assert.match(homePage(now).html, /Barometric pressure now in big cities<\/h2>\s*<p>Of the 2 cities/);
  assert.doesNotMatch(homePage(now).html, /Where pressure falls most|undefined|null/);
  assert.match(homePage().html, /Popular cities/);
});
