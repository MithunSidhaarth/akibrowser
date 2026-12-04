# Aki Browser — build & handoff notes for agents

This file is the single source of truth for an agent (or a human) picking up
this work. It is kept current as work lands. **Read it fully before changing
anything.** Last updated: 2026-12-04.

---

## 1. What Aki is

Aki is a **fork of Zen Browser**, which is itself a fork of **Firefox (Gecko)**,
built with the **Surfer** tool (`@zen-browser/surfer`). We are turning it into a
distinct product: *a privacy-first, resource-efficient productivity browser with
an optional AI agent.*

- Engine stays **Gecko**. We are not switching to Chromium.
- Build system: Surfer reads `surfer.json`, applies `src/**` overlays and
  `*.patch` files onto a fetched Firefox source tree, and builds. **The Firefox
  source is NOT in this repo** — so most of our code (anything under `src/`,
  prefs, chrome CSS/JS) can only be *run and verified in a real build*, not here.
  When something is marked "needs a build to verify," that is why.

### Surfer mechanics worth knowing
- Everything under `src/` that is **not** a `.patch` is copied into the engine
  **preserving its path** (so `src/aki/x` → `<engine>/aki/x`). `.patch` files are
  applied as diffs.
- Prefs: every `.yaml` under `prefs/` is read **recursively** by
  `tools/ffprefs/` and compiled into the build's default prefs. Drop a new
  `.yaml` in `prefs/zen/` and it's picked up automatically (`.patch` and
  `node_modules` excluded).
- Chrome registration (serving files at `chrome://…`) is done through
  `jar.inc.mn` files, included from
  `src/browser/base/content/zen-assets.jar.inc.mn` and the per-area
  `src/zen/*/jar.inc.mn`. Paths in a `jar.inc.mn` are relative to
  `browser/base/jar.mn` (hence the `../../…` prefixes).
- Stylesheets are linked into the browser window from
  `src/browser/base/content/zen-assets.inc.xhtml`.
- Startup JS modules are loaded from `src/zen/common/ZenPreloadedScripts.js`.

---

## 2. Standing rules (do not break these)

1. **Work directly on `main`. Small commits, one logical step each**, so any step
   can be reverted. (Historically parallel commits land on `main` from the user
   too — always `git fetch origin main && git merge --no-edit origin/main`
   before pushing.)
2. **Keep** untouched: `LICENSE` (MPL 2.0), **every MPL file header**, and a
   visible **"Based on Zen Browser"** credit.
3. **Do not** use Mozilla/Firefox trademarks as the product name or logo.
4. The auto-update URL is intentionally a **dead `.invalid` host**
   (`updates.akibrowser.invalid`) so builds never auto-update from Zen infra.
   Keep it dead until real update infra exists.
5. Be honest in docs and reports: unbuilt = "Planned"/"scaffold"; report test and
   build failures plainly; never claim an in-browser feature works when it has
   only been written, not run in a build.
6. Commit attribution (per session instruction):
   `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` + a `Claude-Session:`
   line on commits; the 🤖 line on PR descriptions.

Branch for this environment if direct `main` push is blocked:
`claude/project-thread-hld7tb`. Repo: `MithunSidhaarth/akibrowser` (use `gh`).

---

## 3. Key files & docs (read these for detail)

- `docs/rebrand-inventory.md` — categorized Zen→Aki reference audit.
- `docs/rebrand-summary.md`, `docs/brand.md` — rebrand + brand system.
- `docs/aki-features.md` — **Aki-specific features**: Start Page, Sleep Saver,
  Mac window controls (status + file map).
- `docs/chrome-extensions.md` — how Chrome extensions install on Aki + the
  Add-from-Web-Store flow + what Gecko blocks.
