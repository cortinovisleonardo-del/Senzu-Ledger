# Design

**Idea.** The app is a Dragon Radar: an ivory casing (sidebar, tab bar, toasts, selected chips) around a green screen, with yellow for what the radar has found.

**Signature.** The radar on the Box page. It is a real chart: one dot per card, one sector per type, distance from the centre is training left. White dots are done. An empty radar shows the seven Dragon Balls, and each page carries one of them next to its title, with one to six stars in menu order.

| Token | Value | Job |
| :--- | :--- | :--- |
| `--ground` | `#0d2018` | page |
| `--lit` | `#1a6340` | the lit radar screen with its grid: the top of every page and the Box's first panel |
| `--panel`, `--panel-2` | `#143226`, `#1b4031` | the few surfaces that need one; hover and selected |
| `--casing` | `#efe8d2` | navigation, selected filters, toasts |
| `--radar` | `#ffd23f` | status, links, progress, focus ring |
| `--gi` | `#f26a1b` | the main action, one per page |
| `--agl` `--teq` `--int` `--str` `--phy` | the game's type colours | type only |

**Type.** Sofia Sans Extra Condensed, black italic, for page titles, event and summon names, and big numbers: it echoes the game's rarity badges. Sofia Sans for everything else. Both are self-hosted under the OFL (`public/assets/fonts/OFL.txt`), so the single-file build works offline.

**Layout.** Card art fills its tile. Events and summons are led by their own banner art, shown whole over a blurred copy of itself because the art comes in many shapes and carries lettering. Event details open beside the tiles only once an event is picked. The Box shows its three strongest cards fanned, and what ends soonest. Practice pulls land face down with a Dragon Ball on the back and turn over one by one; an SSR takes longer, and the counters wait for the last card. Lists are ruled lines, not boxes. Below 860px the casing becomes a bottom tab bar with the six pages.

**Words.** Sentence case, plain verbs. Errors say what happened to the user's data and stay until dismissed. Deletions offer Undo.

**Refused.** Uppercase monospace labels, emoji as icons, gradients as decoration, invented sample data.

**Rules for code.** Styles live in `public/css/01..04`. Icons are symbols in the sprite at the top of `index.html`, used through `icon('name')`. Motion is short and turns off with `prefers-reduced-motion`.
