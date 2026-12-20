// Home, city index, app, guides index, privacy, support, 404.
import { CITIES, slugify } from './cities.mjs';
import { CONTACT } from './config.mjs';
import { esc } from './view.mjs';
import { page, href, url, appCta, breadcrumbs, crumbsHtml } from './layout.mjs';
import { GUIDES } from './guides.mjs';

export const FEATURED = ['new-york-ny', 'los-angeles-ca', 'chicago-il', 'houston-tx', 'phoenix-az', 'denver-co', 'seattle-wa', 'atlanta-ga', 'dallas-tx', 'boston-ma', 'miami-fl', 'london-uk', 'toronto-canada', 'sydney-australia'];
const COUNTRY_NAMES = { UK: 'United Kingdom', UAE: 'United Arab Emirates' };

/** The state (US) or country page a city belongs to. */
export function regionOf(c) {
  if (c.country === 'US') return { name: c.regionName, path: `barometric-pressure/state/${slugify(c.regionName)}/` };
  const name = COUNTRY_NAMES[c.country] ?? c.country;
  return { name, path: `barometric-pressure/country/${slugify(name)}/` };
}

const cityLink = (c) => `<a href="${href(`barometric-pressure/${c.slug}/`)}">${esc(c.label)}</a>`;

function groups() {
  const us = new Map();
  const world = new Map();
  for (const c of CITIES) {
    const m = c.country === 'US' ? us : world;
    const k = c.country === 'US' ? c.regionName : c.country;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(c);
  }
  const sort = (m) => [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [k, v.sort((a, b) => a.name.localeCompare(b.name))]);
  return { us: sort(us), world: sort(world) };
}

function cityList() {
  const { us, world } = groups();
  const block = (rows) =>
    rows.map(([k, list]) => `<div class="group" data-group><h3><a href="${href(regionOf(list[0]).path)}">${esc(COUNTRY_NAMES[k] ?? k)}</a></h3><ul>${list.map((c) => `<li data-name="${esc(c.label.toLowerCase())}">${cityLink(c)}</li>`).join('')}</ul></div>`).join('');
  return `<label class="search"><span>Find a city</span><input type="search" id="city-filter" placeholder="Type a city" autocomplete="off"></label>
<h2>United States</h2><div class="groups">${block(us)}</div>
<h2>Canada, UK, Australia and more</h2><div class="groups">${block(world)}</div>`;
}

const script = () => `<script type="module" src="${href('assets/js/site.js')}"></script>`;

/** now: the build's numbers as HTML ({ counts, featured, falls }), or null when a build has none (offline). */
export function homePage(now = null) {
  const featured = FEATURED.map((s) => CITIES.find((c) => c.slug === s)).filter(Boolean);
  const title = 'Barometric Pressure Today Near Me – Live, Rising or Falling | Baroline';
  const description = `Barometric pressure today where you are: the live reading in inHg, hPa (mb) or kPa, rising or falling, change since yesterday and the next big drop, for ${CITIES.length} cities.`;
  const body = `<section class="hero">
<h1>Barometric pressure today</h1>
<p class="lead">The air pressure where you are, whether it is rising or falling, and when the next big change comes. Live, for any place.</p>
<button type="button" class="btn" id="locate">Use my location</button>
<p class="mute small">Your position is rounded to about 11 km before it is sent, and is not stored.</p>
<div id="here" aria-live="polite"></div>
</section>
${now ? `<section><h2>Barometric pressure now in big cities</h2>
<p>${now.counts}</p>
${now.featured}</section>
${now.falls ? `<section><h2>Where pressure falls most in the next 24 hours</h2>
${now.falls}
<p><a href="${href('barometric-pressure/map/')}">All big falls and rises today, with the US map</a> · <a href="${href('guides/pressure-drop-before-storm/')}">How much it drops before a storm</a></p></section>` : ''}` : `<p><a href="${href('barometric-pressure/map/')}">Where pressure is dropping today: the map</a></p>
<section><h2>Popular cities</h2><ul class="chips">${featured.map((c) => `<li>${cityLink(c)}</li>`).join('')}</ul></section>`}
<section class="explain">
<h2>What is barometric pressure?</h2>
<p>Barometric pressure is the weight of the air above you. Weather reports give it adjusted to sea level, so places at different heights can be compared. The average is 1013.25 hPa, or 29.92 inches of mercury (inHg). Most days fall between about 1000 and 1030 hPa (29.53 to 30.42 inHg).</p>
<p>What matters most is the change. Falling pressure often comes before cloud, wind and rain; a fast fall can mean a storm. Rising pressure usually brings clearing, drier weather. Many people also say they feel these changes in their head, joints or sinuses, and keep a log to see their own pattern.</p>
<h2>Guides</h2>
<ul>${GUIDES.map((g) => `<li><a href="${href(g.path)}">${esc(g.h1)}</a></li>`).join('')}</ul>
</section>
<section><h2>All cities</h2>${cityList()}</section>
${appCta('default', 'home')}`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Baroline', url: url('') }];
  return { path: '', html: page({ path: '', title, description, body, jsonld, scripts: script() }) };
}

