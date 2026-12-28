# Aki-specific features

These are features built for Aki that do not exist in upstream Zen. They are
what make Aki its own product rather than a reskin.

Status legend: **Shipped** (wired into the build and working), **Scaffold**
(code present, not yet wired into the running browser / untested in-product),
**Planned** (designed, not built).

---

## 1. Start page with 4 switchable themes — *Written (unverified in build)*

One start page serves the home page **and** new tabs. It shows the theme chosen
in **Settings → Appearance → Start page** (pref `aki.newtab.theme`, default
`quiet`, synced). Fourteen of the original themes were cut on 2026-12-20;
new ones will come from the Designer's specs. Ported from the design mockups (Design artifact
https://claude.ai/artifact/9E7W1otUvYRDr9z6sj4Z8F, `project/*.dc.html`) to
plain HTML/CSS/JS.

| id | name |
|----|------|
| launchpad | Launchpad |
| quiet | Quiet (default) |
| columns | Spaces (columns) |
| workbench | Workbench |

**Files** (`src/aki/newtab/`, served at `chrome://browser/content/aki-newtab/`
via `src/aki/newtab/jar.inc.mn`)

- `aki-newtab.html` — shell; loads the theme into a full-bleed iframe.
  `?theme=<id>` previews one theme (used by Settings).
- `aki-newtab-bridge.js` — on a build (privileged chrome page) sets the theme
  from the pref, reloads it live when the pref changes, and publishes
  `window.__akiNewtab` (real spaces + tab counts from `gZenWorkspaces`, the
  tab playing audio) and `window.AkiStats` (from the Sleep Saver).
- `aki-start-data.js` — `window.AkiData` for themes: spaces, stats, clock,
  reading, playing, dev. Without the bridge it returns **labelled sample
  data**. Dev data (localhost ports, PRs) is never faked: themes say "shown on
  a build" until a probe provides it.
- `aki-newtab-common.css` (system fonts only, no web-font fetches; one global
  `prefers-reduced-motion` guard), `aki-search.js` (URL vs Google search, navigates the top
  tab).
- `themes/<id>.html` — one self-contained theme each; `thumbs/<id>.webp` —
  Settings thumbnails (40 KB total).

**Wiring**

- `prefs/zen/aki-newtab.yaml` — `aki.newtab.theme`, `aki.newtab.enabled`
  (new-tab override on/off), home page → the shell.
- New-tab override: `ZenPreloadedScripts.js` sets `AboutNewTab.newTabURL`
  (the same hook WebExtension newtab overrides use), and adds the start page
  to `gInitialPages` so the URL bar stays empty on it.
- Interactive (2026-12-05, needs a build to verify): the bridge exposes
  `__akiNewtab.actions` (switchSpace, selectTab, open, search with the default
  engine), a live "continue" tab and most-visited tiles from Places;
  `AkiData` wraps them (`switchSpace`, `selectTab`, `open`, `search`, `tiles`,
  `bindSpace`, `onUpdate`). Every theme uses them: space names/pills/panes
  switch space, tab rows and the continue/playing cards jump to the tab, tiles
  open sites, Dev Prompt has `/space <name>`, Future Orb switches when you type a
  space's name. Off-build the themes keep their labelled sample data.
- Fixes (2026-12-05, needs a build to verify): Zen's spaces startup treated
  the start page as an "empty" initial tab (it equals the new tab URL) and
  swapped it for a blank tab plus the floating URL bar; `ZenSpaceManager.mjs`
  now keeps it. A one-time reset (`aki.newtab.reset-replace-newtab`) clears a
  user value of `zen.urlbar.replace-newtab` left by older builds, so Ctrl+T
  opens the start page. Little windows still open blank (Zen loads
  `about:blank` there), so they never get the start page.
- Settings picker: `src/zen/settings/panes/appearance.inc.xhtml` +
  `sections/ZenSettingsAppearance.mjs` (3×3 thumbnail radiogroup, live
  preview iframe, new-tab toggle); strings in
  `locales/en-US/browser/browser/zen-settings.ftl`.