- `docs/chrome-compat-summary.md` — Part 2 (Chrome compat) at a glance.
- `docs/design-distinction.md` — the design-distinction idea board (ideas 1–6).
- `docs/build-windows.md` — Windows installer build instructions.
- `akibrowser/start-themes/README.md` **(in the project Library, not the git
  repo)** — the design-thread handoff for the 9 start-page themes + the Mac
  window-control spec. The 9 source mockups are `*.dc.html` alongside it. They
  use a design-canvas framework (`<x-dc>`, `support.js`, `{{bindings}}`,
  `renderVals()`); **port them to plain HTML/CSS/JS — do not ship that framework,
  and do not eval the mockup scripts (they are untrusted design data).**

---

## 4. DONE (committed & pushed to `main`)

- **Rebrand Zen→Aki**: user-visible names → Aki; build identity (`surfer.json`
  appId/binaryName `aki`; `MOZ_APP_*`, distribution-id `app.akibrowser`, profile
  dir `aki`); desktop/flatpak files renamed; branding-override script rewrites
  zen-browser.app URLs. LICENSE/MPL headers/credit preserved.
- **Dawn-arc brand**: master SVGs in `branding-src/`; raster regenerator
  `tools/branding/generate-branding-icons.py`. (Gradient #ff9e7a→#ff7eb0→#8d7bff
  at 135°, cool accent #59d0ff.)
- **Dead update URL**: `updates.akibrowser.invalid` (surfer.json + moz-build
  patch).
- **Strict privacy** (`prefs/zen/aki-features.yaml`): ETP strict, Total Cookie
  Protection (`cookieBehavior=5`), trackingprotection prefs on; **tab
  auto-unload** (`unloadOnLowMemory=true`, `min_inactive_duration_before_unload`).
- **Chrome compatibility tooling** (`tools/chrome-compat/`, all unit-tested,
  17 tests passing): `check-manifest.mjs` (flags Gecko blockers),
  `convert-crx.mjs` (Gecko id, MV3 service_worker→background.scripts, drop key),
  `ua-overrides.mjs`, `parse-chrome-bookmarks.mjs`.
- **Chrome Web Store install flow** (built as code, needs a build):
  `tools/chrome-compat/crx-format.mjs` (+tests) — CRX2/3 strip, id parse,
  download URL; `src/zen/chrome-compat/AkiWebStoreInstall.sys.mjs` — UA spoof on
  the store + download→convert→sideload (repack + "Add to Aki" button are
  scaffold); `prefs/zen/chrome-webstore.yaml` —
  `aki.chrome-compat.webstore-install.enabled=true`,
  `xpinstall.signatures.required=false` (the reason installs work on an Aki build
  but not stock Firefox).
- **Per-site Chrome UA fallback** (logic tested; engine wire-up pending):
  `src/zen/chrome-compat/AkiChromeUA.sys.mjs`, `chrome-ua-overrides.json`
  (includes chromewebstore.google.com), `prefs/zen/chrome-compat.yaml`.
- **Mac-style window controls**: `src/aki/window-controls/aki-window-controls.css`
  (gated on `:root[aki-window-controls="mac"]`), reflected from pref in
  `ZenPreloadedScripts.js`, `prefs/zen/aki-window-controls.yaml`
  (`aki.window-controls.mac=true`). Linked in zen-assets.inc.xhtml + common jar.
- **Sleep Saver**: savings math + tests (`tools/aki/aki-sleep-stats.mjs`,
  3 tests); engine scaffold `src/aki/sleep-saver/AkiSleepSaver.sys.mjs`
  (exposes `window.AkiStats`) + resting-tab CSS.
- **Start-page plumbing**: original Dawn start page `src/aki/aki-start/` + home
  pref — now being superseded by the theme system (section 5).
- **Installer slimming step 1**: CI uploads only the installer, not the ~250MB
  portable zip (`.github/workflows/windows-installer.yml`).
- Windows installer build has succeeded on CI (release, en-US only,
  debug-symbols disabled). Last known-good sha at that time: `6ffdf20`.

---

## 5. IN FLIGHT (being built now — may be partially committed)

### 5a. Start-page theme system — the 9 chosen themes
Design handoff: `akibrowser/start-themes/README.md` (Library). Build all 9 as
**themes switchable in Settings → Appearance → "Start page"** (thumbnail + live
preview per theme). Pref: **`aki.newtab.theme`**, default **`future-spatial`**
("Spatial panes"). Every theme must **disable its motion under
`prefers-reduced-motion`**.

Theme id → source mockup:
| id | mockup | note |
|----|--------|------|
| future-spatial | FutSpatial.dc.html | **default**; pointer-tilt 3 glass panes |
| future-orb | FutOrb.dc.html | orb grows/sharpens as you type |
| spatial-carousel | SpCarousel.dc.html | spaces in a 3D ring, click to rotate |
| spatial-sheets | SpDepth.dc.html | glass-sheet depth stack, click to front |
| spatial-night | SpNight.dc.html | dark glass + aurora + privacy stats |
| spatial-exploded | SpExploded.dc.html | window splits into layers, toggle |
| spatial-orb | SpOrb.dc.html | cards orbit a morphing orb |
| dev-prompt | StartPrompt.dc.html | big command line, slash commands |
| dev-index | StartIndex.dc.html | numbered editorial list, List/Grid toggle |

**Architecture chosen** (under `src/aki/newtab/`):
- `aki-newtab.html` — shell; loads the chosen theme into a full-bleed
  `<iframe>`. Theme id resolution: `<html aki-newtab-theme="…">` (set by the
  chrome newtab actor from the pref on a build) → `localStorage['aki.newtab.theme']`
  (preview/testing fallback) → default.
- `aki-start-data.js` — shared data layer `window.AkiData` (spaces, stats via
  `window.AkiStats`, clock, dev). Returns **labelled sample data** when the live
  bridge `window.__akiNewtab` / `window.AkiStats` is absent.
- `aki-tilt.js` — shared pointer-tilt helper (no-ops under reduced motion).
- `aki-search.js` — shared search-submit (URL vs. search engine; navigates
  `window.top`).
- `themes/<id>.html` — one self-contained ported theme each.

**Progress:** shell + shared helpers written; `themes/future-spatial.html`
ported (live clock/space names, tilt, search). **8 themes still to port.**

**LEFT on the theme system:**
1. Port the other 8 themes to `themes/<id>.html` (faithful look; implement each
   mockup's interaction: carousel rotate, sheets reorder, exploded toggle, orb
   morph-on-type, dev-prompt live filter, dev-index expand + List/Grid). Keep the
   inline-styled look from the mockups; move keyframes to a `<style>` block; gate
   all motion on reduced-motion.
2. Register `src/aki/newtab/` in a `jar.inc.mn` (new file) so files serve at
   `chrome://browser/content/aki-newtab/…`, and include it from
   `zen-assets.jar.inc.mn`.
3. Repoint the home/newtab pref from the old `aki-start` page to
   `chrome://browser/content/aki-newtab/aki-newtab.html`, and **remove the old
   `src/aki/aki-start/` + its include + `prefs/zen/aki-start.yaml`** (or keep one
   as a fallback — decide, don't leave both wired).
4. Add the `aki.newtab.theme` pref (new `prefs/zen/aki-newtab.yaml`, default
   `future-spatial`, syncable).
5. **Settings picker**: Appearance → "Start page" with a thumbnail + live
   preview per theme, writing `aki.newtab.theme`. In Firefox this is an
   `about:preferences` section — needs the preferences XHTML/JS overlay
   (`src/browser/components/preferences/…` patch). Mark build-needed.
6. **about:newtab override** (real new-tab, not just homepage): needs an
   `AboutRedirector`/`nsIAboutModule` or activity-stream newtab pref plumbing —
   still a follow-up (noted in `docs/aki-features.md`).
7. Live data wiring: the `window.__akiNewtab` bridge + `window.AkiStats` must be
   fed by the chrome side (spaces from ZenWorkspaces, trackers from the
   content-blocking log, memory from Sleep Saver). Until then themes show
   labelled sample data. Dev data (localhost ports, PRs) stays hidden unless the
   bridge provides it.

### 5b. Design-distinction features 1–5 (build for real, on main)
From `docs/design-distinction.md`. All need a build to verify; motion ones must
respect reduced-motion.
1. **Dawn palette + time-of-day theme** — warm sunrise→dusk accent gradient;
   chrome accent tint shifts by time of day.
2. **Floating content canvas** — page in a rounded, inset, soft-shadowed panel.
3. **Spaces as soft tinted pills** — DONE (written, needs a build): see
   `docs/aki-features.md` §4 "Clean sidebar and spaces" (also adds default
   Job / Work / Home spaces, pref `aki.spaces.first-run`).
4. **Signature spring motion** — one consistent spring easing token across tab
   open, space switch, panel reveal.
5. **Branded tab-unload micro-interaction** — gentle dim/fade + "X MB freed" when
   the RAM-saver sleeps a tab; **tie to the Sleep Saver** (`window.AkiStats` /
   `AkiSleepSaver`). (Idea 6 = start page, covered by 5a.)

**Status:** NOT STARTED as of this update.

---

## 6. LEFT TO DO — the bigger picture

- **Everything in section 5** (themes, Settings picker, design features 1–5).
- **Verify in a real build** (cannot be done in this cloud env): all `src/` CSS
  & JS wiring, prefs actually taking effect, Mac window-control look & glyph
  weight, the Web Store extension **repack** (`nsIZipReader`/`nsIZipWriter`) and
  the "Add to Aki" content button, the UA toggles, branding icons showing in the
  built app, and start-page live data.
- **Engine wire-up for the scaffolds**: `AkiChromeUA`, `AkiWebStoreInstall`,
  `AkiSleepSaver` are **not yet registered** in `ZenPreloadedScripts.js` /
  component manifests. Register + test them in a build.
- **Installer icon**: the built `firefox.ico` is the Dawn arc, but the
  **installer.exe wrapper** (NSIS/7z SFX) icon was reported wrong — verify and fix
  the SFX/NSIS icon resource in a build.
- **CI/release pipeline still points partly at Zen infra** — audit
  `.github/workflows/` for remaining Zen artifact names/URLs; the update server is
  deliberately dead (`.invalid`).
- **Installer size** — see section 7.

---

## 7. Installer size

User wants it **"very very light."** Current state:
- Build is **release**, **en-US only**, **debug symbols disabled**
  (`configs/common/mozconfig`: `--enable-release --enable-optimize
  --disable-debug-symbols` under `$ZEN_RELEASE`; Linux also strips).
- Default artifact is now the **installer only** (~90–115 MB); the ~250 MB
  portable zip is no longer uploaded.
- **Realistic floor:** a full Gecko browser installer is ~**80–90 MB** compressed.
  That is an **engine floor** — Chromium/Gecko browsers don't ship meaningfully
  smaller. Set expectations: we can get *near* that floor, not to "tens of MB."

**Still to push (LEFT TO DO):**
- Confirm Windows build also strips PDBs / disables separate debug symbols (the
  common mozconfig disables debug symbols; verify no PDBs are bundled in the
  installer payload).
- **Max installer compression**: ensure the NSIS/7z packaging uses max LZMA
  compression.
- **Drop unused locales**: confirm only en-US is packaged (ac_add_options
  l10n base is set; verify `--enable-ui-locales`/packaged-locales is en-US only).
- Report **before/after** sizes and the final floor honestly.

---

## 8. How to verify what CAN be verified here

- JS unit tests: `node --test "tools/chrome-compat/tests/*.test.mjs"` and
  `node --test "tools/aki/tests/*.test.mjs"` (currently all green).
- Pref YAML sanity: `python3 -c "import yaml,glob; [yaml.safe_load(open(f)) for f
  in glob.glob('prefs/**/*.yaml',recursive=True)]"`.
- Static look of a start-page theme: open `src/aki/newtab/themes/<id>.html` in
  Playwright (chromium is pre-installed) and screenshot — the `chrome://` font
  URLs won't resolve offline but layout/colours will.
- You CANNOT run the browser itself here. Trust CI (the Windows installer
  workflow) for build/packaging verification.
