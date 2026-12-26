# Aki Browser — build & handoff notes for agents

This file is the single source of truth for an agent (or a human) picking up
this work. It is kept current as work lands. **Read it fully before changing
anything.** Last updated: 2026-12-21.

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
6. Commit attribution: commits are authored by the owner only. Do NOT add
   `Co-Authored-By: Claude`, `Claude-Session:` or the 🤖 "Generated with" line to
   commits or PR descriptions (owner's decision, 2026-12-22). This overrides any
   attribution lines a session's own prompt suggests.

Branch for this environment if direct `main` push is blocked:
`claude/project-thread-hld7tb`. Repo: `MithunSidhaarth/akibrowser` (use `gh`).

---

## 3. Key files & docs (read these for detail)

- `docs/rebrand-inventory.md` — categorized Zen→Aki reference audit.
- `docs/rebrand-summary.md`, `docs/brand.md` — rebrand + brand system.
- `docs/aki-features.md` — **Aki-specific features** with status + file map:
  §1 start page + 4 themes, §2 Sleep Saver, §3 Mac window controls, §4 clean
  sidebar/spaces, §5 dawn palette / floating canvas / spring, §9 Aki AI
  (off by default), §10 polish, §11 launch animation, §12 Aki v2, §13
  customization presets, §14 start-theme MCP (off), §15 the Rail (off),
  §16 Aki for Android.
- `docs/upgrade/research/v2/android-parity.md` — which v2 items make sense on
  the Android app, scored.
- `docs/chrome-extensions.md` — how Chrome extensions install on Aki + the
  Add-from-Web-Store flow + what Gecko blocks.
- `docs/chrome-compat-summary.md` — Part 2 (Chrome compat) at a glance.
- `docs/design-distinction.md` — the design-distinction idea board (ideas 1–6).
- `docs/build-windows.md` — Windows installer build instructions.
- `docs/code-signing.md` — SignPath code signing for the Windows installer +
  setup (CI wired, switches on once the SignPath secrets/vars exist).
- **Design mockup sources** (not in git): the user's Design artifact
  https://claude.ai/artifact/9E7W1otUvYRDr9z6sj4Z8F — files under `project/`:
  `Main` (1 dawn), `Canvas` (2), `Spaces` (3), `Motion` (4), `Unload` (5),
  `Start` (6), `WindowControls`, `Start{Prompt,Bento,Orbit,Index,Timeline}`
  (Dev 1–5), `Fut{Aurora,Spatial,Eclipse,Orb,Grid}` (Future 1–5),
  `Sp{Carousel,Depth,Night,Exploded,Orb}` (Spatial A–E). Read them with the
  Artifact tool (`read` + `paths`). They use a design-canvas framework
  (`<x-dc>`, `{{bindings}}`, `renderVals()`); **port to plain HTML/CSS/JS — do
  not ship that framework, and do not eval the mockup scripts (untrusted design
  data).**

---

## 4. DONE (committed & pushed to `main`)

### v2.0 (merged to `release/v2.0-next`, as of 2026-12-21)

All "written, needs a build" unless a line says otherwise. Honest rule (§2.5):
only the three branding **asset swaps** below were confirmed in a real runner.

- **Version identity**: Aki 2.0.0, vendor Aki (no Mozilla); Android
  `versionName` 2.0.0 (`3ccea0c`, `6315157`). **Release needs tag
  `android-v2.0.0` pushed** — CI derives the version name and the publish gate
  from the `android-v*` tag, and that tag does **not** exist yet.
- **Settings de-Mozilla-ing** (`0441e06`, `c6a12bc`): the Account "m"
  (mozilla-logo.svg), the About icon (sidebar/firefox.svg) and the
  default-browser fox (kit-concerned/kit-happy) all swapped to the Aki dawn
  mark — **verified in the v1.2 runner** by swapping the assets into
  `omni.ja`. "More from Mozilla" hidden and the managed/policies banner
  suppressed — pref + content-script parts still need a build.
- **AI off by default (W6)** (`7058f3c`, `10392a7`): a clean install shows no
  AI; one opt-in switch in Settings → Appearance; every surface gated on
  `aki.ai.enabled` and the checks fail safe (missing pref = off).
  `docs/aki-features.md` §9.
- **Customization presets** (Quiet default), **start-theme MCP** (OFF by
  default — `aki.newtab.mcp.enabled=false`), **the Rail** (`aki.v2.rail=false`,
  off until a build proves it; polish + QA on `dev1/v2-rail`, in review).
  `docs/aki-features.md` §13–15.
- **Aki for Android**: Appearance (theme + accent) and URL-level session
  restore; GeckoView + Compose, **device-verify** (no Kotlin compiler in this
  env). `docs/aki-features.md` §16, `docs/upgrade/research/v2/android-parity.md`.

### v1.x and rebrand

- **Rebrand Zen→Aki**: user-visible names → Aki; build identity (`surfer.json`
  appId/binaryName `aki`; `MOZ_APP_*`, distribution-id `app.akibrowser`, profile
  dir `aki`); desktop/flatpak files renamed; branding-override script rewrites
  zen-browser.app URLs. LICENSE/MPL headers/credit preserved.
- **Dawn-arc brand**: master SVGs in `branding-src/`; raster regenerator
  `docs/upgrade/design/_tools/build-package.mjs` (the old generator was removed). (Gradient #ff9e7a→#ff7eb0→#8d7bff
  at 135°, cool accent #59d0ff.)
- **Dead update URL**: `updates.akibrowser.invalid` (surfer.json + moz-build
  patch).
- **Strict privacy** (`prefs/zen/aki-features.yaml`): ETP strict, Total Cookie
  Protection (`cookieBehavior=5`), trackingprotection prefs on; **tab
  auto-unload** (`unloadOnLowMemory=true`, `min_inactive_duration_before_unload`).
- **Chrome compatibility tooling** (`tools/chrome-compat/`, all unit-tested,
  22 tests passing): `check-manifest.mjs` (flags Gecko blockers),
  `convert-crx.mjs` (Gecko id, MV3 service_worker→background.scripts, drop key),
  `ua-overrides.mjs`, `parse-chrome-bookmarks.mjs`.
- **REMOVED in RC1 (2026-12-20).** **Chrome Web Store install flow** (kept here as history; the in-browser installer and
  its signature-off pref are gone, `xpinstall.signatures.required` stays on):
  `tools/chrome-compat/crx-format.mjs` (+tests) — CRX2/3 strip, id parse,
  download URL; `src/zen/chrome-compat/AkiWebStoreInstall.sys.mjs` — UA spoof on
  the store + download→convert→**repack (nsIZipReader/Writer, written)**→
  sideload; `prefs/zen/chrome-webstore.yaml` —
  `aki.chrome-compat.webstore-install.enabled=true`,
  `xpinstall.signatures.required=false` (the reason installs work on an Aki build
  but not stock Firefox).
- **REMOVED in RC1 (2026-12-20).** **Per-site Chrome UA fallback** (history; `general.useragent.override.<host>` is read by nothing, research F):
  `src/zen/chrome-compat/AkiChromeUA.sys.mjs`, `chrome-ua-overrides.json`
  (includes chromewebstore.google.com), `prefs/zen/chrome-compat.yaml`.
- **Mac-style window controls**: `src/aki/window-controls/aki-window-controls.css`
  (gated on `:root[aki-window-controls="mac"]`), reflected from pref in
  `ZenPreloadedScripts.js`, `prefs/zen/aki-window-controls.yaml`
  (`aki.window-controls.mac=true`). Linked in zen-assets.inc.xhtml + common jar.
- **REMOVED in RC1 (2026-12-20).** **Chrome-compat modules registered** (history): `src/zen/chrome-compat/moz.build`
  ships `AkiChromeUA` + `AkiWebStoreInstall` as `resource:///modules/aki/…`
  (added to `src/zen/moz.build` DIRS); `chrome-ua-overrides.json` served via
  `src/zen/chrome-compat/jar.inc.mn`; both `init()` once from
  `ZenPreloadedScripts.js`.
- **Start page: 4 switchable themes** (RC1: the other 14 themes were cut on 2026-12-20; kept `quiet` (default), `launchpad`, `columns`, `workbench`). Originally 9 themes: (`src/aki/newtab/`, chrome
  `chrome://browser/content/aki-newtab/`): all 9 ported from the mockups
  (Spatial A–E, Future 2+4, Dev 1+4 — the user's choice); live-data bridge;
  home page + new tab (`AboutNewTab.newTabURL`); **Settings → Appearance →
  Start page** picker with thumbnails + live preview (`src/zen/settings/`);
  prefs in `prefs/zen/aki-newtab.yaml` (`aki.newtab.theme` default
  `quiet`, synced; `aki.newtab.enabled`). Old `src/aki/aki-start/`
  removed. Details: `docs/aki-features.md` §1.
- **Design features 1, 2, 4** (`src/aki/design/`, `prefs/zen/aki-design.yaml`):
  dawn time-of-day accent + chrome tint, floating content canvas, one spring
  token. `docs/aki-features.md` §5.
- **Design feature 3** (space pills) + default Job/Work/Home spaces + clean
  sidebar: done by the sidebar thread, `src/aki/sidebar/`, `docs/aki-features.md` §4.
- **Design feature 5 / Sleep Saver** (`src/aki/sleep-saver/AkiSleepSaver.mjs`):
  hooks `TabBrowserDiscarded` → setting/resting states + batch note
  "N tabs are resting. Undo"; `window.AkiStats.summary()` publishes tabs-rested
  and trackers-blocked for the start page. The note shows **no MB figure**: the
  tab's process is gone by the discard event, so the code deliberately counts
  tabs only, never "MB freed" (see the file header). Any "~100 MB per tab" number
  is an external estimate, not something Aki measures. `docs/aki-features.md` §2.
- **REMOVED in RC1 (2026-12-20).** **"Add to Aki" button** (history): `AkiWebStore` JSWindowActor,
  `src/zen/chrome-compat/actors/AkiWebStore{Child,Parent}.sys.mjs`, shipped via
  `FINAL_TARGET_FILES.actors`, registered in `ZenActorsManager.sys.mjs` for
  `chromewebstore.google.com`, gated on `aki.chrome-compat.webstore-install.enabled`.
  Relabels the store's "Add to Chrome" button (or adds a floating one).
- **Chrome API shim** (tested): `src/zen/chrome-compat/AkiChromeConvert.sys.mjs`
  maps `side_panel`→`sidebar_action` and adds `aki-chrome-shim.js` (chrome.sidePanel
  over sidebarAction, chrome.offscreen as a hidden background-page iframe). Used by
  both the Web Store installer and `convert-crx.mjs`; `tests/shim.test.mjs`.
- **Window-level Aki modules** are served from `chrome://browser/content/aki/`
  (`src/aki/jar.inc.mn`) and loaded per window on `load` from
  `ZenPreloadedScripts.js`.
- **Installer slimming step 1**: CI uploads only the installer, not the ~250MB
  portable zip (`.github/workflows/windows-installer.yml`).
- **Installer slimming step 2** (`fed68a5`): 7z main stream LZMA dictionary
  32→128 MB (`src/python/mozbuild/mozbuild/action/exe_7z_archive-py.patch`);
  installer CI copies only en-US strings (no firefox-l10n clone) and fails if a
  `.pdb` is in the payload.
- **CI off Zen infra**: `build.yml` jobs `release`, `prepare-flatpak`,
  `release-flatpak` (publish to zen-browser/* and Flathub) only run in
  `zen-browser/desktop`; scheduled Zen workflows were already disabled;
  `MOZ_SOURCE_REPO` points at the Aki repo.
- **Launchpad designs A–H** (2026-12-06; RC1 keeps `quiet`, `columns`, `board`, the rest cut; needs a
  build): 8 real-data start-page themes on a shared `AkiLive`/`AkiWidgets`
  layer. `docs/aki-features.md` §7.
- **Aki AI + design polish (v1, 2026-12-07, written, needs a build)**:
  right-click "Screenshot & ask <AI>" (user-chosen ChatGPT/Claude/Gemini/
  Perplexity, never auto-sends), Ask this page, TL;DR, Recall (on-device
  index), Tidy tabs, Rewrite; and six polish items behind
  `aki.design.polish`. `docs/aki-features.md` §9–10.
- **Launch animation** (2026-12-07, written, needs a build; RC1: capped at 1.2 s, skippable): Apple-style
  Dawn Line mark reveal on the first window, built from the user's motion kits
  (motionspec easings/endcard + Dawn Line colours/sweep). `src/aki/launch/`,
  `prefs/zen/aki-launch.yaml`, preview `tools/aki/launch-preview.html`.
  `docs/aki-features.md` §11.
- **Aki v2 (2026-12-11, written, needs a build; RC1 cut list below)**: 25 v2 items (volume booster
  — there is no speed "Booster"; strict shield, expiring permissions, clean links, no
  cookie banners, safe downloads, password health, media hub,
  highlights, shelf, dark everywhere, video tools, snapshots,
  one look + line icons/tint/motion) and
  Dead-link rescue. `src/aki/v2/`, `src/zen/aki-v2/`,
  `prefs/zen/aki-v2.yaml`. `docs/aki-features.md` §12.
- **REMOVED in RC1 (2026-12-20)**, per `docs/upgrade/plan.md` section 1: Rewind,
  Locked spaces, Ghost spaces, Page Watch, Capture studio, Compare tabs, Side
  apps, Beam (incl. its LAN server), Universal undo (tab/move/space parts; typed-text
  rescue stays, opt-in, off by default), the Aki cursor, UI sounds, the extra
  Look variants (only Night orbit stays), AkiChromeUA, the Chrome Web Store
  installer and "Add to Aki", 14 start themes, vendor-seeded quick tabs, and the
  idle timers they used. Also in RC1: CSP on the start page, theme store and
  Share menus hidden, IST fixed to UTC+5:30, tracker count fixed, and the new
  icon package (old `generate-branding-icons.py` removed).
- **uBlock Origin bundled via `policies.json`** (plan decision G, Dev 1; written,
  needs a build): on by default, allowed in private windows, update path through
  AMO. Not verified on YouTube; see `docs/upgrade/review/adblock-test.md`.
- Windows installer build has succeeded on CI (release, en-US only,
  debug-symbols disabled). Last known-good sha at that time: `6ffdf20`; latest green build: `d628691`
  (2026-12-05, run 47460941148) — built, but in-browser behaviour still unverified.
  **Everything after that sha has not been through a CI build yet.**

---

## 5. IN FLIGHT

Cutting **one v2.0 build** from `release/v2.0-next` (CEO: everything together,
one SHA). Still gating it: the Rail (`dev1/v2-rail`) is in adversarial review;
the Android Appearance branch (`feat/android-v2-parity`, reviewed clean) is
merging in. Nothing in §4's v2.0 block has run in a build yet. Branch-by-branch
review is tracked in `family.md` and `docs/upgrade/plan.md`.

---

## 6. LEFT TO DO

1. **Cut the v2.0 build** from `release/v2.0-next` and fix what breaks — the
   whole §4 v2.0 block is unbuilt. For the **Android** release, push tag
   **`android-v2.0.0`** first (CI keys the version name and the publish gate off
   the `android-v*` tag; it does not exist yet). For the **Windows installer**,
   run the installer workflow; everything since `6ffdf20` is unbuilt.
2. **Verify in a real build** (cannot be done in this cloud env):
   - start page on new tab + home; theme switching from Settings is live;
     real spaces show; `?theme=` previews render in the Settings iframe;
   - dawn accent/tint per phase (and that space themes still win), floating
     canvas, spring curves, reduced motion;
   - Sleep Saver states + batch note + Undo (`gBrowser.reloadTabs` on
     discarded tabs); tracker count from `nsITrackingDBService`;
   - Mac window-control look (RC1 default is the Dawn dots); the new icons
     (taskbar legible at 16 px, Start tiles);
   - launch animation at 1.2 s; CSP accepted on the chrome:// start page;
   - uBlock Origin installed, enabled and allowed in private windows.
3. **Installer .exe wrapper icon**: the final installer is Mozilla's prebuilt
   7-Zip SFX stub (`engine/other-licenses/7zstub/firefox/7zSD.Win32.sfx`) +
   the 7z payload, and that stub carried Firefox's icon. `windows-installer.yml`
   now swaps it for `configs/branding/release/firefox.ico` with rcedit v2.0.0
   under the CI's wine (user approved 2026-12-04). Verify on the next CI run.
4. ~~Verify "Add to Aki"~~ and ~~live dev data for the Dev themes~~: **removed in
   RC1** (feature and themes cut). A safe Web Store flow is an ideas-backlog item.
5. **New start themes** come from the Designer's specs (Ledger, Workbench).
6. **Non-en-US strings** for the new Settings entries (`aki-settings-startpage-*`
   in `zen-settings.ftl`) — other locales fall back to en-US.

---

## 7. Installer size

User wants it **"very very light."** Current state:
- **Release**, **en-US only** (no `MOZ_CHROME_MULTILOCALE`/ui-locales, and the
  installer CI now copies only en-US strings), **no debug symbols**
  (`--disable-debug-symbols`, `--disable-crashreporter`, no PDB copy; CI now
  fails if a `.pdb` lands in the payload).
- **Max compression**: 7z `-mx` with BCJ2 and the main LZMA stream at a 128 MB
  dictionary (was 32 MB). Expect a small gain (a few %), not a big one.
- Default artifact is the **installer only** (~90–115 MB before step 2); the
  ~250 MB portable zip is not uploaded.
- **Realistic floor:** a full Gecko installer is ~**80–90 MB** compressed. That
  is an engine floor; we can get *near* it, not to "tens of MB".
- **Measured 2026-12-05** (run 47460941148, sha `d628691`, after slimming
  step 2): installer artifact **88.3 MB** (92,614,123 bytes zipped). That is
  at the engine floor; further cuts need removing engine features.

---

## 8. How to verify what CAN be verified here

- JS unit tests: `node --test "tools/chrome-compat/tests/*.test.mjs"` and
  `node --test "tools/aki/tests/*.test.mjs"` (all green as of 2026-12-07).
- Pref YAML sanity: `python3 -c "import yaml,glob; [yaml.safe_load(open(f)) for f
  in glob.glob('prefs/**/*.yaml',recursive=True)]"`.
- Static look of a start-page theme: open `src/aki/newtab/themes/<id>.html` in
  Playwright (chromium is pre-installed) and screenshot; themes use system
  fonts, so what you see is close to the build. Thumbnails in
  `src/aki/newtab/thumbs/` were made this way (1040×680, reduced motion, 312×204 WebP).
- You CANNOT run the browser itself here. Trust CI (the Windows installer
  workflow) for build/packaging verification.

### Testing a real build without CI (Marionette smoke harness)

Once you have a built `aki.exe` (a CI artifact, or Dev 3's local runner at
`v12x\core\aki.exe`), two Node scripts drive it headless over Marionette
(Firefox's remote-automation protocol) and check it with no human clicking:

- `tools/aki/qa/smoke.mjs` — whole-browser smoke pass: screenshots (startup,
  new tab, the four start themes, light/dark, Settings, a private window),
  app/startup/tab/workspace/add-on facts, Aki & Zen console errors, and an
  ad-block check. Quits the browser at the end.
- `tools/aki/qa/rail-check.mjs` — the Rail (`aki.v2.rail`): toggle, folded/
  expanded widths, motion frame-times, the 1440 px breakpoint, reduced motion.

Both are Node-stdlib only (no `npm install`), write an output folder +
`summary.json`, and keep going when a step fails. Always use a **throwaway
profile**:

```sh
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 aki.exe --headless -marionette -no-remote \
  -profile <empty dir> --window-size=1366,768
node tools/aki/qa/smoke.mjs --out aki-smoke     # in another terminal
```

Full README: `tools/aki/qa/README.md`. **These ride the Rail branch
(`dev1/v2-rail`)** — not on `release/v2.0-next` until it merges.