To verify in a build: new tab and home both show the start page; changing the
theme in Settings switches open start pages live; spaces show your real ones;
reduced motion stops all theme animation.

The earlier single "Dawn Start Page" (`src/aki/aki-start/`) was removed when
this replaced it.

---


### Launchpad (was the default from 2026-12-06; Quiet is the default now)
The user found the original 9 themes impractical (coordinates, clock, sound
toggle) and asked for quick tabs, shortcuts and interactive features.
`themes/launchpad.{html,js}`, responsive (no fixed 1040x680 stage):
- **Command bar**: search, open an address, or type a shortcut's name to jump
  to it (Enter opens the match, Tab searches the web instead, Shift+Enter on an
  address saves it as a quick tab). `/` focuses it.
- **Quick tabs**: 3D glass tiles that tilt toward the pointer; add (+), remove
  (Edit), drag to reorder, keys 1–9 open them. Stored in localStorage
  `aki.launchpad.shortcuts`; first run seeds from most-visited sites (bridge
  `tiles`) or starts empty (no vendor-seeded defaults). Favicons via `page-icon:` on a build.
- **Spaces**: each space with the tab it was last on; click to switch.
- **Focus**: 15/25/50-minute timer ring and a scratch note (localStorage).
- Header: greeting + trackers blocked / memory freed (Sleep Saver stats).
Needs a build to verify (favicons, live spaces, tiles seeding).

## 2. Sleep Saver — *Written (unverified in build)*

Aki unloads inactive background tabs to free memory
(`browser.tabs.unloadOnLowMemory`, `prefs/zen/aki-features.yaml`) and makes it
visible: "a tab that sets like the sun" (design feature 5).

- `src/aki/sleep-saver/AkiSleepSaver.mjs` — per-window controller, loaded from
  `ZenPreloadedScripts.js`. On `TabBrowserDiscarded`: tab gets
  `aki-unload="setting"` for 600 ms, then `aki-resting="true"` and
  `.tab-label[aki-saved-label]`; one note per batch at the bottom of the
  sidebar, "N tabs resting · ~X freed · Undo", gone after 4 s (Undo reloads
  that batch). Waking (select / reload) clears the state. Publishes
  `window.AkiStats.summary()` → memory rested today + trackers blocked today
  (`nsITrackingDBService`).
- Memory per tab is an **estimate** (`ESTIMATED_MB_PER_TAB = 100`, shown with
  "~"): the tab's process is gone by the time the discard event fires.
- `src/aki/sleep-saver/aki-sleep-stats.mjs` — pure math (tested by
  `tools/aki/tests/sleep-stats.test.mjs` through `tools/aki/aki-sleep-stats.mjs`).
- `src/aki/sleep-saver/aki-sleep-saver.css` — the batch note. The tab-row look
  of the setting/resting states is in `src/aki/sidebar/aki-sidebar.css` (§4).
- Pref `aki.sleep-saver.enabled` (`prefs/zen/aki-design.yaml`).

---

## 3. Mac-style window controls (traffic lights) — *Shipped (unverified in build)*

The close / minimize / maximize buttons are restyled into three coloured dots
in the macOS "traffic light" style, on by default.

**Spec (from the design thread)**

- 12px dots, 8px gap, 14px inset from the window's top-left, 28px hit area
- close `#FF5F57`, minimize `#FEBC2E`, maximize `#28C840`, each with a 0.5px
  darker ring
- glyphs (×, −, two arrows) appear on all three only when the pointer is over
  the group
- pressed state ~15% darker
- unfocused window: all three turn `#DDD6D3`
- RTL layouts mirror the group to the right

**Files**

- `src/aki/window-controls/aki-window-controls.css` — restyles Gecko's native
  `.titlebar-min` / `.titlebar-max` / `.titlebar-restore` / `.titlebar-close`,
  gated on `:root[aki-window-controls="mac"]`. Windows/Linux only (macOS keeps
  its real traffic lights). Gecko draws Windows caption buttons as Segoe glyphs
  on `::before`, so the CSS hides the glyph and paints the dot on `::before`;
  it never sets `display` on the buttons, so max/restore still swap by state.
  The group sits as a small notch in the top-right corner and Zen's full-width
  top strip is collapsed (no empty top bar)
