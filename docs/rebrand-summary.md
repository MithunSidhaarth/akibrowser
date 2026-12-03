# Part 1 — Rebrand summary (Zen → Aki)

Done on `main`, one commit per step, each revertable.

## What changed

| # | Commit | Change |
| --- | --- | --- |
| 1 | `docs: inventory …` | `docs/rebrand-inventory.md` — every Zen reference by category, before any change. |
| 2 | `rebrand: rename user-visible …` | The brand word "Zen" → "Aki" in all 41 locales' `.ftl` *values* (message IDs untouched). About dialog links to this repo, adds a "Based on Zen Browser" credit, drops Zen donate/privacy links. Installer survey text, desktop entry name. Donate buttons → this repo. Share server → placeholder. Tests updated. |
| 3 | `docs: point contributor docs …` | CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, prefs/README, issue templates → AkiBrowser. Removed Zen's monthly issue-metrics docs and funding manifest. |
| 4 | `ci: rename workflows …` | Workflow names → AkiBrowser; Zen's Twilight/candidate/issue-metrics **cron schedules paused** (still runnable by hand); robot commit identity; CODEOWNERS → repo owner. |
| 5 | `updates: point every update … away from Zen` | `MOZ_APPUPDATE_HOST` default → `updates.akibrowser.invalid`; new `postimport` step rewrites the zen-browser.app welcome/what's-new/release-notes/download URLs Surfer bakes into branding prefs. |
| 6 | `branding: replace Zen logos …` | All branding icons replaced with marked "AKI" placeholders (same names, formats, pixel sizes). Zen logos in `docs/assets` removed. `docs/branding-placeholders.md` lists every file needing real art. |
| 7 | `rebrand: rename build identity …` | **Binary `aki`**, **app id `aki`**, **profile `~/.aki` / `%APPDATA%\aki`**, app basename `Aki`, vendor `AkiBrowser`, distribution id `app.akibrowser`, Flatpak id `app.akibrowser.aki`. Desktop entry renamed `aki.desktop`. CI packaging globs that match app-named output follow the rename. |

## Kept on purpose

- `LICENSE` (MPL 2.0) and every MPL file header — untouched.
- Visible "Based on Zen Browser" credit — in the README and the About dialog.
- No Mozilla/Firefox trademark used as the product name or logo. File names
  like `firefox.ico`/`firefox.icns` are build-system requirements, not shown
  to users; their contents are placeholders.
- Internal code names: `src/zen/`, the 213 `zen.*` preference keys, 678
  `zen-*` Fluent IDs, ~193 `Zen*` JS/C++ identifiers, ~1,100 `.zen-*` CSS
  names. Renaming them has no user-visible effect and would break every merge
  from upstream Zen. (Your decision: "keep src/zen".)

## What I could NOT test here

This environment can't build Firefox (needs the downloaded Gecko source, tens
of GB and hours). So the following are **unverified**:

- A full `npm run init && npm run build` under the Aki name.
- That the built app shows "AkiBrowser" everywhere and stores its profile at
  `~/.aki`.
- The `postimport` URL-rewrite script against a real generated branding file
  (it was tested against a copy of Surfer's branding template and is
  idempotent, but not against a live import).
- Windows/macOS packaging.

What I did check: YAML parses for every workflow, `surfer.json` is valid JSON,
all en-US `.ftl` files parse with zero junk entries, placeholder icons keep the
original formats and sizes (multi-size ICO/ICNS included).

## What you must do locally

1. **Replace the placeholder icons** with real Aki art — see
   `docs/branding-placeholders.md` (list of every file, format, size).
2. **Run a build** on Linux (and/or Windows): `npm install`, `npm run init`,
   `npm run build`, `npm start`. Confirm the About dialog, window title,
   taskbar/dock icon and profile path (`~/.aki`) are all Aki.
3. **Known remaining Zen couplings in CI** (the release pipeline still targets
   Zen's infrastructure and won't run as-is):
   - `build.yml` pushes to `zen-browser/updates-server`, `windows-binaries`,
     `release-utils`, `flatpak`, `flathub/app.zen_browser.zen`, and uses
     Blacksmith runners + Zen secrets (`DEPLOY_KEY`, signing certs).
   - Inter-job artifact *labels* are still `zen.linux-*.tar.xz`,
     `zen.installer.exe`, `zen.macos-universal.dmg`, `zen-$ARCH.AppImage`.
     They're internally consistent (upload label = download label), so they
     don't break the build; they're just cosmetic. Rename when you set up your
     own release flow.
   - The Flatpak manifest now uses `app.akibrowser.aki` and points at this
     repo's releases, but a real Flatpak build also needs your own flatpak
     metadata archive (the old one came from `zen-browser/flatpak`) and
     published GitHub releases.
   - Set up (or keep disabled) an AkiBrowser update server before re-enabling
     auto-updates; today the host is `.invalid` on purpose.
   - `sync-upstream.yml` / `sync-external-patches.yml` assume Zen secrets.
