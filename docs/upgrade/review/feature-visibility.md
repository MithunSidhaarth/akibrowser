# Aki feature-visibility audit

**What:** every feature in `docs/aki-features.md` §1–16 (plus the v2 table), checked
in a **real build** for: (a) does the code load without a console error,
(b) is there a visible UI entry point, (c) default on/off.

**Build audited:** Aki 1.0, buildID `20261221113349` = the newest **green**
Windows installer (`Windows installer (manual build)` run `50789493562`, sha
**`5826f8f`**). Extracted and run **headless over Marionette** in a throwaway
profile. The CEO's running Aki and `%APPDATA%\aki` were never touched.

**Important build caveat:** this installer sha **predates** the two fixes just
merged into `4e6bc1f` (AI-off-by-default, disable-default-browser-agent) and the
newer features whose prefs read `(unset)` below (Rail, Start-theme MCP, Customize
presets). So some findings here are "fixed in `4e6bc1f`, not yet built into an
installer." Re-run this audit on the next green installer.

**Method verdicts:**
- **VISIBLE** — a real, surfaced control a user can find.
- **HIDDEN** — loads fine, but no discoverable entry point (shortcut-only or
  automatic). For many safety features this is *by design*; those are marked.
- **BROKEN** — a console error, doesn't load, or a default that stops it working.

**Hard signals:** `0` Aki/Zen console errors at startup. 3 default spaces
(Job/Work/Home) created. Start page loads on new tab. All design `:root` gates
applied. Screenshots in `probe-out/` (A startup, B start page, C settings).

---

## Summary table