- `src/zen/common/ZenPreloadedScripts.js` — reflects the pref onto the root
  attribute and observes changes
- `prefs/zen/aki-window-controls.yaml` — `aki.window-controls.mac = true`
  (set to `false` for the platform's native buttons)
- registered in `src/zen/common/jar.inc.mn` and linked from
  `src/browser/base/content/zen-assets.inc.xhtml`

CSS and the pref wiring are in place but not yet verified against a real build;
the exact glyph weight may need a nudge once seen on-device.

**Hide or turn off (2026-12-05).** Settings → Appearance has two toggles on
Windows/Linux: "Mac-style window buttons" (`aki.window-controls.mac`, off =
native buttons) and "Hide window buttons until you point at them"
(`aki.window-controls.autohide`, default off; the group fades in on hover or
keyboard focus). In a little window the top strip (which holds its address bar)
is no longer collapsed and the buttons sit inline at its end.

## 4. Clean sidebar and spaces — *Written (unverified in build)*

The sidebar design chosen on 2026-12-04 (clickable prototype:
https://claude.ai/artifact/JigvGQMXnDgQGrE3qQdqwQ).

- **Job, Work and Home spaces.** A brand-new profile starts with three spaces
  instead of Zen's single "Space", each with its own icon (rocket, briefcase,
  heart) and one stop of the dawn gradient as its colour. Pref
  `aki.spaces.first-run` (comma-separated names, default `Job,Work,Home`;
  empty = Zen's behaviour). Existing profiles are not changed. Code:
  `#createFirstRunWorkspaces()` in `src/zen/spaces/ZenSpaceManager.mjs`.
- **Clean look** (`src/aki/sidebar/aki-sidebar.css`, pref `aki.sidebar.clean`,
  default on): the selected tab has a 3px edge in the active space's colour;
  sleeping tabs (`[pending]` and Sleep Saver's `[aki-resting]`) are dimmed with
  a desaturated icon; the space switcher shows each space in its colour and
  the active one as a tinted pill. `ZenSpaceIcons.mjs` publishes
  `--aki-space-color` per button and `--aki-active-space-color` on `:root`.
- **Collapse.** Zen's own toggle (`cmd_zenToggleSidebar`, the sidebar's
  expand/collapse button and its shortcut) folds the sidebar to an icon strip.

To verify in a build: a fresh profile shows the three spaces with the right
icons and tints; switching spaces changes the selected-tab edge colour;
unloaded tabs look dimmed; collapsing still shows the coloured space switcher.

---

## 5. Design features: dawn palette, floating canvas, spring — *Written (unverified in build)*

From `docs/design-distinction.md`, matched to the design board. Each has its
own pref in `prefs/zen/aki-design.yaml`; `src/aki/design/AkiDesign.mjs`
reflects them onto `:root` attributes that `src/aki/design/aki-design.css` uses.
Both are served at `chrome://browser/content/aki/` (`src/aki/jar.inc.mn`).

1. **Dawn palette** (`aki.design.dawn`) — phases from
   `src/aki/design/aki-dawn.mjs` (tested in `tools/aki/tests/dawn.test.mjs`):
   morning 6–12 coral `#ff9e7a`, afternoon 12–17 pink `#ff7eb0`, dusk 17–21
   and night violet `#8d7bff`. The accent (`--zen-primary-color`) always
   follows the phase. The chrome tint (`#fde3d4` / `#fbe0ec` / `#e4ddff` /
   `#17131f`) applies only when the active space has no theme of its own and
   the tint matches the light/dark scheme. Re-evaluated at each phase boundary.
2. **Floating content canvas** (`aki.design.floating-canvas`) — 10px inset,
   14px corners, two-layer warm shadow (`0 1px 2px` + `0 12px 32px`, rgba 90,40,30).
4. **Signature spring** (`aki.design.spring`) — `--aki-spring` (linear()
   approximation of stiffness 260 / damping 22, ~10% overshoot, ~380 ms;
   fallback `cubic-bezier(.34,1.56,.64,1)`), applied to tabs, the space
   switcher, the sidebar and the urlbar view. Zero duration under reduced motion.

(3, the tinted space pills, is §4. 5, the tab-unload interaction, is §2.)

## Welcome screen ("Beyond the feed")

Status: written 2026-12-04, needs a build to verify.

The first-run welcome (Zen's `src/zen/welcome/`) now opens on a white page
with a clear crystal-glass card over a WebGL dawn-ink "splash cursor" instead
of Zen's background video: logo, "Welcome to Aki", "Beyond the feed" and a
**Get started with Aki** button. Clean and minimal, by request (no subtitle).
Interactive (igloo.inc-inspired): the crystal slab with the Aki mark tilts
toward the pointer, the title re-scrambles on hover, the button is magnetic,
Enter starts, and tiny mono labels sit in three corners.

**Get started → "logo to corner"** (2026-12-05, needs a build to verify): the
title letters lift away and blur, the button fades, and the crystal flies to
the small logo in the top-left corner and becomes it (`akiLogoToCorner()` in
`ZenWelcome.mjs`). The corner labels now live in `#zen-welcome`, so they stay
through setup.

**Setup steps in Aki's own layout** (not Zen's sidebar card + grid): one
question centred on the open page, the heading re-typing from glyphs
(`akiDecode()`), options as liquid-glass pills whose dawn fill blooms from the
press point, a liquid **Next** pill with mono `skip` / `← back` links under it,
a dawn progress line along the top plus a `NN / NN` counter in the corner, and
Enter to continue. The dawn ink stays behind every step and is stopped in
`finish()`. Essentials lose the mock browser and become a row of glass tiles.
Zen's step logic (import, colours, search, ads, essentials, default browser)
is unchanged; the colours step still opens Zen's theme picker panel.
Full-flow mockup: https://claude.ai/artifact/T1htbug9GEYjgpfk1fQj7F (its live
page retint on "Pick your light" is mockup-only).

- `src/aki/welcome/aki-splash.js` — WebGL2 fluid simulation ported to plain
  JS from React Bits' SplashCursor (MIT + Commons Clause; attribution kept in
  the file). Light theme, dawn palette, click bursts, intro stroke, no-op
  without WebGL2. Loaded with `loadSubScript` from `ZenWelcome.mjs`, stopped
  and its GL context released when the welcome pages finish.
