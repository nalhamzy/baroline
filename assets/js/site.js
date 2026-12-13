// Live numbers in the browser. City pages: redraw from the embedded forecast, then fetch the latest.
// Home: "Use my location". Guides: the unit converter. City lists: the filter box.
import { liveHtml } from './view.mjs';

const RELAY = 'https://baroline-relay.onrender.com';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const nowS = () => Math.floor(Date.now() / 1000);

async function getSeries(lat, lon) {
  const res = await fetch(`${RELAY}/v1/pressure?lat=${lat}&lon=${lon}`);
  if (!res.ok) throw new Error(String(res.status));
  const body = await res.json();
  return body.points;
}

// ---------- city page ----------
const live = document.getElementById('live');
if (live) {
  const opts = { tz: live.dataset.tz, place: live.dataset.place, size: 6, unit: store.get('unit') || live.dataset.unit, elevation: Number(live.dataset.elevation) || null };
  let points = null;
  try { points = JSON.parse(document.getElementById('snap')?.textContent || 'null'); } catch { points = null; }
  const buttons = document.querySelectorAll('[data-unit]');
  const draw = () => {
    if (points) live.innerHTML = liveHtml(points, nowS(), opts);
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.unit === opts.unit)));
  };
  buttons.forEach((b) => b.addEventListener('click', () => { opts.unit = b.dataset.unit; store.set('unit', opts.unit); draw(); }));
  draw();
  getSeries(live.dataset.lat, live.dataset.lon)
    .then((p) => {
      // keep the past from the page (earlier forecasts); the relay only has from this hour on
      const first = p.length ? p[0][0] : Infinity;
      points = [...(points || []).filter((x) => x[0] < first), ...p];
      draw();
    })
    .catch(() => { if (!points) live.innerHTML = '<p class="mute">The forecast could not be loaded. Try again in a minute.</p>'; });
  setInterval(draw, 10 * 60 * 1000); // keep "now" current on an open tab
}

// ---------- use my location ----------
const locate = document.getElementById('locate');
const here = document.getElementById('here');
if (locate && here) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const unit = store.get('unit') || (/^en-US/i.test(navigator.language) ? 'inHg' : 'hPa');
  locate.addEventListener('click', () => {
    if (!navigator.geolocation) { here.textContent = 'This browser cannot share a location. Pick a city below.'; return; }
    here.innerHTML = '<p class="mute">Finding you…</p>';
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = Math.round(pos.coords.latitude * 10) / 10;
      const lon = Math.round(pos.coords.longitude * 10) / 10;
      try {
        const [points, cities] = await Promise.all([getSeries(lat, lon), fetch(new URL('../cities.json', import.meta.url)).then((r) => r.json()).catch(() => [])]);
        let best = null;
        for (const c of cities) {
          const d = (c[2] - lat) ** 2 + ((c[3] - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
          if (!best || d < best.d) best = { d, c };
        }
        const link = best && best.d < 1 ? `<p>Nearest city page: <a href="${new URL(`../../barometric-pressure/${best.c[0]}/`, import.meta.url).pathname}">${best.c[1]}</a></p>` : '';
        here.innerHTML = `<h2>Where you are</h2>${liveHtml(points, nowS(), { tz, unit, size: 6, place: 'your area' })}${link}`;
      } catch {
        here.innerHTML = '<p class="mute">The forecast could not be loaded. Try again in a minute.</p>';
      }
    }, () => { here.innerHTML = '<p class="mute">No location was shared. Pick a city below.</p>'; }, { maximumAge: 600000, timeout: 15000 });
  });
}

// ---------- city filter ----------
const filter = document.getElementById('city-filter');
if (filter) {
  filter.addEventListener('input', () => {
    const q = filter.value.trim().toLowerCase();
    document.querySelectorAll('[data-group]').forEach((g) => {
      let any = false;
      g.querySelectorAll('li[data-name]').forEach((li) => {
        const show = !q || li.dataset.name.includes(q);
        li.hidden = !show;
        any ||= show;
      });
      g.hidden = !any;
    });
  });
}

// ---------- converter ----------
const conv = document.querySelector('[data-convert]');
if (conv) {
  const toHpa = { inHg: (v) => v * 33.8639, hPa: (v) => v, mmHg: (v) => v / 0.750061683, kPa: (v) => v * 10, psi: (v) => v / 0.0145038 };
  const fromHpa = { inHg: (h) => (h / 33.8639).toFixed(2), hPa: (h) => h.toFixed(1), mmHg: (h) => (h * 0.750061683).toFixed(1), kPa: (h) => (h / 10).toFixed(2), psi: (h) => (h * 0.0145038).toFixed(2) };
  const inputs = conv.querySelectorAll('input[data-u]');
  inputs.forEach((inp) => inp.addEventListener('input', () => {
    const v = parseFloat(inp.value.replace(',', '.'));
    if (!Number.isFinite(v)) return;
    const h = toHpa[inp.dataset.u](v);
    inputs.forEach((o) => { if (o !== inp) o.value = fromHpa[o.dataset.u](h); });
  }));
}
