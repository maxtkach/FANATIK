# EH FanatiK — Website (2026/27)

Static website for **EH FanatiK** (Vienna), covering the 2026/27 season in **VEW Division A** and **WEHV Wiener Landesliga 3** with DE/EN language switching.

## Static Hosting (Apache / Nginx / GitHub Pages)

The site requires no build step to run as static files. Deploy the repository root directly, or run `npm run build` and upload the contents of `dist/`. All asset paths are relative, so it works both at a domain root and inside a subdirectory.

## Updating Standings & Schedule (`snapshot.js`)

League tables and match schedules are stored in `snapshot.js`.

- **Manual update:**
  ```bash
  npm ci
  npm run sync
  ```
  Fetches the current VEW Division A and WEHV Wiener Landesliga 3 standings and schedules and updates `snapshot.js` (and `dist/snapshot.js` if `dist/` exists). Exit code is `1` if either source fails; the previous snapshot for that league is preserved.

- **Optional Node.js server with hourly sync:**
  ```bash
  npm start
  ```
  Serves `dist/` (default `http://127.0.0.1:4173`) and refreshes `snapshot.js` on startup and every hour.
  Environment variables:
  - `PORT` / `HOST` — bind address and port
  - `CHROME_CHANNEL=chromium` — use Playwright's bundled Chromium (`npx playwright install chromium`)

`data.js` contains the baseline roster, player stats, and fallback schedule/standings data.

## Structure

- `index.html` — page markup
- `style.css` — styles
- `app.js` — UI, filtering, modals, WebGL hero/crown, and language switching
- `data.js` — roster and fallback season data
- `snapshot.js` — latest synced standings and fixtures
- `media/` — optimized images, badges, and self-hosted fonts
- `build.cjs` — copies static files into `dist/`
- `sync.cjs` — fetches VEW and WEHV data into `snapshot.js`
- `server.cjs` — lightweight Node.js static server with scheduled sync