- `src/aki/welcome/aki-welcome.css` — glass card, title, CTA; linked from
  `zen-assets.inc.xhtml`, served via `src/aki/jar.inc.mn`.
- Strings in `locales/en-US/browser/browser/zen-welcome.ftl`
  (`zen-welcome-title-line1/2`, `aki-welcome-*`).
- `welcome-background.mp4` is no longer packaged (smaller installer).
- Shows only on a brand-new profile (`zen.welcome-screen.seen`).
- Prototype: https://claude.ai/artifact/99kg24BZLiuruBpgbiERy9

## 6. Now playing: tab waveform + address bar pill

Picked by the user on 2026-12-06 (mockups 4 and 2). Status: **written, needs a
build to verify.**

- `src/aki/media/AkiMedia.mjs` (per window, loaded from `ZenPreloadedScripts.js`),
  `aki-media.css` (linked in `zen-assets.inc.xhtml`), pure helpers in
  `aki-media-state.mjs` (tested: `tools/aki/tests/media-state.test.mjs`).
- **Tab waveform** (`aki.media.tab-waveform`, default on): a tab with media gets
  a moving bar graph (click = mute), a dawn progress line and, on hover,
  previous / play-pause / next / mute. Collapsed sidebar and essentials show a
  tiny bar graph only. Replaces the speaker icon and Zen's note animation, and
  hides Zen's sidebar media card (camera/mic sharing cards stay).
- **Address bar pill** (`aki.media.urlbar-pill`, default on): in
  `#page-action-buttons`; opens a panel listing every media tab in the window
  with play/pause, mute, go to tab and picture-in-picture (when the page has a
  video that can pop out).
