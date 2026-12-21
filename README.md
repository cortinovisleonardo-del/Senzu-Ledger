# Senzu Ledger — Command Deck

A local-first companion web app for **Dragon Ball Z: Dokkan Battle** to track your character box, inspect full unit kits and awakening artwork, plan teams on an interactive rotation board, manage training priorities, and check live Global/JP events, banners, and summon probabilities.

> **Fan-made companion:** Not affiliated with or endorsed by Bandai Namco Entertainment. No game login, account access, or credentials are ever required.

---

## Features

### Character Box & Unit Dossier
- Import your box from JSON/CSV backups, load the community card catalog, or add characters by name.
- Filter by Type (`AGL`, `TEQ`, `INT`, `STR`, `PHY`), Rarity (`LR`, `UR`, `SSR`, `SR`), Class (`Super` / `Extreme`), and training status, with Grid, Compact, and List views.
- Open any unit's dossier to inspect kits, EZA/SEZA stages, awakening art progression, leader skills, stats, Hidden Potential, link levels, and personal notes.
- Screenshot OCR assist and visual card reference support for faster box imports.

### Team Builder & Training Lab
- Interactive **3×3 Rotation Board** supporting both **Standard** and **Ultimate Clash** modes with drag-and-drop slot swapping.
- Real-time inspector tabs for **Overview**, **Rotations**, **Links**, and **Categories**, including leader coverage, pair synergy, support passives, and friend/sub-leader selection.
- **Training Lab** priority queue to track awakening targets, Super Attack levels, and resource planning.

### Live Intel Hub (Global & JP)
Toggle between **GLOBAL** and **JP** releases from the top bar and click **Update Intel** (strict click-to-update — no background polling on startup).
- **Events & Cheat Sheets** — Active and upcoming Challenge, Red Zone, Supreme Magnificent Battle, and EZA events with boss phases, immunities (dodge cancel, slot lock, AoE supers, stun/seal immunity), weaknesses, and box readiness (`X/6 In Box`).
- **Banners & Summons** — DokkanDB-style banner grid organized by **Recommended**, **Dragon Stone**, **Ticket**, and **Friend Pts.**, with live countdown timers, coin rewards, search, an **Active Only** switch, and click-to-open **Summon Simulator & Odds Modal** (with binomial GSSR probability math and optional Web Audio chime).
- **News & Schedule** — Official announcements, campaign countdowns, upcoming data downloads (DDL), and cross-source links to **DokkanInfo**, **DokkanDB**, **DOKKAN.FYI**, and **DBZ Dokkan Wiki**.

### Customization & Local Vault
- Multiple chunky Senzu cursor skins selectable right from the top bar.
- Everything stays in your browser's `localStorage` (`senzu-ledger-v1` for your box/teams and `senzu-intel-cache-v1` for live intel snapshots). Export and back up anytime.

---

## Local Installation

### Prerequisites
- **Node.js 20+** (required for native `fetch`, `AbortSignal.timeout`, and the test runner)
- **npm** (included with Node.js)
- **Git** (optional, to clone the repository)

> No API keys or `.env` configuration are required to run Senzu Ledger locally.

### 1. Clone into a new install directory

Creates a new `Senzu-Ledger` folder in your home directory, clones the repository into it, and installs dependencies.

**macOS / Linux:**

```bash
mkdir -p ~/Senzu-Ledger && git clone https://github.com/cortinovisleonardo-del/Senzu-Ledger.git ~/Senzu-Ledger
cd ~/Senzu-Ledger
npm install
```

**Windows (PowerShell):**

```powershell
New-Item -ItemType Directory -Force -Path "$HOME\Senzu-Ledger" | Out-Null; git clone https://github.com/cortinovisleonardo-del/Senzu-Ledger.git "$HOME\Senzu-Ledger"
cd "$HOME\Senzu-Ledger"
npm install
```

> To install somewhere else, replace `Senzu-Ledger` (or the full path) with your preferred empty folder path.

### 2. Choose how you want to run it

#### Option A — Local dev server (recommended)
Starts the app at **http://localhost:3000** with the built-in proxy endpoints (`/api/fyi-*` and `/api/intel/*`) enabled for fast live Intel scanning and card lookups:

```bash
npm run dev
```

#### Option B — Production static build
Builds the app into `dist/` and previews it locally:

```bash
npm run build
npm run preview
```