| # | Feature | Loads? | Entry point (where) | Default | Verdict |
|---|---------|--------|---------------------|---------|---------|
| 1 | Start page + themes | yes | New tab + home; theme picker in Settings → Appearance | theme `quiet`, on | **VISIBLE** |
| 2 | Sleep Saver | yes (AkiStats) | automatic + batch note in sidebar | `sleep-saver.enabled=true` **but `browser.tabs.unloadOnLowMemory=false`** | **BROKEN** (trigger pref off → won't unload) |
| 3 | Mac window controls | yes (`:root[aki-window-controls=mac]`) | top-right caption buttons | `mac=true`, **`autohide=true`** | **VISIBLE** (but hidden at rest — autohide on) |
| 4 | Clean sidebar + 3 spaces | yes | sidebar; Job/Work/Home pills w/ icons+tints | `first-run=Job,Work,Home`, `clean=true` | **VISIBLE** |
| 5 | Dawn palette / canvas / spring | yes (root attrs set) | ambient (chrome tint, inset, motion) | all on | **VISIBLE** |
| — | Welcome screen | not captured | first-run only | `firstrun.done=false` | **NEEDS-VERIFY** |
| 6 | Now playing (waveform + pill) | yes | tab waveform + urlbar pill (appear when audio plays); Settings toggles | both on | **VISIBLE (conditional on media)** |
| 7 | Launchpad themes (quiet/columns/board) | yes | Settings → Appearance → Start page | part of §1 | **VISIBLE** |
| 9 | Aki AI | yes | urlbar sparkle (visible), context/tab menus, Alt+Shift+A/S/R/X | **`ai.enabled=true`** ← should be false | **VISIBLE** (wrong default; fixed in `4e6bc1f`) |
| 10 | Design polish | yes (`:root[aki-polish]`) | ambient | on | **VISIBLE** |
| 11 | Launch animation | not captured (first-window, transient) | — | `launch.enabled=true` | **NEEDS-VERIFY** |
| 12·S1 | Volume booster | yes | tab menu "Volume…", Alt+Shift+V, boost panel | on | **VISIBLE** |
| 12·S2 | Strict shield | yes | **shield toolbar button** (28×28), right-click relax, Alt+Shift+K | on | **VISIBLE** |
| 12·S5 | Expiring permissions | yes | Settings only | `permission-expiry=hour` | **HIDDEN** (by design) |
| 12·S6 | Clean links | yes | automatic | `links.unwrap=true` | **HIDDEN** (by design) |
| 12·S7 | No cookie banners | yes | automatic | `cookiebanners.mode=1` | **HIDDEN** (by design) |
| 12·S8 | Safe downloads | yes | automatic sheet | `risky-sheet=true` | **HIDDEN** (by design) |
| 12·S9 | Password health | yes | weekly, automatic → toast | on | **HIDDEN** (by design) |
| 12·F1 | Media hub | yes | Alt+Shift+M + panel (no button) | — | **HIDDEN** (shortcut-only) |
| 12·F3 | Highlights & notes | yes | right-click `aki-highlight`, Alt+Shift+H/J | — | **VISIBLE** |
| 12·F5 | Shelf | yes | drag / Alt+Shift+B (element hidden until used) | `shelf.enabled=true` | **HIDDEN** (shortcut/drag-only) |
| 12·F6 | Dark everywhere | yes | right-click `aki-dark-site`, Alt+Shift+D, Settings | `dark.mode=system` | **VISIBLE** |
| 12·F7 | Video tools | yes | page keys S/D/R (no chrome entry) | `video.keys=true` | **HIDDEN** (page keys-only) |
| 12·F8 | Space snapshots | yes | Alt+Shift+Y + space menu | `snapshots.evening=true` | **HIDDEN** (shortcut/menu) |
| 12·R3 | Typed-text rescue | yes | Settings (opt-in) | **`undo.text=false`** | **HIDDEN** (off by design) |
| 12·R7 | Dead-link rescue | yes | automatic bar | `deadlink.enabled=true` | **HIDDEN** (by design) |
| 12·Look | Night orbit look | yes (`:root[aki-look=orbit]`) | ambient; Settings | on | **VISIBLE** |
| 12·X1–X4 | Line icons / tint / motion | yes | ambient; Settings | `line-icons=true`, `site-tint=false` | **VISIBLE** (line icons) |
| 13 | Customization presets | **not in build** | Settings | `customize.preset` **(unset)** | **NOT-IN-BUILD** (added after `5826f8f`) |
| 14 | Start-theme MCP | **not in build** | Settings | `newtab.mcp.enabled` **(unset)**, off by design | **NOT-IN-BUILD** |
| 15 | The Rail | **not in build** | collapsed sidebar | `v2.rail` **(unset)**, off by design | **NOT-IN-BUILD** |
| 16 | Aki for Android | n/a | separate app | — | **N/A** (not this desktop build) |

---

## Cross-cutting issues (ranked by user impact)

1. **Sleep Saver won't trigger (BROKEN).** Live `browser.tabs.unloadOnLowMemory=false`
   though `prefs/zen/aki-features.yaml` sets it `true` and `aki.sleep-saver.enabled=true`.
   The module loads (AkiStats present) but with the OS-unload trigger off, tabs
   won't auto-unload, so the "resting" notes + freed-memory stats never fire.
   Root-cause candidate: another pref file or Gecko default overriding the yaml,
   or the yaml value not compiling. Owner: whoever owns Sleep Saver + prefs.
2. **"Managed by your organization" banner is showing** (screenshot C) across
   Settings. The managed/policies-banner suppression isn't working in this build
   (policies.json baseline: NoDefaultBookmarks + uBO ExtensionSettings). User-
   visible and off-brand. Owner: policy/installer thread.
3. **Aki AI is ON by default** (`ai.enabled=true`): every AI surface shows on a
   clean install, contradicting the W6 off-by-default decision. **Already fixed
   in `4e6bc1f`** (my `fix/ai-off-default` + `fix/ai-fallback-false`); just not
   built into an installer yet. Verify on the next green installer.
4. **Window controls hidden at rest** (`autohide=true` by default): the traffic-
   light buttons only fade in on hover. `docs/aki-features.md` §3 says autohide
   defaults *off*. Either the doc or the default is wrong — decide which.
5. **Doc/default drift:** `aki.newtab.theme` default is `quiet` (doc §1 says
   `launchpad`). Minor; fix the doc.
6. **Benign console warning:** `AIWindow.sys.mjs:443 "unreachable code after
   return statement"` (and one in `drag-and-drop.js`). Warnings, not errors; no
   feature impact, but worth a cleanup pass.

## Hidden-but-high-value (candidates for a visible entry point)

The Manager/Designer decide fixes; ranked by how much a user would want to find them:
1. **Media hub (F1)** — shortcut-only (Alt+Shift+M). High value; deserves a button
   (the urlbar media pill could open it).
2. **Space snapshots (F8)** — shortcut + space menu only.
3. **Shelf (F5)** — only appears on drag / Alt+Shift+B; no resting affordance.
4. **Video tools (F7)** — page keys only; no hint they exist.

The "by design" automatic/Settings-only items (S5–S9, S6/S7, R3, R7) are correctly
invisible — surfacing them would add noise, not value.

---

*Generated 2026-12-22 from build `5826f8f`, headless Marionette probe. Screenshots
and raw signals: `docs/upgrade/review/probe-out/` (startup, start page, settings).
AI was ON in this build only because it predates `4e6bc1f`.*