- State comes from each tab's `MediaController` (same as Zen's card and OS
  media keys). Sounds shorter than 1 s (pings) are ignored. Both toggles are in
  Settings → Appearance → Now playing.

## 7. Launchpad designs A–H (real data) — *Written (unverified in build)*

Three extra start-page themes, picked in Settings → Appearance → Start page:
`quiet`, `columns`, `workbench` (the other five designs were cut). Every one has an add-quick-tab button, keys 1–9,
"/" to search, drag to reorder and an edit mode.

- Shared data layer `src/aki/newtab/aki-live.js` (`AkiLive`): quick tabs
  (`aki.launchpad.shortcuts`, shared with `launchpad`), open tabs and media
  from the bridge, focus timer (rests other spaces through
  `gBrowser.explicitUnloadTabs`), today list, note, GitHub (REST; optional
  token adds GraphQL contributions; 15 min cache), weather (Open-Meteo).
  GitHub and weather fetch nothing until the user connects them.
- Shared widgets `aki-live-widgets.js` (`AkiWidgets.mount(box, kind)`):
  github, prs, media, focus, weather, note, today, recent, inbox, rest, site.
- Bridge additions (`aki-newtab-bridge.js`): `openTabs`, `media`, actions
  `muteTab`, `media`, `closeTab`, `restOtherSpaces`, live updates while visible.
- Deck commands: /add /space /focus /stop /rest /tab /pause /todo /note /gh
  /weather /help.
- Click-tested in Chromium off-build (add/remove quick tab on all 8, deck
  commands, quiet drawers, board tray). Not run in a real build.

## 9. Aki AI — *Written (unverified in build)*

AI is a verb you choose; nothing runs or is sent until you ask.

**Off by default (opt-in, W6 — family.md):** a clean install shows no AI.
`aki.ai.enabled` defaults **false**; turn it on in Settings → Appearance → AI.
Every surface is gated on the pref: the context/tab menus and the address-bar
sparkle are hidden by `aki-ai.css` (`:root:not([aki-ai])`), the shortcuts
no-op, and the `AkiAI` actor is registered only while the pref is on
(`enablePreference` in `ZenActorsManager`), so no page is read or sent. The
enabled check fails safe (a missing pref reads as off). Switching it on is live
(a pref observer toggles the `aki-ai` attribute); a page already open may need
a reload before Ask/TL;DR can read it.

| Feature | How | Where it runs |
|---|---|---|
| Screenshot & ask *AI* | right-click a page, or Alt+Shift+X | captures the visible page, opens the AI chosen in Settings → Appearance → AI (ChatGPT, Claude, Gemini, Perplexity) in a new tab, puts the image in its message box; never presses send; image is also on the clipboard |
| Ask this page | Alt+Shift+A, address-bar sparkle, right-click → Aki AI | on device (BM25 over page passages, click a quote to jump to it); "Send to *AI*" optional |
| TL;DR | Alt+Shift+S | on device (extractive, 5 sentences in page order) |
| Recall | Alt+Shift+R | on device; `<profile>/aki-recall.json`, newest 3000 pages, title + first ~2500 chars; never private windows or AI sites; cleared with history, when turned off, or Settings → Clear Recall |
| Tidy tabs | right-click a tab, or the card | on device; preview → Apply makes Zen folders → Undo unpacks and unpins; can close duplicates (Undo reopens) |
| Ask about selection / Rewrite | right-click selected text / a text box | sends the text to your AI with the instruction pre-filled |

Files: `src/aki/ai/AkiAI.mjs` (window: menus, keys, card, toast),
`src/aki/ai/aki-ai-text.mjs` (pure helpers, tested in
`tools/aki/tests/ai-text.test.mjs`), `src/aki/ai/aki-ai.css`,
`src/zen/aki-ai/actors/AkiAI{Child,Parent}.sys.mjs` (page reader + message-box
filler, registered in `ZenActorsManager.sys.mjs`),
`src/zen/aki-ai/AkiRecallStore.sys.mjs`. Prefs `prefs/zen/aki-ai.yaml`:
`aki.ai.enabled`, `aki.ai.provider`, `aki.ai.recall.enabled`.

