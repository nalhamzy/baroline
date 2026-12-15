# Baroline website

Live "barometric pressure today in <city>" pages, guides, and the app's privacy and support pages.
Served at https://nalhamzy.github.io/baroline/ (the store listings link to `privacy.html` and `support.html` there, so those paths must not move).

## How it works
- `src/build.mjs` asks the Baroline relay (`https://baroline-relay.onrender.com/v1/pressure`) for each city in `src/cities.mjs`, one request every 1.1 s (the relay allows 60 a minute per caller), and writes static pages to `dist/`. Each city page carries the forecast in its source, so search engines see real numbers.
- In the browser, `assets/js/site.js` redraws from that forecast at the visitor's time, then fetches the latest from the relay. Same code (`src/pressure.mjs`, `src/chart.mjs`, `src/view.mjs`) runs in both places.
- Each run keeps the forecasts it fetched in `.history/<city>.json` (8 days, restored by `actions/cache` in the workflow). The part that is now in the past becomes the "past 24 hours" on the chart and the "since this time yesterday" line. It needs about a day of runs before it shows; until then pages show the forecast only. If the cache is lost, it rebuilds itself within a day.
- State, province and country hub pages (`/barometric-pressure/state/<state>/`, `/country/<country>/`) and the drops map (`/barometric-pressure/map/`) are built from the same run's numbers and are as fresh as the last run (every 3 hours).
- The pressure maths mirrors the app (`lib/domain/series.dart`, `lib/domain/swings.dart`); the tests use the app's own swing cases.
- Google Analytics 4 (studio tag G-LGG5NC67BR, `src/analytics.mjs`) is in the `<head>` of every page via `page()` in `src/layout.mjs`; the tests fail if a page lacks exactly one tag. Store buttons send the studio's `store_click` event (store, placement) and carry campaign tags (App Store `ct`, Play `referrer` utm_*). The privacy page says so. No ads. The unit choice is kept in the visitor's localStorage. The app itself has no analytics.
- Data: MET Norway, CC BY 4.0, credited in every footer.

## Commands
```
npm test                                   # 12 tests, includes an offline build + link check
node src/build.mjs                         # full build, 356 cities, ~8 minutes
SITE_URL=http://localhost:8142 node src/build.mjs --only=denver-co,london-uk
node src/serve.mjs 8142                    # preview dist/ (launch.json: baroline-site)
```

## Deploy
The public repo `nalhamzy/baroline` holds this folder's contents at its root. `.github/workflows/pages.yml` tests, builds and deploys on every push and every 3 hours. Repo Settings > Pages > Source must be "GitHub Actions".

When the app is live, set `APP_STORE_URL` and `PLAY_URL` as env values in the workflow's build step; the "coming soon" lines turn into store buttons.

## Adding cities
Append `Name|ST|lat|lon` (US) or `Name|Country|lat|lon|IANA/Zone` to `RAW` in `src/cities.mjs`. Tests check slugs are unique and time zones are real.
