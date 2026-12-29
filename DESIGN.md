# Design

**Idea.** The app is a Dragon Radar: an ivory casing (sidebar, tab bar, toasts, selected chips) around a green screen, with yellow for what the radar has found.

**Signature.** The radar on the Box page. It is a real chart: one dot per card, one sector per type, distance from the centre is training left. White dots are done.

| Token | Value | Job |
| :--- | :--- | :--- |
| `--ground` | `#0d2018` | page |
| `--panel`, `--panel-2` | `#143226`, `#1b4031` | the few surfaces that need one; hover and selected |
| `--casing` | `#efe8d2` | navigation, selected filters, toasts |
| `--radar` | `#ffd23f` | status, links, progress, focus ring |
| `--gi` | `#f26a1b` | the main action, one per page |
| `--agl` `--teq` `--int` `--str` `--phy` | the game's type colours | type only |

**Type.** Sofia Sans Extra Condensed, black italic, for page titles and big numbers: it echoes the game's rarity badges. Sofia Sans for everything else. Both are self-hosted under the OFL (`public/assets/fonts/OFL.txt`), so the single-file build works offline.

**Layout.** Card art fills its tile. Lists are ruled lines, not boxes. Below 860px the casing becomes a bottom tab bar with the six pages.

**Words.** Sentence case, plain verbs. Errors say what happened to the user's data and stay until dismissed. Deletions offer Undo.

**Refused.** Uppercase monospace labels, emoji as icons, gradients as decoration, invented sample data.

**Rules for code.** Styles live in `public/css/01..04`. Icons are symbols in the sprite at the top of `index.html`, used through `icon('name')`. Motion is short and turns off with `prefers-reduced-motion`.