To verify in a build: the AI sites change their markup; the filler tries a
paste event, then the site's file input, then a drop, and falls back to the
clipboard + a "press Ctrl+V" toast.

## 10. Design polish — *Written (unverified in build)*

`src/aki/design/aki-polish.css`, gated on `:root[aki-polish]`
(`aki.design.polish`, default on): tab rhythm (34px rows, active tab lifts),
quiet address bar (page-action icons rest at 50%, dawn focus ring), space hues
(page edge tinted with the space's own colour, `--aki-active-space-color` set
by `AkiDesign.mjs`), one depth (8px float, 12px menus/panels), one spring on
tab hover/selection, type scale 11.5/13/15px.

## 11. Launch animation — *Written (unverified in build)*

An Apple-style launch: while the first window starts, a full-window overlay
shows the Dawn Line "a" drawing itself over a dawn glow (outer arc, inner arc,
then the stem settling on a spring), one soft settle pulse, a light sheen, a
sonar ring, and "aki" lifting out of a blur letter by letter. Once the window
is ready the mark lifts away and the browser settles in behind it (scale
0.975 → 1 on a calm spring).

Built from the user's motion kits:
- **motionspec** (`github.com/MithunSidhaarth/motionspec`, MIT): the easing set
  is a port of `motionspec/ease.py` (`spring`, `bezier`, `out_expo`, `stagger`,
  `punch`…) and the reveal follows its `endcard` scene (glow → logo on a spring
  → name → sonar ring). Its quality rubric is checked in the tests: first
  motion within 0.6 s, no still stretch over 1.2 s. `spring()` is checked
  against the Python original's value.
- **Dawn Line** (the "AKI SETUP" installer kit): colours `#FF9688 → #EE7FC0 →
  #AA7DE6` on `#FCFBFD` (dark: `#0E0C12`), 600 / -0.04em display type, and the
  sweep curve `cubic-bezier(.6,0,.2,1)` for the arc draw and the sheen.

Each easing is turned into a CSS `linear()` string and run with the Web
Animations API, so it is compositor-driven (no rAF loop).

Timing: intro played in 1.2 s; the overlay stays until `gZenStartup.promiseInitialized`
(layout + session restore) or 1.2 s at most; exit 0.7 s. Click or any key
skips. Only the first window of a session plays it (a shared-global flag in
`aki-launch-state.mjs`); not for the first-run welcome (it has its own intro),
popups, little windows, kiosk, headless or automation. Reduced motion: the
finished mark, no movement, a 0.25 s crossfade.

Files:
- `src/aki/launch/aki-launch-motion.mjs` — easings + choreography as data
  (pure; `tools/aki/tests/launch-motion.test.mjs`).
- `src/aki/launch/aki-launch-player.mjs` — builds the overlay, plays tracks.
- `src/aki/launch/AkiLaunch.mjs` — per-window gating, hold, skip, hand-off;
  imported from `ZenPreloadedScripts.js` right after `ZenStartup.mjs`.
- `src/aki/launch/aki-launch.css` — linked from `zen-assets.inc.xhtml`.
- `prefs/zen/aki-launch.yaml` — `aki.launch.enabled` (true),
  `aki.launch.every-window` (false; turn on to see it on every Ctrl+N).
- Preview: `tools/aki/launch-preview.html` (same modules; serve the repo root
  over http). `?theme=dark`, `?reduced=1`, `?hold=1`, `?ready=<s>`.

To verify in a build: the overlay appears before the first paint (no flash
of the half-built window), the hand-off is smooth on session restore with
many tabs, `#browser`'s transform during the exit causes no popup glitches,
and `aki-launch-state.mjs` really is shared across windows (if not, every
window would play it; the fallback is the `every-window` pref staying off and
checking `Services.wm`).

## 12. Aki v2 — *Written (unverified in build)*

