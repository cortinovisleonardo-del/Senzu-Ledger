# Senzu Ledger

Track your **Dragon Ball Z: Dokkan Battle** box, build teams, plan training, and check live events and summons for Global and Japan. Everything stays in your browser.

> Fan-made. Not affiliated with Bandai Namco. It never asks for a game login.

## Install

**Windows.** Open PowerShell and paste this once. It needs no admin rights.

```powershell
irm https://raw.githubusercontent.com/cortinovisleonardo-del/senzu-ledger/main/install.ps1 | iex
```

After that, type `senzu` in any terminal, or use the desktop or Start menu shortcut. Every time it opens, it gets the newest version from GitHub first. Without a connection it opens the version you have.

The app opens in your browser and needs no terminal window. While it runs there is a radar icon by the clock (Windows may tuck it behind the ^ arrow): click it to open the app again, right-click it to quit, which also closes its browser tab.

If it finds an older copy, it moves the saved box into the new app and saves a backup in `Documents\Senzu Ledger Backups`. Only then does it move the old copy to the Recycle Bin. If the old box was in a browser that is not your default one, the installer tells you which file to open there.

**Any computer.** Download [Senzu-Ledger.html](https://github.com/cortinovisleonardo-del/senzu-ledger/releases/latest/download/Senzu-Ledger.html) and open it in a browser. That one file is the whole app. To update, replace it with a new download of the same name in the same folder.

| | Windows app | Single HTML file |
| :--- | :--- | :--- |
| Updates itself when opened | Yes | No |
| Card search on DOKKAN.FYI | Yes | No, use the card catalog |
| Events and summons | Yes | Yes |

**Moving a box yourself.** Each address or file location has its own saved box. In the old copy choose **Back up and share > Download backup**, then in the new one choose **Import**.

**Uninstall on Windows.** Delete `%LOCALAPPDATA%\Programs\Senzu Ledger`, `%LOCALAPPDATA%\Microsoft\WindowsApps\senzu.cmd` and the two shortcuts. Your saved box stays in the browser.

## What it does

- **Box**: every card you own on a radar, sorted by type. The closer a dot is to the centre, the closer the card is to its training target. Search, filter, and switch between grid, compact and list.
- **Card pages**: kit text for each awakening stage, what "chance" means for that card, Hidden Potential, links and categories.
- **Team**: a 3x3 rotation board for Standard and Ultimate Clash, with shared links, leader coverage and support memories. Drag cards between slots.
- **Training**: what is left to level, most work first.
- **Events, Summons, News**: fetched only when you press **Update**. Events show which of your cards fit; summons have odds and practice pulls.
- **Import and back up**: JSON or CSV files, screenshots, or a shared phone screen.

## Run from source

Needs Node.js 20 or newer.

```bash
git clone https://github.com/cortinovisleonardo-del/senzu-ledger.git
cd senzu-ledger
npm install
npm run dev
```

The app opens at http://localhost:3000.

### Your own feed server (optional)

`npm run intel:server` starts it on port `43880`. Copy `.env.example` to `.env` to change `PORT`, `HOST`, `SENZU_INTEL_TOKEN`, `SENZU_CACHE_TTL_MS` or `SENZU_DATA_DIR`. On Ubuntu, Debian or Oracle Linux, `sudo bash scripts/setup-oracle-feed.sh` installs it as a service. Then enter its address in the app's update settings, next to **Update**.

### Releases

Every change to the app on `main` builds and publishes a new release through [release.yml](.github/workflows/release.yml). To build the Windows app yourself:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\Build-Shareable-EXE.ps1
```

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port `3000` with live Intel & DOKKAN.FYI proxy routes |
| `npm run build` | Build production assets to `dist/` |
| `npm run build:bundle` | Rebuild `public/js/senzu-ledger.bundle.js` from the ordered source modules |
| `npm run build:portable` | Build the self-contained `dist/Senzu-Ledger-Portable.html` |
| `npm run build:all` | Run `build:bundle`, `build`, and `build:portable` in sequence |
| `npm run preview` | Preview the built `dist/` site locally |
| `npm run intel:server` | Start the standalone Live Intel Feed Server on port `43880` |
| `npm test` | Run the automated test suite (`src/ledger.test.ts`) |
| `npm run lint` | Run TypeScript type checks (`tsc --noEmit`) |

---

## How Live Intel Sync Works

**Update** tries these in order and uses the first that returns data. If none does, the old data stays and the app says so.

1. **Oracle Cloud / Self-Hosted Server** (if configured in update settings)
2. **Built-in Web Proxy** (`/api/intel/feed` when running via `npm run dev`)
3. **Local Companion Service** (`http://127.0.0.1:43871` or `43875`, if active)
4. **Direct CORS Web Fallback** (public DokkanDB & DBZ Dokkan Wiki APIs — works even from `file://` portable builds)

---

## Project Structure

```text
.
├── install.ps1                       # One-line Windows installer
├── index.html                        # App shell & views (Box, Team, Training, Intel Hub)
├── public/
│   ├── assets/dokkan-icons/          # Local Dokkan status & mechanic icons
│   ├── assets/fonts/                 # Sofia Sans, self-hosted (OFL)
│   ├── css/                          # Ordered stylesheets (01..04)
│   └── js/                           # Ordered source modules + generated bundle
│       ├── 01-state-and-catalog.js
│       ├── 02-box-and-details.js
│       ├── 03-team-and-synergy.js
│       ├── 04-import-ocr-scan.js
│       ├── 04a-add-and-catalog.js
│       ├── 04b-live-intel.js
│       ├── 05-training-and-init.js
│       └── senzu-ledger.bundle.js    # Generated via `npm run build:bundle`
├── scripts/
│   ├── build-bundle.mjs              # Concatenates & syntax-checks JS fragments
│   ├── build-portable.mjs            # Generates single-file portable HTML
│   ├── portable-builder.mjs          # Shared bundler/inliner helpers
│   ├── intel-scraper.mjs             # Live DokkanDB & Wiki scraper
│   ├── oracle-feed-server.mjs        # Optional standalone Intel HTTP server
│   ├── setup-oracle-feed.sh          # Linux/systemd installer for the Intel server
│   ├── Build-Shareable-EXE.ps1       # Windows standalone EXE packager
│   ├── Build-Ledger-JavaScript.ps1   # PowerShell fragment bundler
│   ├── SenzuLauncher.cs              # Windows launcher wrapper
│   └── Start-Ledger-Catalog-Service.ps1
├── src/
│   └── ledger.test.ts                # Unit & integration tests 
├── vite.config.ts                    # Vite config + local dev proxy middleware
├── .env.example                      # Optional environment variables
└── package.json
```

> **Tip:** Always edit the numbered files under `public/js/` rather than `senzu-ledger.bundle.js` directly, then run `npm run build:bundle` (or `npm run build:portable`).

---

## Troubleshooting

- **Edits to `public/js/0*.js` aren't showing up:** Run `npm run build:bundle` to regenerate `public/js/senzu-ledger.bundle.js`, then hard-refresh the browser.
- **Intel cache looks stale:** Click **Update** in the top bar. If you want to clear only cached Intel data without touching your saved box/teams, delete `senzu-intel-cache-v1` in your browser's DevTools `localStorage` (leave `senzu-ledger-v1` intact).
- **Port `3000` is already in use:** Stop the existing process or launch Vite on another port with `npx vite --port=3001 --host=0.0.0.0`.
- **Portable HTML opened via `file://`:** Live banners and events automatically fall back to direct CORS APIs (DokkanDB & DBZ Dokkan Wiki). Running `npm run dev` enables the additional local proxy routes for DOKKAN.FYI news and search.

---

## Data Sources & Credits

- **[DOKKAN.FYI](https://dokkan.fyi)** — Public card Markdown kits and character search
- **[DokkanDB](https://www.dokkandb.com)** — Live summon feeds, rates, coin rewards, and unit metadata
- **[DokkanInfo](https://dokkaninfo.com)** — Community assets, events, and release references
- **[DBZ Dokkan Wiki](https://dbz-dokkanbattle.fandom.com)** — Event schedules, boss phases, immunities, and cheat-sheet references
