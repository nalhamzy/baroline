// Guide pages. Health pages make no medical claims: they report what studies found and stop there.
import { page, href, url, appCta, breadcrumbs, crumbsHtml } from './layout.mjs';
import { esc } from './view.mjs';
import { fmt } from './pressure.mjs';
import { chartSvg } from './chart.mjs';

const inhg = (h) => (h * 0.0295299830714).toFixed(2);
const mmhg = (h) => (h * 0.750061683).toFixed(0);
const stdPressure = (m) => 1013.25 * Math.pow(1 - 2.25577e-5 * m, 5.25588);

function faq(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

function article(g) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: g.h1,
    description: g.description,
    url: url(g.path),
    dateModified: g.updated,
    author: { '@type': 'Organization', name: 'Baroline' },
  };
}

function guide(g) {
  return {
    ...g,
    render(ctx = {}) {
      const crumbs = [['Home', ''], ['Guides', 'guides/'], [g.h1, g.path]];
      const related = g.related
        ? g.related.map((p) => GUIDES.find((o) => o.path === p)).filter(Boolean)
        : GUIDES.filter((o) => o.path !== g.path).slice(0, 4);
      const body = `${crumbsHtml(crumbs)}<article class="guide">
<h1>${esc(g.h1)}</h1>
<p class="mute small">Updated ${g.updatedText}</p>
${g.body(ctx)}
</article>
<section class="near"><h2>Live pressure</h2><p>See the pressure now and the next rise or fall in <a href="${href('barometric-pressure/')}">any city</a>, or <a href="${href('')}">where you are</a>.</p></section>
<section class="near"><h2>More guides</h2><ul class="chips">${related.map((o) => `<li><a href="${href(o.path)}">${esc(o.short)}</a></li>`).join('')}</ul></section>
${appCta('guide')}`;
      const jsonld = [breadcrumbs(crumbs), article(g)];
      if (g.faq) jsonld.push(faq(g.faq));
      return { path: g.path, html: page({ path: g.path, title: g.title, description: g.description, body, jsonld, current: 'guides/', scripts: g.script ? `<script type="module" src="${href('assets/js/site.js')}"></script>` : '' }) };
    },
  };
}

const U = { updated: '2026-12-10', updatedText: '10 December 2026' };
const U2 = { updated: '2026-12-15', updatedText: '15 December 2026' };

const STORM = 'guides/pressure-drop-before-storm/';
const MIGRAINE = 'guides/what-pressure-causes-migraines/';
const CHART = 'guides/barometric-pressure-headache-chart/';
const HEADACHE = 'guides/barometric-pressure-headache/';