Picked by the user on 2026-12-11 from the v2 ideas page (all 25 items plus
five "standout" ones), then cut back for RC1 on 2026-12-20. **The table below
is only what ships.** The cut items — Rewind, Locked spaces, Ghost spaces, Page
Watch, Capture studio, Compare tabs, Side apps, Beam, the Universal-undo tab/
move/space parts, the Aki cursor, UI sounds, and the extra Look variants — are
**not implemented** (no code, no pref); see CLAUDE.md §4 and
`docs/upgrade/plan.md` §1. There is no speed "Booster": the only booster is the
per-tab **volume** booster (S1). Everything in the table is written but
**needs a build to verify**. Window code in `src/aki/v2/` (entry `AkiV2.mjs`, loaded
from `ZenPreloadedScripts.js`), page side in
`src/zen/aki-v2/actors/AkiPage{Child,Parent}.sys.mjs` (registered in
`ZenActorsManager.sys.mjs`), profile stores in
`src/zen/aki-v2/`, prefs in `prefs/zen/aki-v2.yaml`, Settings in
Appearance → *Look* and *Aki tools and safety*. Pure logic is tested in
`tools/aki/tests/v2-logic.test.mjs`.

| Item | Shortcut / where | Code | Notes |
|---|---|---|---|
| S1 Volume booster 0–400% | % badge on tab, tab menu "Volume…", Alt+Shift+V, Alt+Shift+Up/Down | `aki-boost.mjs`, child `#setBoost` | Web Audio gain → limiter; Voice/Bass EQ; per-site memory `aki-boost.json`. Cross-origin media without CORS can't be boosted (engine returns silence), so it is left at 100% and the panel says so. |
| S2 Strict shield | Alt+Shift+K / right-click "Relax shield for this site" | `aki-privacy.mjs`, prefs | HTTPS-only, Quad9 DoH (mode 2), ECH, fingerprinting protection, no prefetch; uBlock Origin installed once from AMO on first run. |
| S5 Expiring permissions | Settings | `aki-privacy.mjs` | Remembered camera/mic/geo/notification/screen/VR grants become timed (`aki.privacy.permission-expiry`). Monthly sweep toast. Firefox's own live camera/mic indicator is the "live dot". |
| S6 Clean links | automatic | prefs + child `#unwrap` | Query stripping + extra list, strip on share, unwraps Google/FB/IG/Reddit/YouTube/LinkedIn redirects and Google AMP. |
| S7 No cookie banners | automatic | prefs | `cookiebanners.service.mode=1` + global rules. |
| S8 Safe downloads | automatic | `aki-privacy.mjs` | Sheet for files that can run code (source host, Show/Delete). Defender scan = Gecko's Attachment Services call. Remote Safe Browsing download lookups off. |
| S9 Password health | weekly | `aki-privacy.mjs` | `LoginBreaches` check → toast to about:logins; breach + vulnerable-password prefs on. |
| F1 Media hub | Alt+Shift+M | `aki-boost.mjs` | Play/pause, mute, per-tab volume, Only this, speed, Skip silence. |
| F3 Highlights & notes | Alt+Shift+H, right-click; Library Alt+Shift+J | `aki-tools.mjs`, `aki-library.*` | Text-quote anchors re-applied on visit; Markdown export. |
| F5 Shelf | drag anything, Alt+Shift+B | `aki-tools.mjs` | Above sidebar foot; unpinned items expire after 24 h; last 3 downloads draggable as files. |
| F6 Dark everywhere | Settings, Alt+Shift+D per site | child `#dark` | Invert filter only on light pages without their own dark scheme. |
| F7 Video tools | S/D/R on page; Media hub | child | Speed 0.25–4×, Skip silence (RMS on an AnalyserNode), auto picture-in-picture on tab switch (pip.yaml). |
| F8 Space snapshots | Alt+Shift+Y, space menu | `aki-spaces-plus.mjs` | Add / Roll back; evening auto snapshot after 7 pm. |
| R3 Typed-text rescue | opt-in (Settings) | `aki-spaces-plus.mjs` | Off by default. Text typed into long fields is encrypted with OSKeyStore, kept 1 h, offered by a bar when the page returns. Never password/card/OTP fields. |
| R7 Dead-link rescue | automatic | `aki-privacy.mjs` | 404/410/5xx or DNS/refused/timeout → bar → `web.archive.org/web/2/<url>`. |
| Look | none (one look) | `aki-looks.mjs/.css` | Night orbit only. The crystal, hairline, depth and classic variants and the Look picker were cut. |
| X1–X4 | Settings | `aki-looks.*` | Line icons, site tint from favicon, motion tokens. |