#### Option C — Single-file portable HTML (no server needed)
Bundles the HTML, CSS, JavaScript, and local image assets into a single standalone file at `dist/Senzu-Ledger-Portable.html` that you can open directly in your browser:

```bash
npm run build:portable
```

#### Option D — Self-hosted Live Intel Feed Server (optional)
Run the standalone Node.js Intel scraper & cache server locally or on a Linux VPS / Oracle Cloud VM (defaults to port `43880`):

```bash
npm run intel:server
```

Copy `.env.example` to `.env` if you want to customize `PORT`, `HOST`, `SENZU_INTEL_TOKEN`, `SENZU_CACHE_TTL_MS`, or `SENZU_DATA_DIR`. For Ubuntu, Debian, or Oracle Linux servers, you can also install it as a `systemd` service with:

```bash
sudo bash scripts/setup-oracle-feed.sh
```

Then click the cloud icon (`☁`) in the app's top bar to point Senzu Ledger at your server URL.

#### Option E — Windows standalone EXE launcher (optional)
On Windows (with the built-in .NET Framework `csc.exe`), build a shareable single-file executable:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\Build-Shareable-EXE.ps1
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port `3000` with live Intel & DOKKAN.FYI proxy routes |
| `npm run build` | Build production assets to `dist/` |
| `npm run build:bundle` | Rebuild `public/js/senzu-ledger.bundle.js` from the ordered source modules |
| `npm run build:portable` | Build the self-contained `dist/Senzu-Ledger-Portable.html` |
| `npm run build:all` | Run `build:bundle`, `build:portable`, and `build` in sequence |
| `npm run preview` | Preview the built `dist/` site locally |
| `npm run intel:server` | Start the standalone Live Intel Feed Server on port `43880` |
| `npm test` | Run the automated test suite (`src/ledger.test.ts`) |
| `npm run lint` | Run TypeScript type checks (`tsc --noEmit`) |

---

## How Live Intel Sync Works

When you click **Update Intel** (or any module refresh button), Senzu Ledger resolves data using a multi-tier fallback chain:

1. **Oracle Cloud / Self-Hosted Server** (if configured in Sync Settings `☁`)
2. **Built-in Web Proxy** (`/api/intel/feed` when running via `npm run dev`)
3. **Local Companion Service** (`http://127.0.0.1:43871` or `43875`, if active)
4. **Direct CORS Web Fallback** (public DokkanDB & DBZ Dokkan Wiki APIs — works even from `file://` portable builds)

---

## Project Structure

```text
.
├── index.html                        # App shell & views (Box, Team, Training, Intel Hub)
├── public/
│   ├── assets/dokkan-icons/          # Local Dokkan status & mechanic icons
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
│   └── ledger.test.ts                # Unit & integration tests (34 tests)
├── vite.config.ts                    # Vite config + local dev proxy middleware
├── .env.example                      # Optional environment variables
└── package.json
```

> **Tip:** Always edit the numbered files under `public/js/` rather than `senzu-ledger.bundle.js` directly, then run `npm run build:bundle` (or `npm run build:portable`).

---

## Troubleshooting

- **Edits to `public/js/0*.js` aren't showing up:** Run `npm run build:bundle` to regenerate `public/js/senzu-ledger.bundle.js`, then hard-refresh the browser.
- **Intel cache looks stale:** Click **Update Intel** in the top bar. If you want to clear only cached Intel data without touching your saved box/teams, delete `senzu-intel-cache-v1` in your browser's DevTools `localStorage` (leave `senzu-ledger-v1` intact).
- **Port `3000` is already in use:** Stop the existing process or launch Vite on another port with `npx vite --port=3001 --host=0.0.0.0`.
- **Portable HTML opened via `file://`:** Live banners and events automatically fall back to direct CORS APIs (DokkanDB & DBZ Dokkan Wiki). Running `npm run dev` enables the additional local proxy routes for DOKKAN.FYI news and search.

---

## Data Sources & Credits

- **[DOKKAN.FYI](https://dokkan.fyi)** — Public card Markdown kits and character search
- **[DokkanDB](https://www.dokkandb.com)** — Live summon feeds, rates, coin rewards, and unit metadata
- **[DokkanInfo](https://dokkaninfo.com)** — Community assets, events, and release references
- **[DBZ Dokkan Wiki](https://dbz-dokkanbattle.fandom.com)** — Event schedules, boss phases, immunities, and cheat-sheet references