const cityHref = (c) => href(`barometric-pressure/${c.slug}/`);
const hpaIn = (d, signed = false) => `${fmt(d, 'hPa', signed)} hPa (${fmt(d, 'inHg', signed)} inHg)`;
const stamp = (t, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' }).format(new Date(t * 1000));
const day = (t) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' }).format(new Date(t * 1000));
const utc = (t) => new Date(t * 1000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const hasData = (st) => st && st.n >= 20 && st.falls.length > 0;
const NO_DATA = '<p class="mute">The numbers for this section are filled in from our city forecasts each time the site updates (every 3 hours).</p>';

/** A real chart: the city with the biggest 24-hour fall in the window, falls of 6 hPa or more shaded. */
function exampleChart(st) {
  if (!hasData(st) || !st.example) return NO_DATA;
  const { c, points, fall } = st.example;
  const svg = chartSvg(points, { from: st.from, to: st.to, now: st.now, unit: 'hPa', tz: c.tz, size: 6, title: `Sea-level pressure in ${c.label}` });
  if (!svg) return NO_DATA;
  return `<figure class="chart-wrap">${svg}
<figcaption>Sea-level pressure in <a href="${cityHref(c)}">${esc(c.label)}</a>, ${esc(stamp(st.from, c.tz))} to ${esc(stamp(st.to, c.tz))} (local time), in hPa. Shaded: falls (orange) and rises (teal) of 6 hPa or more within 12 hours. The grey part is the past, the dot is the time of our last update, the rest is forecast. Its biggest 24-hour fall: ${hpaIn(fall.delta, true)}, from ${esc(stamp(fall.start, c.tz))}.</figcaption></figure>`;
}

export const GUIDES = [
  guide({
    ...U,
    path: 'guides/normal-barometric-pressure/',
    short: 'Normal pressure',
    h1: 'What is a normal barometric pressure?',
    title: 'Normal Barometric Pressure Range (inHg, hPa, mmHg)',
    description: 'Normal barometric pressure at sea level is 29.92 inHg (1013.25 hPa). See what counts as high and low, the usual daily range, and the records.',
    faq: [
      ['What is normal barometric pressure?', 'The average air pressure at sea level is 29.92 inches of mercury (inHg), which is 1013.25 hectopascals (hPa) or millibars (mb), or 760 mmHg. Most days fall between about 29.53 and 30.42 inHg (1000 to 1030 hPa).'],
      ['What is high barometric pressure?', 'Above about 30.20 inHg (1022 hPa) is usually called high. High pressure tends to bring settled, dry weather.'],
      ['What is low barometric pressure?', 'Below about 29.80 inHg (1009 hPa) is below average, and under 29.53 inHg (1000 hPa) is low. Low pressure often brings cloud, wind and rain.'],
    ],
    body: () => `<p class="lead">The average air pressure at sea level is <b>29.92 inHg</b>, which is <b>1013.25 hPa</b> (the same as millibars) or <b>760 mmHg</b>. On most days, almost anywhere, it sits between about 29.53 and 30.42 inHg (1000 to 1030 hPa).</p>
<h2>High, average and low</h2>
<table><thead><tr><th>Sea-level pressure</th><th>inHg</th><th>hPa (mb)</th><th>Usual weather</th></tr></thead><tbody>
<tr><td>Very high</td><td>above 30.42</td><td>above 1030</td><td>Cold, clear and still, often in winter</td></tr>
<tr><td>High</td><td>30.18 to 30.42</td><td>1022 to 1030</td><td>Settled, dry</td></tr>
<tr><td>About average</td><td>29.80 to 30.18</td><td>1009 to 1022</td><td>Changeable</td></tr>
<tr><td>Below average</td><td>29.53 to 29.80</td><td>1000 to 1009</td><td>Cloud and showers likely</td></tr>
<tr><td>Low</td><td>below 29.53</td><td>below 1000</td><td>Wind and rain; storms when far lower</td></tr>
</tbody></table>
<p>The bands are a rule of thumb. The <b>change</b> tells you more than the number: a fall of 6 hPa (0.18 inHg) or more within 12 hours usually means unsettled weather is on its way.</p>
<h2>Why weather reports use sea level</h2>
<p>Air pressure drops as you go up, by roughly 1 inHg for every 1,000 feet near the ground. In Denver, about a mile up, the air pressure itself is near 24.6 inHg. To compare places, weather services convert every reading to what it would be at sea level. A home barometer must be set to your local sea-level value to agree with the forecast. See <a href="${href('guides/barometric-pressure-altitude/')}">pressure by altitude</a>.</p>
<h2>The records</h2>
<ul><li>Highest sea-level pressure on record: 1083.8 hPa (32.01 inHg), Agata, Siberia, December 1968.</li>
<li>Lowest outside a tornado: 870 hPa (25.69 inHg), in Typhoon Tip over the Pacific, October 1979.</li></ul>
<h2>Is today normal where you are?</h2>
<p>Open your <a href="${href('barometric-pressure/')}">city's page</a> for the live reading, whether it is rising or falling, and the next big change.</p>`,
  }),
  guide({
    ...U,
    path: 'guides/pressure-converter/',
    short: 'inHg to hPa converter',
    h1: 'Convert hPa and millibars to inches of mercury',
    title: 'hPa (mb) to inHg Converter and Table – Pressure Units',
    description: 'Convert barometric pressure between inches of mercury (inHg), hectopascals (hPa), millibars (mb), mmHg and kPa, with a conversion table.',
    script: true,
    faq: [
      ['How do I convert inHg to hPa?', 'Multiply inches of mercury by 33.8639. For example, 30.00 inHg x 33.8639 = 1015.9 hPa.'],
      ['Are hPa and millibars the same?', 'Yes. One hectopascal equals one millibar, so 1013 hPa is 1013 mb.'],
      ['How do I convert hPa to mmHg?', 'Multiply hectopascals by 0.75006. For example, 1013.25 hPa is 760 mmHg.'],
    ],
    body: () => {
      const rows = [];
      for (let i = 2850; i <= 3100; i += 10) {
        const h = (i / 100) * 33.8639;
        rows.push(`<tr><td>${(i / 100).toFixed(2)}</td><td>${h.toFixed(1)}</td><td>${mmhg(h)}</td><td>${(h / 10).toFixed(2)}</td></tr>`);
      }
      return `<p class="lead">Type a value in any box and the others update.</p>
<form class="convert" data-convert onsubmit="return false">
<label>inHg <input inputmode="decimal" data-u="inHg" value="29.92"></label>
<label>hPa / mb <input inputmode="decimal" data-u="hPa" value="1013.2"></label>
<label>mmHg <input inputmode="decimal" data-u="mmHg" value="760.0"></label>
<label>kPa <input inputmode="decimal" data-u="kPa" value="101.32"></label>
<label>psi <input inputmode="decimal" data-u="psi" value="14.70"></label>
</form>
<h2>The formulas</h2>
<ul><li>hPa = inHg × 33.8639</li><li>inHg = hPa ÷ 33.8639 (or × 0.02953)</li><li>mmHg = hPa × 0.75006</li><li>1 hPa = 1 mb = 0.1 kPa</li><li>psi = hPa × 0.0145038</li></ul>
<h2>Common readings in hPa (mb)</h2>
<table><thead><tr><th>hPa (mb)</th><th>inHg</th><th>mmHg</th><th>kPa</th></tr></thead><tbody>${[980, 990, 1000, 1005, 1009, 1010, 1013, 1013.25, 1015, 1016, 1018, 1020, 1022, 1025, 1030, 1035, 1040].map((h) => `<tr><td>${h}</td><td>${(h / 33.8639).toFixed(2)}</td><td>${mmhg(h)}</td><td>${(h / 10).toFixed(2)}</td></tr>`).join('')}</tbody></table>
<h2>Conversion table in inHg</h2>
<table><thead><tr><th>inHg</th><th>hPa (mb)</th><th>mmHg</th><th>kPa</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
    },
  }),
  guide({
    ...U,
    path: 'guides/barometric-pressure-altitude/',
    short: 'Sea-level vs station pressure',
    h1: 'Sea-level vs station pressure, and pressure by altitude',
    title: 'Barometric Pressure vs Atmospheric Pressure (and Altitude)',
    description: 'How air pressure falls with height: a chart from sea level to 15,000 feet in inHg, hPa and mmHg, and why weather reports use sea-level pressure.',
    body: () => {
      const rows = [];
      for (const ft of [0, 500, 1000, 1500, 2000, 3000, 4000, 5000, 5280, 6000, 7000, 8000, 9000, 10000, 12000, 14000, 15000]) {
        const h = stdPressure(ft * 0.3048);
        rows.push(`<tr><td>${ft.toLocaleString('en-US')}</td><td>${Math.round(ft * 0.3048).toLocaleString('en-US')}</td><td>${inhg(h)}</td><td>${h.toFixed(0)}</td><td>${mmhg(h)}</td></tr>`);
      }
      return `<p class="lead">Air pressure falls as you climb: by about 1 inHg (34 hPa) for every 1,000 feet near the ground, more slowly higher up. The table uses the standard atmosphere, an average; on any given day the real value can be about 1 inHg higher or lower.</p>
<table><thead><tr><th>Feet</th><th>Meters</th><th>inHg</th><th>hPa</th><th>mmHg</th></tr></thead><tbody>${rows.join('')}</tbody></table>
<h2>Why your barometer and the forecast disagree</h2>
<p>A barometer, or the pressure sensor in a phone, measures the pressure where it is: the <b>station pressure</b>. Weather reports give <b>sea-level pressure</b>, worked out from the station pressure and the height, so cities at different heights can be compared. In Denver the air pressure is near 24.6 inHg while the forecast says about 30. Both are right. Set a home barometer to the local sea-level reading and it will agree from then on.</p>
<p>Baroline and the <a href="${href('barometric-pressure/')}">city pages</a> show sea-level pressure, like weather reports.</p>`;
    },
  }),
  guide({
    ...U,
    path: 'guides/high-vs-low-pressure/',
    related: [STORM, 'guides/how-much-pressure-change/', 'guides/normal-barometric-pressure/', 'guides/how-to-read-a-barometer/'],
    short: 'Rising vs falling pressure',
    h1: 'What falling and rising pressure tell you about the weather',
    title: 'Rising vs Falling Barometric Pressure: What It Means',
    description: 'What high and low barometric pressure mean for the weather, how fast is a fast fall, and how to read a pressure trend.',
    faq: [
      ['What does falling barometric pressure mean?', 'Falling pressure usually means a low-pressure system is coming, often with cloud, wind and rain. A fall of 6 hPa (0.18 inHg) or more in 12 hours is a clear sign; much faster falls can mean a storm.'],
      ['What does rising barometric pressure mean?', 'Rising pressure usually means a high-pressure system is building, with clearing skies and drier, more settled weather.'],
    ],
    body: () => `<p class="lead">High pressure usually means settled, dry weather. Low pressure usually means cloud, wind and rain. The direction and speed of the change tell you what is coming.</p>
<h2>Reading the trend</h2>
<table><thead><tr><th>Change in 3 hours</th><th>Called</th><th>Often means</th></tr></thead><tbody>
<tr><td>under 0.5 hPa (0.01 inHg)</td><td>Steady</td><td>No change in the weather soon</td></tr>
<tr><td>0.5 to 3.5 hPa down</td><td>Falling</td><td>Cloud and wind building; rain possible within a day</td></tr>
<tr><td>more than 3.5 hPa down</td><td>Falling fast</td><td>A storm or strong front close by</td></tr>
<tr><td>0.5 to 3.5 hPa up</td><td>Rising</td><td>Clearing, drier weather</td></tr>
<tr><td>more than 3.5 hPa up</td><td>Rising fast</td><td>Clearing, often with a cold, gusty wind</td></tr>
</tbody></table>
<h2>Highs and lows</h2>
<p>In a <b>high</b>, air sinks and warms, which stops clouds forming. Highs move slowly and can sit over a region for days, bringing clear skies, frost on winter nights and heat in summer. In a <b>low</b>, air rises and cools, and its moisture forms cloud and rain. Lows bring the fronts, wind and storms; the deeper and faster the fall, the stronger the weather.</p>
<h2>See the next change</h2>
<p>Each <a href="${href('barometric-pressure/')}">city page</a> marks the next rise or fall of 6 hPa or more in 12 hours with its day and time. For the numbers forecasters use, and the biggest falls in our cities this week, see <a href="${href(STORM)}">how much pressure drops before a storm</a>.</p>`,
  }),
  guide({
    ...U,
    path: 'guides/how-much-pressure-change/',
    related: [STORM, 'guides/high-vs-low-pressure/', MIGRAINE, 'guides/normal-barometric-pressure/'],
    short: 'How big is a big change?',
    h1: 'How much pressure change is a lot?',
    title: 'Barometric Pressure Today vs Yesterday: How Big Is a Big Change?',
    description: 'How much does barometric pressure change in a day, and when is a change big? Plain numbers in hPa and inHg, and the 4, 6 and 9 hPa in 12 hours rule.',
    faq: [
      ['How much does barometric pressure change in a day?', 'On a quiet day it moves by 1 to 3 hPa (0.03 to 0.09 inHg), much of it a small daily tide. When weather systems pass it can move 10 to 20 hPa (0.3 to 0.6 inHg) in a day.'],
      ['What is a big drop in barometric pressure?', 'A fall of 6 hPa (0.18 inHg) or more within 12 hours is a clear sign of changing weather. 9 hPa (0.27 inHg) or more is a big, fast fall; a fall of 24 hPa in 24 hours (at about 60° latitude, less nearer the equator) is what meteorologists call a "bomb" storm.'],
    ],
    body: () => `<p class="lead">On a quiet day the pressure moves by only 1 to 3 hPa (0.03 to 0.09 inHg). When a front or a low passes, it can move 10 to 20 hPa (0.3 to 0.6 inHg) in a day. So the question "is today different from yesterday?" comes down to the size and the speed of the change.</p>
<h2>A simple scale: change within 12 hours</h2>
<table><thead><tr><th>Change in 12 hours</th><th>inHg</th><th>Size</th><th>What it usually means</th></tr></thead><tbody>
<tr><td>under 4 hPa</td><td>under 0.12</td><td>Small</td><td>Normal drift; settled or slowly changing weather</td></tr>
<tr><td>4 to 6 hPa</td><td>0.12 to 0.18</td><td>Noticeable</td><td>A weather change on the way</td></tr>
<tr><td>6 to 9 hPa</td><td>0.18 to 0.27</td><td>Big</td><td>A front or low passing: wind, cloud, rain</td></tr>
<tr><td>9 hPa or more</td><td>0.27 or more</td><td>Very big</td><td>A strong system; stormy weather likely</td></tr>
</tbody></table>
<p>These are the three sizes Baroline lets you choose for alerts (4, 6 or 9 hPa within 12 hours), and the city pages shade every change of 6 hPa or more.</p>
<h2>The daily tide</h2>
<p>Even on a calm day the pressure rises and falls twice, peaking around 10 in the morning and 10 at night, by about 1 to 3 hPa. It is strongest near the tropics. A change smaller than this daily tide says little about the weather.</p>
<h2>Today vs yesterday where you are</h2>
<p>Each <a href="${href('barometric-pressure/')}">city page</a> shows the change since this time yesterday, the past 24 hours on the chart, and the next big change with its day and time. The <a href="${href('barometric-pressure/map/')}">pressure map</a> shows where it is dropping most today, and <a href="${href(STORM)}">pressure drop before a storm</a> shows how big this week's falls were.</p>`,
  }),
  guide({
    ...U2,
    path: HEADACHE,
    related: [MIGRAINE, CHART, STORM, 'guides/barometric-pressure-joint-pain/'],
    short: 'Pressure and headaches',
    h1: 'Barometric pressure and headaches: what the research says',
    title: 'Barometric Pressure and Headaches: What Studies Found, How to Log',
    description: 'Many people say pressure changes bring on headaches or migraine. What studies have found, why results are mixed, and how a simple log can show your own pattern.',
    body: () => `<p class="lead">Many people say their headaches or migraines come when the weather turns, and a falling barometer is the most common suspect. Studies find a link for some people, not for everyone, and do not agree on how strong it is.</p>
<h2>What studies have found</h2>
<ul>
<li>A 2025 review of 14 studies on air pressure and migraine found mixed results: some found more attacks with falling or low pressure, others found no link. (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12617017/">PubMed Central</a>)</li>
<li>Small studies in Japan, where people tracked headache diaries against the weather, found migraine more often when pressure fell by more than 5 hPa from one day to the next, or sat 6 to 10 hPa below the standard 1013 hPa. See <a href="${href(MIGRAINE)}">what barometric pressure causes migraines</a> for the numbers and the studies.</li>
<li>Weather is rarely the only cause. Sleep, stress, food, hormones and other triggers often add up, and a change in the weather may be one of several.</li>
</ul>
<h2>Why a personal log helps</h2>
<p>Because the link differs from person to person, the useful question is whether it holds for you. A simple log answers that: note how you feel each day, even on good days, beside the pressure and how much it changed. After a few weeks you can compare days with falling, rising and steady pressure. The pattern, or the lack of one, is something you can take to your doctor. Our <a href="${href(CHART)}">headache and pressure log</a> has a chart to print and a way to read it.</p>
<h2>Seeing a change coming</h2>
<p>The <a href="${href('barometric-pressure/')}">city pages</a> show the next fall of 6 hPa (0.18 inHg) or more in 12 hours, with its day and time, so you can plan around it if you choose.</p>
<p class="note">This page is general information, not medical advice. Talk to a doctor about headaches, especially new, severe or changing ones.</p>`,
  }),
  guide({
    ...U,
    path: 'guides/barometric-pressure-joint-pain/',
    related: [HEADACHE, CHART, STORM, 'guides/how-much-pressure-change/'],
    short: 'Pressure and joint pain',
    h1: 'Barometric pressure and joint pain: what the research says',
    title: 'Barometric Pressure and Joint Pain – What Studies Show',
    description: 'Can people feel a pressure drop in their knees, back or old injuries? What large studies found, and how to check your own pattern.',
    body: () => `<p class="lead">"My knee knows when rain is coming" is one of the oldest weather sayings. Research gives a mixed answer: some studies find small links with pressure, humidity or wind, and some large ones find none.</p>
<h2>What studies have found</h2>
<ul>
<li>A UK study, Cloudy with a Chance of Pain, analysed 2,658 people with long-term pain who logged their symptoms on a phone over 15 months. It found small links between more pain and higher humidity, lower pressure and stronger wind, and none with temperature or rain. (<a href="https://www.nature.com/articles/s41746-019-0180-3">npj Digital Medicine, 2019</a>)</li>
<li>A US study of 11.7 million doctor visits by 1.5 million older adults found no link between rainy days and visits for joint or back pain. It looked at rain, not pressure. (<a href="https://www.bmj.com/content/359/bmj.j5326">BMJ, 2017</a>)</li>
</ul>
<h2>Check your own pattern</h2>
<p>Group results can hide individual ones. If you think the weather affects you, log how you feel every day, good days too, beside the pressure and its 24-hour change. After a few weeks, compare. A log is also more useful to a doctor than memory, which tends to remember the bad days that matched the weather and forget the ones that did not.</p>
<p class="note">This page is general information, not medical advice.</p>`,
  }),
  guide({
    ...U,
    path: 'guides/barometric-pressure-fishing/',
    short: 'Pressure and fishing',
    h1: 'Barometric pressure and fishing',
    title: 'Barometric Pressure for Fishing: Falling, Steady or Rising',
    description: 'How anglers use barometric pressure: why a falling barometer before a front is a favourite time, and what high, rising and steady pressure tend to mean.',
    body: () => `<p class="lead">Many anglers watch the barometer as closely as the tide. The common wisdom, from long experience more than from lab science: fish feed more as pressure falls before a front, and slow down after it passes.</p>
<h2>The usual rules of thumb</h2>
<table><thead><tr><th>Pressure</th><th>What anglers often report</th></tr></thead><tbody>
<tr><td>Falling, before a front</td><td>Often the best bite: fish feed actively ahead of the weather</td></tr>
<tr><td>Steady, average</td><td>Normal fishing; follow the usual patterns</td></tr>
<tr><td>Low, after a front</td><td>Slower; fish go deeper or near cover</td></tr>
<tr><td>Rising after a front, clear and bright</td><td>Often slow for a day or two (the "bluebird" days)</td></tr>
<tr><td>High and steady</td><td>Fish may hold deeper; early and late in the day tend to be better</td></tr>
</tbody></table>
<p>Water temperature, light, wind, tide and the species matter as much as pressure. Treat the barometer as one clue among several.</p>
<h2>Plan the trip around the next change</h2>
<p>Each <a href="${href('barometric-pressure/')}">city page</a> shows the next rise or fall with its day and time, and a 48-hour chart.</p>`,
  }),
  guide({
    ...U,
    path: 'guides/how-to-read-a-barometer/',
    short: 'How to read a barometer',
    h1: 'How to read a barometer',
    title: 'How to Read a Barometer – Dial, Units and Setting It to Sea Level',
    description: 'How to read an aneroid barometer or a phone barometer: the units, the set needle, the trend, and how to set it to your local sea-level pressure.',
    body: () => `<p class="lead">A barometer tells you two things: the pressure now, and, more useful, which way it is moving.</p>
<h2>On a dial barometer</h2>
<ol>
<li><b>Read the black needle.</b> It shows the pressure, usually in inches of mercury (inHg) on the outer ring and hectopascals or millibars (hPa, mb) on the inner one.</li>
<li><b>Set the brass needle.</b> Turn the knob on the glass so the brass marker sits over the black needle.</li>
<li><b>Tap and read again later.</b> A few hours later, tap the glass gently. If the black needle has moved left of the marker, pressure is falling; to the right, it is rising.</li>
</ol>
<p>The words on the dial ("Rain", "Change", "Fair") are a rough guide for sea level. The trend matters more than where the needle points.</p>
<h2>Setting it to sea level</h2>
<p>A barometer measures pressure where it hangs, which is lower than sea-level pressure unless you live at the coast. Look up your local sea-level pressure on your <a href="${href('barometric-pressure/')}">city's page</a> or a nearby airport report, then turn the adjustment screw on the back until the black needle shows that value. Check again after a week.</p>
<h2>Phone barometers</h2>
<p>Many phones have a pressure sensor. Apps that read it show station pressure, which is lower than weather reports in high places. Forecast apps, including Baroline, show sea-level pressure and add the forecast, so you can see a change before it starts.</p>`,
  }),
  guide({
    ...U2,
    path: STORM,
    short: 'Pressure drop before a storm',
    h1: 'How much does barometric pressure drop before a storm?',
    title: 'Barometric Pressure Drop Before a Storm: How Much?',
    description: 'How fast and how far pressure falls before a storm: the Met Office 3-hour scale, the bomb cyclone rule, and the biggest falls in our cities this week.',
    related: ['guides/high-vs-low-pressure/', 'guides/how-much-pressure-change/', MIGRAINE, 'guides/how-to-read-a-barometer/'],
    faq: [
      ['How much does barometric pressure drop before a storm?', 'There is no single number; the speed of the fall matters most. The UK Met Office calls a fall of 3.6 to 6.0 hPa (0.11 to 0.18 inHg) in three hours "falling quickly", and more than 6.0 hPa (0.18 inHg) in three hours "falling very rapidly".'],
      ['What is a bomb cyclone?', 'A storm whose central pressure falls by at least 24 millibars (hPa) in 24 hours at 60 degrees latitude, according to NOAA. Nearer the equator the bar is lower: about 17.8 millibars at the latitude of New York City.'],
    ],
    body: ({ stats: st } = {}) => {
      const data = hasData(st)
        ? `<p>We looked for the biggest fall within any 24 hours in each of ${st.n} cities, from ${day(st.from)} to ${day(st.to)}. The past part comes from our updates every 3 hours, the rest is the forecast.</p>
<ul>
<li>The middle city's biggest 24-hour fall was <b>${hpaIn(-st.median)}</b>.</li>
<li>${st.big6} of ${st.n} cities had, or are forecast to have, a fall of 6 hPa (0.18 inHg) or more within 12 hours, the size our city pages call a big change. ${st.big9} had 9 hPa (0.27 inHg) or more.</li>
<li>The biggest: <a href="${cityHref(st.falls[0].c)}">${esc(st.falls[0].c.label)}</a>, ${hpaIn(-st.falls[0].delta)} in 24 hours.</li>
</ul>
<table><thead><tr><th>City</th><th>Biggest 24-hour fall</th><th>Starting (local time)</th><th></th></tr></thead><tbody>${st.falls
            .slice(0, 12)
            .map((f) => `<tr><td><a href="${cityHref(f.c)}">${esc(f.c.label)}</a></td><td class="num">${hpaIn(-f.delta)}</td><td>${esc(stamp(f.start, f.c.tz))}</td><td>${f.end <= st.now ? 'past' : f.start >= st.now ? 'forecast' : 'under way'}</td></tr>`)
            .join('')}</tbody></table>
<p class="mute small">As of ${utc(st.now)}. Sea-level pressure from MET Norway forecasts. Past hours are the forecast our updates fetched at the time, not station readings, so real readings can differ a little.</p>`
        : NO_DATA;
      return `<p class="lead">There is no single number. What says a storm is coming is how fast the pressure falls and for how long. The UK Met Office calls a fall of more than 6 hPa (0.18 inHg) in three hours "falling very rapidly". Below are the forecasters' scale, the biggest falls in our cities this week, and a real chart of one.</p>
<h2>The forecasters' scale: change in three hours</h2>
<table><thead><tr><th>Met Office term</th><th>Fall in 3 hours (hPa, mb)</th><th>inHg</th></tr></thead><tbody>
<tr><td>Falling slowly</td><td>0.1 to 1.5</td><td>0.003 to 0.04</td></tr>
<tr><td>Falling</td><td>1.6 to 3.5</td><td>0.05 to 0.10</td></tr>
<tr><td>Falling quickly</td><td>3.6 to 6.0</td><td>0.11 to 0.18</td></tr>
<tr><td>Falling very rapidly</td><td>more than 6.0</td><td>more than 0.18</td></tr>
</tbody></table>
<p>Source: the Met Office <a href="https://weather.metoffice.gov.uk/guides/coast-and-sea/glossary">marine forecast glossary</a>, "pressure tendency in station reports". The same words with "rising" describe rises. Each <a href="${href('barometric-pressure/')}">city page</a> shows the change over the last 3 hours, so you can place it on this scale.</p>
<h2>Over a day: the biggest falls in our cities</h2>
${data}
<h2>What a storm's fall looks like</h2>
<p>This is the city with the biggest 24-hour fall in the table above. A low or front arriving shows as a long slope down, often followed by a quick rise once it has passed.</p>
${exampleChart(st)}
<h2>The extreme: bomb cyclones</h2>
<p>NOAA calls a storm a "bomb cyclone" when its central pressure falls by at least 24 millibars (24 hPa, 0.71 inHg) in 24 hours at 60 degrees latitude. Nearer the equator the bar is lower: about 17.8 millibars (0.53 inHg) at the latitude of New York City. (<a href="https://oceanservice.noaa.gov/facts/bombogenesis.html">NOAA, What is bombogenesis?</a>) That is the fall at the storm's centre; a town on its edge sees less.</p>
<h2>When a falling barometer says less</h2>
<ul>
<li><b>The daily tide.</b> Pressure peaks around 10 a.m. and 10 p.m. and is lowest around 4 a.m. and 4 p.m. (<a href="https://www.noaa.gov/jetstream/atmosphere/air-pressure">NOAA JetStream</a>). A small afternoon dip is often that tide, not a storm. See <a href="${href('guides/how-much-pressure-change/')}">how big is a big change</a>.</li>
<li><b>The tropics.</b> NOAA notes that the old barometer rules hold in many places but not all, and that in the tropics, apart from tropical cyclones, they do not apply.</li>
<li><b>Warnings come from forecasters.</b> A falling barometer is one clue. For storm warnings, follow your national weather service.</li>
</ul>
<h2>Check where you are</h2>
<p>The <a href="${href('barometric-pressure/map/')}">pressure map</a> shows where pressure will drop most in the next 24 hours, and each city page gives the next fall with its day and time: for example <a href="${href('barometric-pressure/chicago-il/')}">Chicago</a>, <a href="${href('barometric-pressure/boston-ma/')}">Boston</a> or <a href="${href('barometric-pressure/london-uk/')}">London</a>. If you notice headaches when the pressure falls, see <a href="${href(MIGRAINE)}">what barometric pressure causes migraines</a>.</p>`;
    },
  }),
  guide({
    ...U2,
    path: MIGRAINE,
    short: 'What pressure causes migraines?',
    h1: 'What barometric pressure causes migraines?',
    title: 'What Barometric Pressure Causes Migraines? The Numbers',
    description: 'What studies found about the pressure behind migraines: falls of 5 to 10 hPa (0.15 to 0.30 inHg), readings of 1003 to 1007 hPa, and why there is no single number.',
    related: [HEADACHE, CHART, STORM, 'guides/pressure-converter/'],
    faq: [
      ['What barometric pressure causes migraines?', 'No single reading has been shown to cause migraines. In a 2015 Japanese study of 34 patients, attacks were most frequent at 1003 to 1007 hPa (29.62 to 29.74 inHg), 6 to 10 hPa below the standard 1013 hPa. A 2011 study of 28 patients found more migraine when pressure fell by more than 5 hPa (0.15 inHg) from one day to the next. A 2025 review of 14 studies called the evidence mixed.'],
      ['Is it the pressure level or the change that matters?', 'The studies point more to change than to level. The 2011 study found no link between monthly average pressure and how often headaches came, but did find one with day-to-day falls of more than 5 hPa.'],
    ],
    body: ({ stats: st } = {}) => {
      const now = hasData(st)
        ? `<p>At our last update (${utc(st.now)}), <b>${st.lowBand.length} of ${st.cities}</b> cities we cover were between 1003 and 1007 hPa, the range in the 2015 study, and <b>${st.fall5.length}</b> had a fall of 5 hPa (0.15 inHg) or more forecast for the next 24 hours, the size in the 2011 study.</p>
${st.fall5.length ? `<p>Biggest forecast falls in the next 24 hours:</p><ul class="chips">${st.fall5
              .slice(0, 12)
              .map((x) => `<li><a href="${cityHref(x.c)}">${esc(x.c.label)} ${fmt(x.d, 'hPa', true)} hPa</a></li>`)
              .join('')}</ul>` : ''}
<p>These are weather numbers, not a headache forecast. The studies were small, and none shows that these readings cause migraine in any one person.</p>`
        : NO_DATA;
      return `<p class="lead">No single pressure reading has been shown to cause migraines. The few studies that looked for numbers point to falls of about 5 to 10 hPa (0.15 to 0.30 inHg), in small groups of patients in Japan. A 2025 review of 14 studies called the evidence mixed.</p>
<h2>What the studies found</h2>
<table><thead><tr><th>Study</th><th>Who</th><th>What it found</th></tr></thead><tbody>
<tr><td><a href="https://pubmed.ncbi.nlm.nih.gov/21921370/">Kimoto and others, Internal Medicine, 2011</a></td><td>28 people with migraine living near a weather station in Utsunomiya, Japan, with a headache diary for a year</td><td>Migraine was more frequent when the pressure on the next day was more than 5 hPa lower than on the day the headache began. In 18 of the 28, weather change was linked to their migraines. Monthly average pressure showed no link.</td></tr>
<tr><td><a href="https://doi.org/10.1186/s40064-015-1592-4">Okuma and others, SpringerPlus, 2015</a></td><td>34 migraine patients at one hospital in Japan, who noted the pressure in a diary when an attack began</td><td>Attacks were most frequent at 1003 to 1007 hPa as a low approached: 6 to 10 hPa below the standard 1013 hPa.</td></tr>
<tr><td><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12617017/">Farah and others, Cureus, 2025</a> (review)</td><td>14 studies, 2,696 people in all</td><td>Results were inconsistent. Several studies linked pressure drops or fast swings to more frequent migraine; fewer found a link with severity; none found one with how long attacks last. The authors judged the evidence limited.</td></tr>
</tbody></table>
<h2>Those numbers on a barometer</h2>
<table><thead><tr><th></th><th>hPa (mb)</th><th>inHg</th><th>mmHg</th></tr></thead><tbody>
<tr><td>Standard sea-level pressure</td><td>1013</td><td>${fmt(1013, 'inHg')}</td><td>${fmt(1013, 'mmHg')}</td></tr>
<tr><td>Top of the 2015 study's range</td><td>1007</td><td>${fmt(1007, 'inHg')}</td><td>${fmt(1007, 'mmHg')}</td></tr>
<tr><td>Bottom of the range</td><td>1003</td><td>${fmt(1003, 'inHg')}</td><td>${fmt(1003, 'mmHg')}</td></tr>
<tr><td>A day-to-day fall of 5 hPa (2011 study)</td><td>5</td><td>${fmt(5, 'inHg')}</td><td>${fmt(5, 'mmHg')}</td></tr>
<tr><td>A fall of 6 to 10 hPa (2015 study)</td><td>6 to 10</td><td>${fmt(6, 'inHg')} to ${fmt(10, 'inHg')}</td><td>${fmt(6, 'mmHg')} to ${fmt(10, 'mmHg')}</td></tr>
</tbody></table>
<p>All are sea-level values, the figures weather reports and our <a href="${href('barometric-pressure/')}">city pages</a> use. A barometer at home reads lower unless it is set to sea level. For other units, use the <a href="${href('guides/pressure-converter/')}">pressure converter</a>.</p>
<h2>Where those numbers are right now</h2>
${now}
<h2>Why there is no single number</h2>
<ul>
<li><b>Change seems to matter more than level.</b> In the 2011 study the monthly average pressure showed no link with headaches; the day-to-day falls did. A reading of 1005 hPa that has been steady for days is not the same as a fall to 1005 from 1015.</li>
<li><b>The studies are small.</b> 28 and 34 people, both in Japan. The 2025 review found that studies measured pressure and headaches in different ways, which makes them hard to compare.</li>
<li><b>Weather is rarely the only trigger.</b> The NHS lists triggers such as stress, tiredness, skipped meals, caffeine and periods, and suggests keeping a migraine diary to work out your own (<a href="https://www.nhs.uk/conditions/migraine/causes/">NHS, migraine causes</a>).</li>
</ul>
<h2>Find your own number</h2>
<p>Because people differ, the useful question is whether falls of a certain size go with your headaches. Note how you feel every day, good days too, beside the pressure and how much it changed since the day before. Our <a href="${href(CHART)}">headache and pressure log</a> has a page to print and a simple way to read it after a few weeks. For what studies say about weather and headaches in general, see <a href="${href(HEADACHE)}">barometric pressure and headaches</a>.</p>
<p class="note">This page is general information, not medical advice. Talk to a doctor about headaches, especially new, severe or changing ones.</p>`;
    },
  }),
  guide({
    ...U2,
    path: CHART,
    short: 'Headache and pressure log',
    h1: 'Barometric pressure headache chart and log',
    title: 'Barometric Pressure Headache Chart: Printable Log',
    description: 'A real barometric pressure chart and how to read it, a printable headache and pressure log, and a simple tally to see if pressure falls match your headaches.',
    related: [MIGRAINE, HEADACHE, 'guides/how-much-pressure-change/', 'guides/barometric-pressure-joint-pain/'],
    body: ({ stats: st } = {}) => {
      const blank = Array.from({ length: 14 }, () => '<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join('');
      return `<p class="lead">No chart can tell you the pressure at which a headache starts: studies disagree and people differ (<a href="${href(MIGRAINE)}">see the studies</a>). What you can make is your own chart: the pressure beside a daily note of how you feel. Here is a real pressure chart and what to look for in it, a log to print, and a way to read it after a few weeks.</p>
<h2>A real pressure chart, and how to read it</h2>
${exampleChart(st)}
<ul>
<li><b>The line</b> is sea-level pressure, the figure weather reports use. Higher on the chart is higher pressure.</li>
<li><b>A long slope down</b> is a falling barometer, usually as a low or a front arrives. The orange bands mark falls of 6 hPa (0.18 inHg) or more within 12 hours, the size our city pages call a big change.</li>
<li><b>Small waves twice a day</b> are the daily pressure tide, not the weather. See <a href="${href('guides/how-much-pressure-change/')}">how big is a big change</a>.</li>
<li><b>For your own place</b>, open your <a href="${href('barometric-pressure/')}">city's page</a>: the same chart, live, with the change since this time yesterday and the next rise or fall. For example <a href="${href('barometric-pressure/denver-co/')}">Denver</a> or <a href="${href('barometric-pressure/new-york-ny/')}">New York</a>.</li>
</ul>
<h2>What to write down each day</h2>
<table><thead><tr><th>Column</th><th>Why</th></tr></thead><tbody>
<tr><td>Pressure in the morning</td><td>The level. In a 2015 study, attacks clustered at 1003 to 1007 hPa (29.62 to 29.74 inHg).</td></tr>
<tr><td>Change since yesterday</td><td>A 2011 study linked migraine to falls of more than 5 hPa (0.15 inHg) from one day to the next. City pages show this as "since this time yesterday".</td></tr>
<tr><td>Headache, 0 to 10</td><td>Write 0 on good days too. Without the good days there is nothing to compare.</td></tr>
<tr><td>Other triggers</td><td>The NHS lists triggers such as stress, tiredness, skipped meals, caffeine and periods (<a href="https://www.nhs.uk/conditions/migraine/causes/">NHS</a>). Noting them helps tell the weather apart from the rest.</td></tr>
</tbody></table>
<h2>Printable log, 14 days</h2>
<p class="no-print"><button type="button" class="btn" onclick="window.print()">Print this page</button></p>
<table class="log"><thead><tr><th>Date</th><th>Pressure</th><th>Change since yesterday</th><th>Falling, steady or rising</th><th>Headache 0 to 10</th><th>Sleep, meals, stress, other</th></tr></thead><tbody>${blank}</tbody></table>
<h2>Reading your log</h2>
<ol>
<li>Mark each day: <b>falling</b> if the pressure fell 5 hPa (0.15 inHg) or more since the day before, <b>rising</b> if it rose that much, otherwise <b>steady</b>. We use 5 hPa because it is the size in the 2011 study; you can pick another.</li>
<li>Count the days of each kind, and the headache days among them.</li>
<li>Divide: headache days ÷ days, for each row.</li>
</ol>
<table class="log"><thead><tr><th>Pressure that day</th><th>Days</th><th>Headache days</th><th>Share</th></tr></thead><tbody>
<tr><td>Falling</td><td></td><td></td><td></td></tr><tr><td>Steady</td><td></td><td></td><td></td></tr><tr><td>Rising</td><td></td><td></td><td></td></tr>
</tbody></table>
<p>If the share on falling days is clearly higher, and stays so over a few months, that is a pattern worth showing your doctor. If it is not, pressure may not be one of your triggers, which is useful to know too. A few weeks hold only a handful of falling days, so treat an early pattern with care.</p>
<h2>Or let the app keep it</h2>
<p>The Baroline app keeps the pressure and its 24-hour change beside each note you make, and with enough notes compares your days with falling, rising and steady pressure. Your notes stay on your phone. See <a href="${href('app/')}">the app</a>.</p>
<p class="note">This page is general information, not medical advice. Talk to a doctor about headaches, especially new, severe or changing ones.</p>`;
    },
  }),
];