## 13. Customization presets — *Written (unverified in build)*

Settings → Appearance offers presets (default **Quiet**) that each expand to a
set of dial writes (fill, blur, corner radius, sidebar mode…). Editing a dial
keeps the preset name and shows "<preset>, edited: N"; "Reset all" returns to
Quiet. `aki.customize.preset` holds the active preset. Logic (preset → pref
writes, and which dials differ from the active preset) is pure and tested:
`src/aki/customize/aki-customize-apply.mjs`,
`tools/aki/tests/customize-apply.test.mjs` (+ `customize-defaults`,
`customize-model`, `customize-l10n`). Prefs: `prefs/zen/aki-customize.yaml`,
`prefs/zen/theme.yaml`, `prefs/zen/aki-sidebar-mode.yaml`.

## 14. Start-theme MCP — *Written (unverified in build)*, OFF by default

Lets an AI assistant restyle **only** the start page over a loopback MCP server
(four tools, bearer token, per-connection approval). **OFF by default**
(`aki.newtab.mcp.enabled=false`): no socket exists until the user flips it in
Settings; turning it off closes the socket. The validated theme is persisted to
`aki.newtab.start-theme` (JSON, ≤4 KB, re-validated on read) and is **not**
synced on purpose — a synced hostile theme is in the threat model, so it stays
device-local. `src/zen/aki-v2/AkiStartThemeMcp.sys.mjs`,
`aki-start-theme-server.mjs`, `aki-start-theme-validator.mjs`; prefs
`prefs/zen/aki-start-theme-mcp.yaml`; threat model
`docs/upgrade/research/v2/start-theme-mcp.md`; tests
`tools/aki/tests/start-theme-*.test.mjs`.

## 15. The Rail (v2 sidebar layout) — *Written (unverified in build)*, OFF by default

The collapsed sidebar becomes a 56 px rail with one gliding highlight and a
3 px space-colour edge. `aki.v2.rail` defaults **false** — off until a real
build confirms it (no dropped frames, no overlap at 125/150 %); then it flips
to true in its own one-line commit. Base CSS `src/aki/v2/aki-rail.css` is in;
the rail's build QA (`rail-check.mjs`, see §16 below / "How to test without CI"
in CLAUDE.md §8) and final polish ride the `dev1/v2-rail` branch, in review.

## 16. Aki for Android — *Written (unverified on a device)*

A separate GeckoView + Jetpack Compose app (`android/`), not the desktop
chrome. Two v2-parity items have landed:

- **Appearance (theme + accent)** — Settings → Appearance: Theme
  System (default, follows the phone) / Light / Dark, and Accent Violet
  (default) / Coral / Pink / Cyan / Ink (the desktop palette; Ink flips with
  the scheme). `Aki.light`/`Aki.accent` are shared Compose state resolved once
  per frame in `AkiRoot` (SideEffect) from the saved setting + the system
  scheme; the base colour tokens are scheme-aware getters so every call site
  repaints with no threading. Persisted in SharedPreferences
  (`data/Store.kt`). `ui/Theme.kt`, `ui/Settings.kt`. Device-only to verify
  (no Kotlin compiler in CI's doc env); light-mode polish on a few deep widgets
  is a known follow-up.
- **Session restore (URL-level)** — persists each non-private tab's url + space
  and reopens them on cold start; each tab's page loads only when first
  switched to. Private tabs are never saved. Pure serializer
  `browser/SessionSnapshot.kt` (JVM-tested, `SessionSnapshotTest.kt`); wiring in
  `browser/Browser.kt` (`snapshot()`/`restore()`) + `AkiApp.kt`. Full
  `GeckoSession.SessionState` (scroll/form/history) is a later upgrade.

Parity scoring for the other v2 items (import report, presets, AI-off, command
bar, MCP start-theme) is in `docs/upgrade/research/v2/android-parity.md`.
