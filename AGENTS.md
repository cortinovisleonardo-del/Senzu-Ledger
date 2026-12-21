# AGENTS.md — Senzu Command Deck

Single-root VS Code workspace (`C:\Users\LeonardoCortinovis\Desktop\SENZU`). Do not add a second root.

## Project Structure & Source
- **Navigation index:** Read `WORKSPACE-MAP.md` at the workspace root first to locate real HTML/CSS/JS/C#/PowerShell files.
- **Authoritative app source:** `.SenzuCommandDeck\App` (packaged by `Build-Shareable-EXE.ps1`). Installer/bootstrap changes may also require editing `ShareBootstrap.cs`.
- **Companion packages:** Rebuild changed companion archives such as `SenzuFYIPlus.zip` when modified.

## Build & Output Targets
- **Primary build helper (PowerShell):** `& '.\Rebuild-Senzu-Shareable.cmd' --no-pause`
- **Primary build helper (CMD):** `Rebuild-Senzu-Shareable.cmd --no-pause`
- **Explicit PowerShell fallback:** `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\LeonardoCortinovis\Desktop\SENZU\.SenzuCommandDeck\App\Build-Shareable-EXE.ps1" -OutputExePath "C:\Users\LeonardoCortinovis\Desktop\SENZU\Senzu-Command-Deck.exe"`
- **Synced EXE outputs:**
  1. `C:\Users\LeonardoCortinovis\Desktop\SENZU\Senzu-Command-Deck.exe`
  2. `C:\Users\LeonardoCortinovis\Documents\Senzu Shareables\Senzu-Command-Deck.exe`
- Users apply updates to the hidden installed copy by running the built EXE and choosing **Repair**.

## Data & Domain Constraints
- **User data:** Roster and saved teams live in browser-local storage—never clear storage or change file origin.
- **Scope:** Local-first/fan-made companion (no Dokkan login or credentials). For DOKKAN.FYI card fields, use public Markdown at `https://dokkan.fyi/characters/{id}.md`. The documented public character search page may be used only to discover matching card IDs; do not call its undocumented Inertia endpoints.
