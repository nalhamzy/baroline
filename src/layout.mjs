// Page frame: head, header, footer, app call-to-action.
import { SITE_URL, BASE, APP_STORE_URL, PLAY_URL, SITE_NAME } from './config.mjs';
import { esc } from './view.mjs';
import { GA_SNIPPET } from './analytics.mjs';

export const url = (path) => SITE_URL + '/' + path.replace(/^\//, '');
export const href = (path) => BASE + path.replace(/^\//, '');

// Store link with the studio's campaign tags: App Store ct=<placement>, Play referrer utm_* (same as Aurorama).
export function storeUrl(store, placement) {
  const raw = store === 'ios' ? APP_STORE_URL : PLAY_URL;
  if (!raw) return '';
  const u = new URL(raw);
  if (store === 'ios') {
    u.searchParams.set('ct', placement);
    u.searchParams.set('mt', '8');
  } else if (!u.searchParams.has('referrer')) {
    u.searchParams.set('referrer', `utm_source=baroline-web&utm_medium=site&utm_campaign=${placement}`);
  }
  return u.toString();
}

// GA event on a store tap (studio convention, as on the Adhkar site); the link still opens if GA is blocked.
const storeClick = (store, placement) => `onclick="window.gtag&amp;&amp;gtag('event','store_click',{store:'${store}',placement:'${placement}'})"`;
const storeBtn = (store, label, placement) =>
  `<a class="btn" href="${esc(storeUrl(store, placement))}" data-store="${store}" data-placement="${placement}" ${storeClick(store, placement)}>${label}</a>`;

export function appCta(context = 'default', placement = context === 'default' ? 'cta' : context) {
  const lines = {
    default: 'Get an alert before the next rise or fall, and keep a private note of how you feel beside the pressure.',
    city: 'Get an alert 1 to 24 hours before the next change here, and keep a private note of how you feel beside the pressure.',
    guide: 'See the next rise or fall where you are, get an alert before it starts, and keep a private note of how you feel.',
  };
  const buttons =
    APP_STORE_URL || PLAY_URL
      ? `<div class="stores">${APP_STORE_URL ? storeBtn('ios', 'App Store', placement) : ''}${PLAY_URL ? storeBtn('android', 'Google Play', placement) : ''}</div>`
      : '<p class="soon">Coming soon to the App Store and Google Play.</p>';
  return `<aside class="cta">
  <img src="${href('assets/icon-128.png')}" width="64" height="64" alt="" loading="lazy">
  <div><h2>Baroline: barometer and pressure alerts</h2>
  <p>${lines[context] ?? lines.default} No account, no ads, pay once.</p>${buttons}</div>
</aside>`;
}

/**
 * page({ path, title, description, body, jsonld, scripts, nav })
 * path: site path without leading slash ("" for home, "barometric-pressure/denver-co/").
 */
export function page({ path, title, description, body, jsonld = [], scripts = '', current = '', noindex = false }) {
  const canonical = url(path);
  const ld = jsonld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  const navItem = (p, label) => `<a href="${href(p)}"${current === p ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${GA_SNIPPET}<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${url('assets/og.png')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f7eedc" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0f1c2a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${href('assets/icon-128.png')}" type="image/png">
<link rel="apple-touch-icon" href="${href('assets/icon-180.png')}">
<link rel="preload" href="${href('assets/fonts/inter.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${href('assets/style.css')}">
${ld}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="${href('')}"><img src="${href('assets/icon-128.png')}" width="28" height="28" alt="">Baroline</a>
  <nav>${navItem('barometric-pressure/', 'Cities')}${navItem('guides/', 'Guides')}${navItem('app/', 'App')}</nav>
</div></header>
<main class="wrap">
${body}
</main>
<footer><div class="wrap">
  <p>Forecast data from <a href="https://www.met.no/en">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), shown as pressure at sea level, as in weather reports.</p>
  <p>Baroline is a weather tool, not a medical device. It does not diagnose, treat or predict any condition. Talk to a doctor about your health.</p>
  <p><a href="${href('privacy.html')}">Privacy</a> \u00b7 <a href="${href('support.html')}">Support</a> \u00b7 <a href="${href('app/')}">The app</a> \u00b7 Made by Ideal AI</p>
</div></footer>
${scripts}
</body>
</html>`;
}

export function breadcrumbs(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(path) })),
  };
}

export function crumbsHtml(items) {
  return `<nav class="crumbs" aria-label="Breadcrumb">${items
    .map(([name, path], i) => (i === items.length - 1 ? `<span>${esc(name)}</span>` : `<a href="${href(path)}">${esc(name)}</a>`))
    .join(' \u203a ')}</nav>`;
}