export function citiesPage() {
  const path = 'barometric-pressure/';
  const crumbs = [['Home', ''], ['Cities', path]];
  const title = 'Barometric Pressure by City – Live Readings & 48-Hour Forecast';
  const description = `Live barometric pressure for ${CITIES.length} cities in the US, Canada, the UK, Australia and beyond, with rising or falling trend and a 48-hour forecast.`;
  const body = `${crumbsHtml(crumbs)}<h1>Barometric pressure by city</h1>
<p class="lead">Pick a city for its live pressure, the trend, a 48-hour chart and the next rise or fall. Or <a href="${href('')}">use your location</a>.</p>
${cityList()}${appCta('default', 'cities')}`;
  return { path, html: page({ path, title, description, body, jsonld: [breadcrumbs(crumbs)], current: path, scripts: script() }) };
}

export function guidesIndex() {
  const path = 'guides/';
  const crumbs = [['Home', ''], ['Guides', path]];
  const body = `${crumbsHtml(crumbs)}<h1>Barometric pressure guides</h1>
<ul class="guide-list">${GUIDES.map((g) => `<li><a href="${href(g.path)}">${esc(g.h1)}</a><p>${esc(g.description)}</p></li>`).join('')}</ul>${appCta('guide', 'guides')}`;
  return {
    path,
    html: page({ path, title: 'Barometric Pressure Guides – Normal Range, Units, Weather and Health', description: 'Plain answers about barometric pressure: the normal range, inHg to hPa, what rising and falling pressure mean, and what studies say about headaches and joint pain.', body, jsonld: [breadcrumbs(crumbs)], current: path }),
  };
}

