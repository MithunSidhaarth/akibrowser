# Aki-specific features

These are features built for Aki that do not exist in upstream Zen. They are
what make Aki its own product rather than a reskin.

Status legend: **Shipped** (wired into the build and working), **Scaffold**
(code present, not yet wired into the running browser / untested in-product),
**Planned** (designed, not built).

---

## 1. Dawn Start Page — *Shipped (as home page)*

A calm, dawn-themed start page that replaces the generic new-tab clutter with a
greeting, clock, a single focused search field, a small grid of quick links,
and a privacy stats footer ("trackers blocked today", "saved by sleeping
tabs").

**Files**

- `src/aki/aki-start/aki-start.html` — markup
- `src/aki/aki-start/aki-start.css` — dawn theme (gradient greeting, focus glow)
- `src/aki/aki-start/aki-start.js` — time-of-day greeting, live clock, quick
  links, search submit, workspace pills
- `src/aki/aki-start/jar.inc.mn` — registers the three files under
  `chrome://browser/content/aki-start/`
- `prefs/zen/aki-start.yaml` — sets the page as the home page / home button
  target (`browser.startup.homepage`, `browser.startup.page = 1`)

**Chrome registration**

`src/browser/base/content/zen-assets.jar.inc.mn` includes
`../../../aki/aki-start/jar.inc.mn`, so the page is served from the browser
chrome package at `chrome://browser/content/aki-start/aki-start.html`.

**Follow-up: replace the new-tab page too**

Right now the start page is set as the *home page* (shown on startup and when
the home button is pressed). Replacing the page shown for a brand-new tab
(`about:newtab` / `about:home`) is a separate mechanism — it needs an
`AboutRedirector` / `nsIAboutModule` override (or the activity-stream new-tab
pref plumbing), not just a homepage pref. That is intentionally left as a
follow-up so the shipped change stays small and reversible.

---

## 2. Sleep Saver — *Scaffold*

Aki unloads inactive background tabs to free memory, and tells the user how much
it saved. The savings math and its tests are shipped and standalone; the engine
integration that actually observes tab unloads and exposes the running total to
the start page is a scaffold (present but not yet wired into a build or tested
in-product).

**Shipped (pure logic + tests)**

- `tools/aki/aki-sleep-stats.mjs` — `estimateSavedMB(processBytes)`,
  `accumulate(state, addMB, todayKey)` (daily rollover), `formatSaved(mb)`
  (MB → GB formatting)
- `tools/aki/tests/sleep-stats.test.mjs` — 3 `node:test` cases, passing

**Scaffold (not yet wired / untested in-product)**

- `src/aki/sleep-saver/AkiSleepSaver.sys.mjs` — `init` / `onTabSlept` /
  `summary`, persists a running total in the `aki.sleep-saver.state` pref and
  exposes `window.AkiStats` for the start-page footer. Imports the savings math
  from `resource://aki/aki-sleep-stats.mjs`.
- `src/aki/sleep-saver/aki-sleep-saver.css` — styles a resting tab
  (`.tabbrowser-tab[aki-resting="true"]`) with a small dawn glyph.

The underlying tab-unloading behaviour is driven by the prefs in
`prefs/zen/aki-features.yaml` (`browser.tabs.unloadOnLowMemory`,
`min_inactive_duration_before_unload`), which are shipped. The Sleep Saver layer
on top of that — attributing and surfacing the memory saved — is the part still
to be integrated and verified against a real build.