export function appPage() {
  const path = 'app/';
  const crumbs = [['Home', ''], ['The app', path]];
  const body = `${crumbsHtml(crumbs)}
<div class="app-hero"><img src="${href('assets/icon-256.png')}" width="112" height="112" alt="Baroline app icon">
<div><h1>Baroline: barometer, pressure forecast and alerts</h1>
<p class="lead">See the next rise or fall in air pressure, with the day and time, get an alert before it starts, and note how you feel beside it.</p></div></div>
<div class="shots">${['01', '02', '03', '04'].map((n) => `<img src="${href(`assets/shots/${n}.png`)}" width="270" height="600" loading="lazy" alt="Baroline screen ${Number(n)}">`).join('')}</div>
<h2>The pressure today</h2>
<ul><li>Air pressure at sea level now, in hPa (mb), inHg or mmHg</li><li>Rising, falling or steady over the last three hours</li><li>A chart with day names and a scale fitted to the values, so small changes show</li></ul>
<h2>The next change, and an alert before it</h2>
<ul><li>Every rise or fall of the size you choose (4, 6 or 9 hPa within 12 hours), with its start and end time</li><li>Alerts 1, 3, 6, 12 or 24 hours before a change starts. Falls only, or rises too</li></ul>
<h2>A private note of how you feel</h2>
<ul><li>How you feel from 0 to 10, with tags such as headache, joints, sinus, tired or dizzy</li><li>The pressure and its 24-hour change are kept beside each note</li><li>With enough notes, compare your days with falling, rising and steady pressure</li></ul>
<h2>No account, no ads, pay once</h2>
<p>Your notes stay on your phone. The 48-hour forecast, its alerts and your notes come with the app. Baroline Plus, bought once, adds the forecast up to nine days, alerts for all of them, your pattern and export of your notes. No subscription.</p>
<p class="mute">Baroline is not a medical device. It does not diagnose, treat or predict any condition.</p>
${appCta('default', 'app_page')}`;
  const jsonld = [
    breadcrumbs(crumbs),
    { '@context': 'https://schema.org', '@type': 'MobileApplication', name: 'Baroline: Barometric Pressure', operatingSystem: 'iOS, Android', applicationCategory: 'WeatherApplication', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
  ];
  return {
    path,
    html: page({ path, title: 'Baroline – Barometer App with Pressure Alerts and a Headache Diary', description: 'Baroline shows barometric pressure where you are, the next rise or fall with day and time, alerts before it starts, and a private log of how you feel. No account, no ads.', body, jsonld, current: path }),
  };
}

export function privacyPage() {
  const body = `<h1>Privacy policy</h1>
<p class="mute">Updated 15 December 2026. Baroline is made by Ideal AI, Muscat, Oman. Contact: ${CONTACT}</p>
<h2>In short</h2>
<p>The Baroline app has no account, no ads and no analytics. Your notes stay on your phone. To get the forecast, the app or this website sends a position rounded to about 11 km (7 miles), and nothing else about you. This website, unlike the app, uses Google Analytics to count visits; see "This website" below.</p>
<h2>Your position</h2>
<p>If you choose "Use my location", your phone or browser gives an approximate position. If you choose a city instead, that city is used. Either way the position is rounded to 0.1 degree, about 11 km, before it leaves your device. It is sent to our forecast service, which asks the Norwegian Meteorological Institute (MET Norway) for the forecast at that rounded position and returns it. Our service keeps recent forecasts in memory so that nearby people share one request. It does not write your position or your network address to a file or a database. Our hosting provider may keep short technical logs, such as network addresses and request times, under its own terms.</p>
<h2>This website</h2>
<p>The website has no ads and no account. It remembers the unit you pick (inHg, hPa or mmHg) in your own browser only. It is hosted on GitHub Pages, which may keep technical logs such as network addresses under GitHub's own terms.</p>
<p>We use Google Analytics to count visits: which pages are viewed, the page you came from, the rough country and city, and the type of device and browser. It also counts taps on the App Store and Google Play buttons, by store and place on the page only. It does not receive your position or anything you note in the app. We don't sell data, ad features and Google signals are off, and we use the numbers only to see which pages help people.</p>
<p>Google Analytics is run by Google, which receives your network address with each request. Outside the EU, the UK and Switzerland it sets its own cookies (named _ga), to tell a new visit from a returning one. In the EU, the UK and Switzerland it runs without analytics cookies. Google's use of this data is covered by <a href="https://policies.google.com/privacy" rel="noopener">Google's privacy policy</a> and <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses information from sites that use its services</a>.</p>
<p>To opt out, install the <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Google Analytics opt-out browser add-on</a>, block cookies for this site in your browser settings, or use a content blocker. The website works the same either way.</p>
<h2>Your notes</h2>
<p>What you note in the app about how you feel, and the pressure beside it, is stored only on your phone. It is not sent to us or to anyone. You can delete one note, or all of them in Settings. Deleting the app deletes them too. If you export your notes, the file goes where you choose to send it.</p>
<h2>Alerts</h2>
<p>Alerts are set on your phone from the latest forecast. They are not sent by a server, and nothing about them leaves the phone.</p>
<h2>Purchases</h2>
<p>Baroline Plus is bought through Apple or Google. They handle the payment; we never see your card details. The app asks the store whether Plus was bought on your account, so it can switch Plus on.</p>
<h2>Health</h2>
<p>Baroline is not a medical device and does not diagnose, treat or predict any condition. Your notes are for you, and may be useful to talk through with a doctor.</p>
<h2>Children</h2>
<p>Baroline is not directed at children and does not knowingly collect information from them.</p>
<h2>Weather data</h2>
<p>Forecasts are based on data from MET Norway, under the Creative Commons Attribution 4.0 licence.</p>
<h2>Changes and contact</h2>
<p>If this changes, we update this page and its date. Questions: ${CONTACT}</p>`;
  return { path: 'privacy.html', html: page({ path: 'privacy.html', title: 'Privacy policy | Baroline', description: 'Baroline privacy policy: the app has no account, ads or analytics and notes stay on your phone; the website counts visits with Google Analytics.', body }) };
}

export function supportPage() {
  const body = `<h1>Support</h1>
<p>Write to <b>${CONTACT}</b>. Please say which phone you use and what you expected to see.</p>
<h2>Questions</h2>
<h3>Why is the pressure different from my weather app or barometer?</h3>
<p>Baroline shows pressure at sea level, as weather services do. A barometer in your house or phone shows the pressure at your height, which is lower the higher you live. Forecasts from different services can also differ by a few hPa.</p>
<h3>My alert did not come.</h3>
<p>Alerts are set from the latest forecast. If you have not opened Baroline for a few days, open it to refresh them. Also check that notifications are allowed for Baroline in your phone settings.</p>
<h3>What counts as a change?</h3>
<p>A rise or fall of the size you choose in Settings within 12 hours: 4, 6 or 9 hPa. The chart shades each one.</p>
<h3>How do I restore Baroline Plus?</h3>
<p>Open Settings, then Baroline Plus, then "Restore a purchase", signed in with the same Apple or Google account you bought it with.</p>
<h3>Can Baroline tell me when I will get a headache?</h3>
<p>No. It shows the pressure and keeps your notes beside it. Research on weather and pain is mixed, and Baroline is not a medical device. Talk to a doctor about your health.</p>
<h3>Where are my notes kept?</h3>
<p>Only on your phone. See the <a href="${href('privacy.html')}">privacy policy</a>.</p>`;
  return { path: 'support.html', html: page({ path: 'support.html', title: 'Support | Baroline', description: 'Help with Baroline: sea-level pressure, alerts, restoring Baroline Plus, and where your notes are kept.', body }) };
}

export function notFoundPage() {
  const body = `<h1>Page not found</h1><p>Try <a href="${href('barometric-pressure/')}">all cities</a> or <a href="${href('')}">use your location</a>.</p>`;
  return { path: '404.html', html: page({ path: '404.html', title: 'Page not found | Baroline', description: 'Page not found.', body, noindex: true }) };
}
