# Research A: desktop UX, icons, motion, Windows app icon

Researcher 1, slice A. 2026-12-20. Research only: no product code touched.
Everything that needs the browser running is marked **UNVERIFIED (needs a build)**.
Renders: `docs/upgrade/research/shots/icons/`.

## 1. Summary

1. **The Windows icon is the problem, and the cause is clear.** The only app-icon master is a glossy pink "clay" 3D render with a blurred drop shadow (`branding-src/aki-icon-3d.svg:1`). There is no plate, and every size is a Lanczos downscale of one 1024px PNG (`tools/branding/generate-branding-icons.py:59`). At 16 to 24px it is a pink smudge and the inner "a" reads as a "9".
2. **The `.ico` frame set is wrong for Windows.** `firefox.ico` holds 16/32/48/64/256 only (measured). Windows needs 24px for the taskbar at 100% scale, so it scales the 32px frame down. 20, 24 and 40 are missing (Microsoft's scale table is quoted in section 5).
3. **The private-window icon is identical to the normal one.** `pbmode.ico` is pixel-identical to `firefox.ico` (checked at 16/32/48/256). So is `document.ico`. A private window is indistinguishable on the taskbar.
4. **Start tiles are mis-sized.** `VisualElements_70.png` and `_150.png` are both 1042x1046 (not square, not 70/150) and show a clipped halo. The `.png` renders are also all the 3D art.
5. **Toolbar icons are mostly fine; the mix is the problem.** Zen ships 161 Nucleo icons on an 18px grid (154 files), consistent and `context-fill`. Aki then layers three other styles on top: an 11-icon "line icons" set on a 16px grid (`src/aki/v2/aki-looks.css:133-180`), Firefox's Photon `settings.svg` (`src/aki/sidebar/aki-sidebar.css:104-106`), and a gradient-masked AI sparkle (`src/aki/ai/aki-ai.css:14,43`).
6. **Dead and duplicate code in the line-icon set.** `#star-button` is `display:none` (`src/zen/common/styles/zen-omnibox.css:731-735`) and `#unified-extensions-button` is hidden by default (`prefs/zen/theme.yaml:51`). So 2 of 11 rules do nothing.
7. **Three different "springs".** Aki CSS overshoots about 10% (`src/aki/design/aki-design.css:17-27`). The start page uses a no-overshoot curve (`src/aki/newtab/aki-newtab-common.css:20`). Zen's JS uses `bounce: 0` (`src/zen/spaces/ZenSpaceManager.mjs:2500`). Pick one.
8. **Real jank:**
   - Infinite `height` animation on the media bars (`src/aki/media/aki-media.css:50-58`).
   - `max-height` transition in the hairline look (`aki-looks.css:98`).
   - Full-viewport `filter: blur(18px)` on the locked space (`src/aki/v2/aki-v2.css:305`).
   - A 48s infinite window-size layer drift (`aki-design.css:126`).
9. **Reduced motion is partial.** The spring only zeroes a duration used by one rule (`aki-design.css:39`). `:root[aki-spring]` sets only a timing function (`aki-design.css:34-45`), so Zen's own tab and sidebar transitions keep running under `prefers-reduced-motion`.
10. **Proposal.** Keep Nucleo-18 (1.5px, round) as the one system and delete the X1 line set. Draw about 8 Aki glyphs to the same spec. Ship a flat dawn-plate icon at all Windows sizes (candidates A and A-small) and use the ink-plate variant (C) for the private window. Add the missing `.ico` frames, regenerate tiles, and default the macOS-style dots off on Windows (owner decision).

## 2. Inventory: buttons and icons

Default layout is **single toolbar**: `zen.view.use-single-toolbar = true` (`prefs/zen/view.yaml:16`). In that layout Zen moves back/forward/reload into the sidebar top row (`CustomizableUI-sys-mjs.patch`, hunk `insertWidgetBefore`) and the urlbar sits in the sidebar.

Verdicts are my recommendation for the manager to cut or keep. Items I could only read, not see, are marked UNVERIFIED.

| # | Control | What / where defined | Verdict | Reason |
|---|---|---|---|---|
| 1 | Compact-mode toggle `#zen-toggle-compact-mode` | `src/zen/common/sys/ZenCustomizableUI.sys.mjs:91-96`; icon `icons.css:79-85` (`sidebar.svg`) | KEEP | Core Zen control. |
| 2 | Back / Forward / Stop-Reload | Default placements in `CustomizableUI-sys-mjs.patch`; icons `src/browser/themes/shared/zen-icons/icons.css:27-37` | KEEP, REDESIGN glyph | Needed. Line-icon override exists (`aki-looks.css:137-152`) but is the odd one out. |
| 3 | Home button | Removed from defaults (`CustomizableUI-sys-mjs.patch`) | KEEP removed | Already gone. |
| 4 | Downloads button (`#downloads-button`) | Dropped from navbar defaults. In the sidebar foot it is replaced by `zen-library-button` when `zen.library.enabled` (`ZenCustomizableUI.sys.mjs:22-28`) | KEEP removed | Library covers it. |
| 5 | Account button (`#fxa-toolbar-menu-button`) | Removed from defaults (`CustomizableUI-sys-mjs.patch`) | KEEP removed | Already gone. |
| 6 | Site-data button `#zen-site-data-icon-button` | `src/zen/urlbar/ZenSiteDataPanel.sys.mjs:50`; icon `icons.css:509-537` (`permissions.svg`) | KEEP, REDESIGN glyph | One button already merges permissions, boost, bookmark, share, reader mode and extensions. Glyph is generic. |
| 7 | Copy-URL button `#zen-copy-url-button` | `ZenSiteDataPanel.sys.mjs:157`; shown by `zen.urlbar.single-toolbar-show-copy-url=true` (`prefs/zen/zen-urlbar.yaml:38`); `zen-omnibox.css:189-206` | MERGE | The command already exists (`cmd_zenCopyCurrentURL`). Set the pref false and put "Copy link" in the site-data panel. Frees a resting slot. |
| 8 | Aki AI sparkle `#aki-ai-urlbar-button` | `src/aki/ai/AkiAI.mjs:290-309`; style `aki-ai.css:23-57` | REDESIGN | Hover-only (good). The AI sparkle with a pink-violet gradient mask is a cliché and reads "childish". Use a mono glyph in the same weight as the others. |
| 9 | Media pill `#aki-media-pill` | `src/aki/media/AkiMedia.mjs:455-475`; `aki-media.css` | KEEP | Contextual: hidden until media plays. Replace the 4-bar `height` animation (section 4). |
| 10 | Tracking-protection icon | Hidden by `zen.urlbar.show-protections-icon=false` (`zen-urlbar.yaml:9`) | KEEP hidden | Already quiet. |
| 11 | Reader mode / star / go / page-action `#pageActionButton` | `display:none` at `zen-omnibox.css:731-735` | KEEP hidden | Folded into the site-data button. |
| 12 | Zoom / PiP / contextual-ID in the urlbar | Hidden by prefs (`zen-urlbar.yaml:12,41,44`) | KEEP hidden | Already quiet. |
| 13 | Extensions button `#unified-extensions-button` | Hidden by default (`prefs/zen/theme.yaml:51`) | KEEP hidden | Merged into the site-data panel. The line-icon rule for it is dead. |
| 14 | Sidebar foot: expand-sidebar `#zen-expand-sidebar-button` | `src/browser/base/content/zen-sidebar-icons.inc.xhtml:14`; icon `icons.css:438` | MERGE (UNVERIFIED how it looks) | Does `cmd_zenToggleSidebar` (fold to icon strip), while item 1 does compact mode. Two sidebar toggles with similar glyphs confuse. One control with a menu would be cleaner. |
| 15 | Sidebar foot: Spaces switcher `zen-workspace-icons` | `zen-sidebar-icons.inc.xhtml:15`; Aki tint/pill `src/aki/sidebar/aki-sidebar.css:47-64` | KEEP, REDESIGN glyph set | Core to Aki. Defaults are rocket, briefcase, heart (`ZenSpaceManager.mjs:2938-2940`). The picker offers 88 Ionicons including ice-cream, pizza, paw, egg, fish, skull and tada (`.../common/selectable/`). Prune to about 24 neutral glyphs. |
| 16 | Sidebar foot: Aki Settings `#aki-sidebar-settings-button` | `zen-sidebar-icons.inc.xhtml:16-17`; icon `aki-sidebar.css:104-106` (Firefox Photon `chrome://global/skin/icons/settings.svg`) | KEEP, fix icon (candidate MERGE) | The only button not using Nucleo. Use `zen-icons/settings.svg` (already mapped for `#preferences-button`, `icons.css:249`). If the foot is still crowded, fold into the "+" menu. |
| 17 | Sidebar foot: Library `#zen-library-button` | `src/zen/library/ZenLibraryWidget.sys.mjs:779` | KEEP | One door to history, downloads, media. |
| 18 | Sidebar foot: "+" `#zen-create-new-button` | `zen-sidebar-icons.inc.xhtml:18` | KEEP | Needed. |
| 19 | New-tab buttons (`#new-tab-button`, `#tabs-newtab-button`, `#vertical-tabs-newtab-button`) | `icons.css:210-220` (`plus.svg`) | KEEP | Needed. |
| 20 | Tab close / reset / audio overlay | `icons.css:728-740`, `vertical-tabs.css:424-437,566,709-721` | KEEP | Needed. Aki hides the speaker overlay on media tabs and uses its waveform (`aki-media.css`, `[aki-tab-waveform]`). |
| 21 | Tab waveform + hover controls | `src/aki/media/AkiMedia.mjs:339-343`; `aki-media.css:50-100` | KEEP, REDESIGN | Good idea. Animates `height` (section 4) and adds prev/play/next/mute on hover, so 4 more icons per playing tab. Keep only play/pause and mute. |
| 22 | Boost % badge on tabs `.aki-boost-badge` | `src/aki/v2/aki-v2.css:239-250` | KEEP | Contextual (non-100% only). |
| 23 | Shelf tray `#aki-shelf` | `src/aki/v2/aki-tools.mjs:249-251`; opens on demand (`tray.hasAttribute("open")`) | KEEP | Hidden until opened or dragged to. |
| 24 | Side-apps strip `#aki-sideapps` | `aki-tools.mjs:413-415`; store starts empty (`apps: []`, `aki-tools.mjs:398`) with suggestions (`:399-407`) | KEEP opt-in (UNVERIFIED that the strip is hidden when empty) | Third-party favicons (`page-icon:`) in full colour clash with any icon system. Render them monochrome or in rounded tiles. |
| 25 | Mac-style window dots | `src/aki/window-controls/aki-window-controls.css:105-135`; default `aki.window-controls.mac=true`, `autohide=true` (`prefs/zen/aki-window-controls.yaml`) | REDESIGN (owner call: default off on Windows) | Red/yellow/green dots on Windows are the most "toy-like" element in the chrome and break Windows muscle memory. Windows users expect right-aligned flat glyph buttons. Keep as an opt-in. |
| 26 | Zen boost editor icons (`zen-boost-*`) | `icons.css:1054-1130`; `nucleo/boost.svg` | KEEP | Not in the daily path. |
| 27 | Permission / site-info icons | `icons.css:587-720` | KEEP | Standard Firefox permission icons in Nucleo. |
| 28 | Space "emoji picker" | `.../common/selectable/` (88 Ionicons) + emoji | REDESIGN (prune) | See row 15. |

**Cluttered resting urlbar.** At rest the urlbar shows the site-data button and the copy-URL button. On hover or focus it adds AI sparkle + media pill. The page-action icons sit at 50% opacity (`aki-polish.css:58-63`). After row 7 it is down to one resting icon.

**Aki palette fork.** Two coral/pink/violet gradients are in use. `docs/brand.md` says `#ff9e7a #ff7eb0 #8d7bff` (15 files). The "Dawn Line" set `#ff9688 #ee7fc0 #aa7de6` is used by 13 files, including `aki-ai.css:13`, `aki-v2*.css`, `aki-looks.css`, `aki-launch-motion.mjs` and the master `branding-src/aki-logo.svg`. Pick one and define it once as CSS variables.

## 3. Icon system proposal

**Judgement of the existing X1 "line icons"** (`aki-looks.css:133-180`, pref `aki.design.line-icons`, default true):

| Point | Finding |
|---|---|
| Coverage | 11 rules (back, forward, reload, stop, new tab, downloads, extensions, menu, sidebar toggle, home, star), against about 50 visible icon sites. |
| Dead rules | `#star-button`: display:none, `zen-omnibox.css:731-735`. `#unified-extensions-button`: hidden. `#downloads-button`: not in default placements. `#home-button`: not in default placements. 4 of 11 do nothing by default. |
| Grid mismatch | 16px viewBox, stroke 1.3, against Nucleo 18px 1.5. Next to unchanged Nucleo icons (site-data, copy, library, "+", settings) the weight and corner shape differ. |
| Hardcoded | Data URIs are hardcoded per button. Forces `--toolbarbutton-icon-fill-opacity: 1`, which fights Aki's own 50% resting opacity. |
| Starred state | `#star-button[starred]` is mapped to a filled icon at `icons.css:467`. The X1 rule overrides it with a single outline star, which would lose the bookmarked state if the star were visible. |
| Context | `stroke='context-fill'` in a data: URI relies on `-moz-context-properties: fill`. UNVERIFIED (needs a build) that this works for data: URIs in chrome CSS. `nucleo/boost.svg` proves `stroke="context-fill"` in a chrome:// file works. |

Verdict: **delete X1**, and do not maintain a parallel set.

**Proposed system, "Aki Line":**

| Property | Spec |
|---|---|
| Base | Keep Nucleo-18 as it is (154 of 161 files already `viewBox 0 0 18 18`, outlined paths `fill="context-fill"`). Don't redraw 160 icons. |
| Grid / live area | 18x18 grid, 2px safe margin (live area 14x14). |
| Stroke | 1.5px, round caps and joins (Nucleo regular outlines have 0.75 half-width, e.g. `nucleo/back.svg`). |
| Corner radius | 2px on rectangles, 1.5px minimum. |
| Fill rule | Outline by default. Filled only for an *active* state (`*-fill.svg`, already in Zen: `permissions-fill`, `security-fill`, `camera-fill`). |
| Size ladder | **12** (tab close/reset), **14** (urlbar page actions), **16** (toolbar and sidebar, `--zen-toolbar-button-size` default 16px, `toolbarbuttons-css.patch`), **20** (empty-state and panel headers). No other sizes. |
| Colour | `fill: currentColor` plus `-moz-context-properties: fill, fill-opacity` (as `icons.css:9-15`). Light/dark and the dawn tint then come from `--toolbarbutton-icon-fill`. Don't hardcode hex in icons. |
| Active / accent | One accent only: the space colour via `--aki-active-space-color` (`aki-sidebar.css`). The gradient is for the brand mark and the single primary AI action, never for ordinary icons. |
| Gradient glyphs (only the AI action) | CSS `mask` + `background` (technique already at `aki-ai.css:43`). Not `context-fill`, which is single colour. |
| Opacity | Resting 70%, hover 100%, disabled 35%. The current 50% resting (`aki-polish.css:58-63`) is too faint for WCAG non-text contrast (3:1). Check on a build. |
| New Aki glyphs to draw (about 8) | Ask/AI (replace sparkle), Shelf, Side apps, Rewind, Beam, Capture, Boost volume, Ghost space. Same grid and stroke. |
| Delivery | `src/browser/themes/shared/zen-icons/nucleo/*.svg` plus a `jar.inc.mn` entry plus a rule in `icons.css`. Run `update-resources.sh`. Not data URIs in `aki-*.css`. |
| Space-icon picker | Prune the 88 Ionicons to about 24 neutral glyphs (briefcase, home, book, code, music, heart, star, flag, globe, mail, chat, camera, map, bolt, leaf, flask, wallet, terminal...). |

## 4. Motion spec

### 4a. Audit of Aki-owned animation

| File:line | What | Problem | Fix |
|---|---|---|---|
| `src/aki/media/aki-media.css:50-58` | `@keyframes aki-wave-bounce` animates `height` on 4 bars, infinite, per playing tab and pill | Layout every frame, per playing tab. Small elements but infinite. | Fixed-height bars with `transform: scaleY()` (origin bottom). Reduced-motion rule already exists (`:65-67`). |
| `src/aki/v2/aki-looks.css:98` | hairline look: `transition: max-height` on `#nav-bar` and `#zen-appcontent-navbar-container` | Layout transition on the main toolbar. | Slide with `transform: translateY` + `opacity` over a fixed-height box. UNVERIFIED how Zen's compact mode interacts. |
| `src/aki/v2/aki-looks.css:37` | `transition: background-image` | Gradients don't interpolate. It snaps and the transition is a no-op. | Transition an `opacity` of a pseudo-element, or drop. |
| `src/aki/v2/aki-v2.css:303-306` | Locked space: `filter: blur(18px) saturate(.6)` on `#tabbrowser-tabpanels` and `#tabbrowser-arrowscrollbox` | Full-viewport blur of live browser content: expensive on the GPU and not a privacy boundary (the page keeps running behind it). | Opaque `#aki-lock-card` backdrop (solid, no blur). Also hide tab titles. |
| `src/aki/design/aki-design.css:111-133` | `.aki-splash-frame::before`: `inset: -12%`, 7 radial gradients, `animation: ... 48s infinite alternate` (translate+rotate+scale) | Compositor-only (good), but a window-sized layer that animates forever keeps the compositor busy: battery and idle GPU use in a browser sold as resource-efficient. Reduced motion is handled (`:140-144`). | Pause when the window is unfocused or minimised (`animation-play-state`) or when on battery; default to static. |
| `src/aki/design/aki-polish.css:38-42` | `transition: filter 260ms` plus two stacked `drop-shadow()` on each tab's `.tab-background` | `filter` with `drop-shadow` on N tabs is not compositor-accelerated in Gecko (UNVERIFIED; needs a build with a profiler). | Use a pseudo-element with a static `box-shadow` whose `opacity` fades. |
| `src/aki/design/aki-design.css:34-45` | `:root[aki-spring]` forces `transition-timing-function: var(--aki-spring) !important` onto `.tabbrowser-tab`, `#navigator-toolbox`, `.urlbarView` | Does not set a duration, and the `linear()` curve overshoots to 1.103. If Zen transitions `width`, `margin`, `height` or `max-height` there, the sidebar and rows will overshoot-wobble. Under reduced motion the Zen duration is untouched. | Make the default spring non-overshooting (see tokens). Never `!important` on layout properties. Scope reduced motion globally. |
| `src/aki/design/aki-design.css:38-41` | `transition: ... box-shadow` on `#zen-workspaces-button toolbarbutton` | Paint per frame, small area. | Drop `box-shadow`; use `opacity`/`background-color`. |
| `src/aki/sidebar/aki-sidebar.css:30,41` | `opacity 0.6s ease` on sleeping tabs | Compositor-safe, but 600ms is slow. Reduced motion is handled (`:96-100`). | 240ms. |
| `src/aki/welcome/aki-welcome.css:54` | `transition: width 0.9s` (progress line) | Layout, on a 2px bar. | `transform: scaleX`. |
| `src/aki/welcome/aki-welcome.css:115,241` | Infinite float (6s) and CTA shine (4.5s) | Compositor-OK. Both disabled under reduced motion (`:298-310`, `:633-637`). | Keep. |
| `src/aki/window-controls/aki-window-controls.css:61` | `backdrop-filter: blur(12px)` on the top-right notch | Small area, static. | Keep; fall back to a solid fill. |
| `src/aki/launch/aki-launch.css:61,83,129` | `will-change: ... filter`, `filter: blur(18px)` on logo letters | One-shot 1.75s, small elements. `filter` animation is not compositor-driven in Gecko. | Acceptable (one-time); replace the blur-in with opacity+translate on a low-end flag. |
| `src/aki/launch/*` | Easings run through WAAPI + `linear()` (`aki-launch-motion.mjs`) | Good pattern: no rAF loop. | Reuse this approach for the shared tokens. |
| `src/aki/ai/aki-ai.css:385-395,417`, `aki-v2.css:186,602-606`, `aki-looks.css:20-31` | Flash, toasts, toast transitions | `aki-looks.css:26-31` zeroes all durations only under `:root[aki-look]`, which is the default (`orbit`), but is a `*` selector. The AI toast has no own reduced-motion rule. | One root-level `@media (prefers-reduced-motion: reduce)` rule (below). |

### 4b. Inherited from Zen (not Aki-owned, but they are what the owner feels)

| File:line | What |
|---|---|
| `src/zen/common/styles/zen-theme.css:200-202` | `--zen-hidden-toolbar-transition: 0.15s ease-in-out` |
| `src/zen/common/styles/zen-browser-container.css:36` | `transition: margin` |
| `src/zen/compact-mode/toolbar.inc.css:34` | `transition: height` |
| `src/zen/tabs/zen-tabs/vertical-tabs-topbar.inc.css:18` | `transition: height, opacity` |
| `src/zen/media/zen-media-controls.css:48,288` | `transition: height` |
| `src/zen/spaces/zen-workspaces.css:406,503` | `padding-top` and `margin-inline-end` |
| `src/zen/library/zen-library.css:78` | `transition: width` |
| JS | Spaces, compact mode and the vertical tabs manager animate via the vendored Motion library with `type: "spring", bounce: 0` (`ZenSpaceManager.mjs:2500`, `ZenCompactMode.mjs:483`, `ZenVerticalTabsManager.mjs:177,220`). |

These are Zen's decisions. They are fast (0.1 to 0.3s) and non-bouncy, which is the right feel. Aki's overshoot spring (`aki-design.css`) is the inconsistent one.

### 4c. Proposed spec

**Rules**
- Animate only `transform`, `opacity` (and `scale`/`translate`/`rotate` properties).
- Never animate `width`, `height`, `top`, `left`, `margin`, `box-shadow` or `filter` on areas larger than a control.
- One `@media (prefers-reduced-motion: reduce)` block at the root that zeroes durations and stops infinite animations.

**Tokens** (one file, `:root`):

| Token | Value | Use |
|---|---|---|
| `--aki-dur-instant` | 90ms | hover/press feedback, icon opacity |
| `--aki-dur-fast` | 150ms | tooltips, page-action fade, pills |
| `--aki-dur-base` | 240ms | tab open/close, selection, panels in |
| `--aki-dur-slow` | 380ms | space switch, sidebar fold (matches today's `--aki-spring-duration`) |
| `--aki-ease-out` | `cubic-bezier(.16, 1, .3, 1)` | entrances (already used at `aki-newtab-common.css:20`) |
| `--aki-ease-in` | `cubic-bezier(.4, 0, 1, 1)` | exits (about 70% of the entrance duration) |
| `--aki-ease-inout` | `cubic-bezier(.6, 0, .2, 1)` | moves (the Dawn Line sweep, `AkiLaunch` docs, `docs/aki-features.md` section 11) |
| `--aki-spring` | non-overshooting critically-damped `linear()` (matches Zen's `bounce: 0`) | default for tab/space/sidebar |
| `--aki-spring-playful` | the current 10% overshoot, capped at 4% | toast and space pill only |

Remove `--aki-dur-1/2/3` (`aki-looks.css:15-17`) in favour of the above so there is one set.

**Transitions to add or fix**

| Element | Motion | Properties |
|---|---|---|
| Tab open | Fade in + 4px rise, `--aki-dur-base`, `--aki-ease-out` | `opacity`, `translate` (not `height`) |
| Tab close | Fade out + 0.98 scale, `--aki-dur-fast`, `--aki-ease-in` | `opacity`, `scale` |
| Tab select | Background crossfade (a pseudo-element's `opacity`) | `opacity` |
| Space switch | Keep Zen's JS slide (`ZenSpaceManager.mjs:2489-2563`). Cross-fade the accent colour at `--aki-dur-base`. | none new |
| Sidebar fold / compact reveal | Keep Zen's JS (`ZenCompactMode.mjs:472-533`). Do not force Aki's overshoot onto `#navigator-toolbox` (`aki-design.css:42-44`). | none new |
| Urlbar open (breakout) | Panel fades in + `scaleY(.98 -> 1)`, origin top, `--aki-dur-fast`, `--aki-ease-out` | `opacity`, `scale` |
| Page-action icons | Fade 70% to 100%, `--aki-dur-instant` | `opacity` |
| AI sparkle, media pill | Fade and `translateX(4px)` reveal on urlbar hover | `opacity`, `translate` |
| Toasts | Rise 8px + fade, `--aki-spring-playful` | `opacity`, `translate` |

All of this is **UNVERIFIED (needs a build)**: how Zen's own transitions interact with these overrides, and frame times. Profile with Firefox Profiler on a Windows build before shipping.

## 5. Windows taskbar and app icon audit

### 5a. What exists (measured, not assumed)

| Asset | Content (measured) | Problem |
|---|---|---|
| `configs/branding/release/firefox.ico`, `firefox64.ico` | 5 frames: 16, 32, 48, 64, 256 (all PNG-compressed). Identical md5. | No 20, 24, 30, 36, 40 frames. 24px (taskbar at 100%) falls back to scaling the 32px frame. |
| `configs/branding/release/pbmode.ico` | 16, 32, 48, 64, 128, 256. **Pixel-identical to the normal icon** at 16/32/48/256. | No private-window distinction. |
| `document.ico`, `document_pdf.ico` | Same set as `pbmode.ico` (same md5), same art. | File-type icons are the app icon, no document shape. Not a taskbar issue, but wrong for Explorer. |
| `VisualElements_70.png`, `_150.png` | **1042x1046 each, identical** (md5 `b8862e80...`). Visible halo and clip at the edge (render at `configs/branding/release/VisualElements_150.png`). | Neither 70 nor 150, and not square. The generator preserves the existing dimensions (`generate-branding-icons.py:86-88`), so it stretched 1024x1024 to 1042x1046. |
| `PrivateBrowsing_70.png` / `_150.png` | 126x126 and 270x270 | Same art as the app icon (script maps `*Browsing*` to `ICON`, `:18` docstring and `:73`). |
| `logo16/22/24/32/48/64/128/256/512/1024.png` | 16 to 1024 | Linux set. Same downscale. |
| Installer wrapper | `.github/workflows/windows-installer.yml:207-223` swaps the 7-zip SFX stub icon with `rcedit` to `firefox.ico`, `continue-on-error: true` | A failed swap is silent and the installer keeps Mozilla's icon. Check in the next CI artifact (`CLAUDE.md` section 6 item 3 already lists this). |
| `tools/aki-setup` | `aki-setup.rc:2` embeds `firefox.ico`; `app.rs:117-126` uses it for window and taskbar | Inherits all of the above. `tools/aki-setup/ui/aki-icon.png` is 112px of the same 3D art. |
| `surfer.json` | `backgroundColor: "#282A33"` (the Zen/Firefox default) for `release` and `twilight` | Possibly the Start tile background. UNVERIFIED how the build uses it. Not an Aki colour. |
| Jump list, taskbar overlay, alt-tab | Gecko code, not in this repo | **UNVERIFIED (needs a build).** From memory of Gecko: jump-list tasks and private windows use icon resources from the exe/`pbmode.ico`. I could not confirm here (no Gecko tree). |

### 5b. Generation pipeline faults (`tools/branding/generate-branding-icons.py`)

| Line | Fault |
|---|---|
| `:52-59` | Every size comes from `Image.open(aki-icon-3d.png).resize(..., LANCZOS)`. No per-size design. |
| `:90-93` | `.ico` sizes are read back from the existing file (`Image.open(p).info["sizes"]`), so a missing size can never be added. |
| `:24-27` and `render-3d-icon.sh` | The 3D master needs headless Chrome (cairosvg can't do the blur filters). A flat master would not. |
| CI | Regenerates icons on every build (`windows-installer.yml:80-83`), so a hand-edited ICO would be overwritten unless the script itself is changed. |

### 5c. What the pixels show

Rendered 1:1 and 3x nearest-neighbour: `docs/upgrade/research/shots/icons/compare-small-sizes.png`. Top row is current. 20 and 24 are simulated as Windows would, by scaling the 32 frame with a bilinear filter. Left half is a dark taskbar `#202020`, right half a light one `#f3f3f3`.

| Size | Current mark |
|---|---|
| 16 | The inner bowl closes into a blob, the stem merges, and the outer ring is about 1.5px of pink with a smeared shadow. Reads as a swirl, not an "a". |
| 20 / 24 | Soft and blurred (downscaled 32 frame). The drop shadow is a halo that dirties the light taskbar. |
| 32 / 48 | Readable but the glossy clay look is the "childish" part. Inner "a" reads as a "9" or "q" because the bowl opens upper-right and the stem is on the right. |
| 256 | Glossy, puffy, with a dark-magenta extrusion (`branding-src/aki-icon-3d.png`). |
| Contrast | Mid-pink (`#F07AB0`-ish) on light `#f3f3f3` is about 2.3:1 and the shadow adds a grey halo. On dark, about 6:1 (computed by hand from sRGB luminance). Pink only, no dark anchor. |

Microsoft's scale table (<https://learn.microsoft.com/en-us/windows/apps/design/style/iconography/app-icon-construction>) says: taskbar, search results and Start all-apps use **24 / 30 / 36 / 48 / 60 / 72 / 96 px** at 100 / 125 / 150 / 200 / 250 / 300 / 400% scale. Context menu, title bar and tray use **16 / 20 / 24 / 32 / 40 / 48 / 64**. Start pins use **32 / 40 / 48 / 64 / 80 / 96 / 256**. "Apps should have, at the bare minimum: 16x16, 24x24, 32x32, 48x48, and 256x256". Windows takes an exact match first, otherwise the next size above scaled down. Aki ships 16, 32, 48, 64, 256: **no 24**, so the default 100%-scale taskbar icon is a 32px frame scaled down.

The same page's packaged-app `targetsize-N`, `altform-unplated` and `altform-lightunplated` assets are for MSIX/UWP packages (a missing unplated set puts a system plate behind the icon). Aki ships an unpackaged 7z/NSIS installer, so the lever here is the **`.ico` frame set**, not those filenames. I did not find a Microsoft statement that Win32 `.ico` icons get a system plate. If Aki later ships an MSIX, add the unplated and lightunplated sets then.

Microsoft's design principles on the same site (<https://learn.microsoft.com/en-us/windows/apps/design/style/app-icons-and-logos>): "Keep it simple", "singular element using simple forms". The clay icon has blurred shadows, extrusion and highlights, which is the opposite.

### 5d. Proposal: refined mark and icon set

**Candidates written (candidates only, not in `branding-src/`):**

| File | What | Use |
|---|---|---|
| `docs/upgrade/research/shots/icons/cand-A-dawn-plate.svg` | Squircle plate (rx 28 of 128), Dawn gradient 135deg `#FF9E7A`, `#FF7EB0`, `#8D7BFF`, **flat white mark**, mark at 0.74 scale with the original stroke 12.56, 1px top highlight (static, no blur). | 32, 40, 48, 64, 256 frames; Start tile; installer; About. |
| `docs/upgrade/research/shots/icons/cand-A-small.svg` | Same plate with **no gradient** (solid `#FF7EB0`), mark at 0.84 scale and stroke 17. | 16, 20, 24 frames (and 30 if added). |
| `docs/upgrade/research/shots/icons/cand-C-ink-plate.svg` | Ink plate `#1d1828` to `#0c0b10`, gradient mark, 1px 10% white rim. | **Private-window icon** (`pbmode.ico`, `PrivateBrowsing_*`) and an alternative for 256 / Start. |
| `docs/upgrade/research/shots/icons/cand-B-unplated-mark.svg` | Unplated gradient mark, flat, stroke 15 at 1.12 scale. | In-app logo, website, About; **not** a taskbar icon (low contrast on light). |
| `compare-small-sizes.png`, `compare-256.png` | Current against candidates at 16/20/24/32/48 on dark and light taskbars, and at 256. | Visual check. |

Rendered with headless Chromium (the same engine `tools/branding/render-3d-icon.sh` uses). I looked at the renders; a first run clipped the bottom rows, so I re-ran with a bigger window.

**Findings from the renders:**
- A and A-small keep their own contrast on dark and light taskbars because the plate carries it. This is why I recommend a **plate for the taskbar**, even though Windows icons are normally unplated: the pink-only mark has no dark anchor and goes weak on a light taskbar (about 1.8 to 2.3:1).
- C (ink plate) is the most adult at 48 and above, but at 16 to 24px on a dark taskbar the plate disappears into the bar (the plate edge is `#0c0b10` on `#202020`). That is why C is for private windows and large sizes only.
- B (unplated) reads well on dark but weakly on light.
- At 16px, any version with the full three-stroke mark shows the "a" bowl as a dot. A-small's heavier stroke (17 versus 12.56) keeps it a ring down to 20px. At 16px it is still marginal.

**Precise spec for the refined mark:**

| Item | Spec |
|---|---|
| Geometry | Keep the existing Dawn-arc geometry from `branding-src/aki-logo.svg`: outer arc r 45 centred (64,64), bowl r 14.44, stem at x 78.44 from y 59.16 to 84.15. Round caps and joins. |
| Plate | Squircle: 128 viewBox, inset 4, corner radius 28 (about 22%). Inset 2 and radius 30 for the small variant. |
| Tiers | **>=32px:** Candidate A (gradient plate, white mark, stroke 12.56, scale 0.74). **<=24px:** A-small (flat `#FF7EB0` plate, stroke 17, scale 0.84, no highlight). **16px:** A-small, and test dropping the bowl hole (a solid "a" blob at stroke 19) if the bowl still closes. |
| Gradient | Drop it at <=24px (invisible anyway, and flat edges stay crisp). Keep 135deg `#FF9E7A` to `#FF7EB0` to `#8D7BFF` at larger sizes. |
| Effects | **None**: no blur, no drop shadow, no inner shadow, no extrusion. At most a 1px static top highlight at >=48px. |
| Legibility | The mark reads as "9" or "q". If the owner wants it to read "a", open the bowl to the left, or enlarge the stem gap. That is a brand decision, so I did not change the geometry. |
| Plate versus unplated | **Plated** for the taskbar, Start, installer and Alt-Tab. **Unplated** (B) only for in-app and web use. |
| Light versus dark | The plate carries contrast on both, so no separate light/dark icon is needed for a Win32 build. |
| Colour palette | Use the `docs/brand.md` values (`#ff9e7a`, `#ff7eb0`, `#8d7bff`), not Dawn Line (`#ff9688`, `#ee7fc0`, `#aa7de6`). See the palette fork in section 2. |

**Delivery changes (for Dev 1; not done by me):**
1. `branding-src/`: add a flat master (A and A-small) and drop the dependence on `aki-icon-3d.png`. With no filters, `cairosvg` renders it, so `render-3d-icon.sh` and headless Chrome are no longer needed.
2. `generate-branding-icons.py`:
   - Render each frame from the SVG at its exact pixel size, using the small master for <=24.
   - Hard-code the frame list: **16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 96, 256** for `firefox.ico` (Microsoft's full list; at minimum 16, 20, 24, 32, 40, 48, 64, 256).
   - Make `pbmode.ico` use candidate C.
   - Give `document.ico` and `document_pdf.ico` a page-shaped icon (or accept the app icon).
3. `VisualElements_70/150.png` and `PrivateBrowsing_*`: generate at true 70x70 and 150x150 (and the 2x). Reconcile `surfer.json` `backgroundColor` (`#282A33`) with the brand.
4. Check the installer wrapper icon swap in the next CI artifact. `continue-on-error: true` at `windows-installer.yml:209` means a failure is silent.
5. Windows also caches icons. After changing them, a test machine needs an icon-cache clear (`ie4uinit -show`) and a re-pin of the taskbar shortcut to see the new icon. UNVERIFIED (needs a build).

## 6. UNVERIFIED (needs a build)

- Everything in section 4 about real frame times, and how Zen's transitions react to the `!important` timing overrides in `aki-design.css:34-45`.
- Whether the sidebar-foot "expand" button and compact-mode toggle look confusingly similar (row 14). I only read the code.
- Whether `stroke="context-fill"` in `data:` URIs works in chrome CSS (the X1 set).
- Whether the side-apps strip is hidden when the store is empty.
- The Windows taskbar, jump-list, overlay and Alt-Tab icons actually shown (Gecko code is not in this repo).
- How `surfer.json` `backgroundColor` feeds the Start tile.
- Whether the installer's `rcedit` swap succeeded in CI.
- Rendering of the candidate SVGs in the real `.ico` (I rendered the SVGs in Chromium; Windows' own scaler and the `.ico` PNG frames were not tested).

## 7. Open questions for the owner

1. **Taskbar icon.** Is the plated Dawn icon (A, flat gradient squircle with a white mark) the direction, or would you prefer the dark ink plate (C), or an unplated mark? A for the taskbar and C for private windows is my recommendation. Candidates are in `docs/upgrade/research/shots/icons/`.
2. **The mark itself.** The "a" reads as a "9" or "q". Keep the geometry as is, or open it up so it reads as an "a"?
3. **macOS-style window dots on Windows.** Default them off and use right-aligned flat Windows buttons, or keep the dots?
4. **Palette.** Use the `brand.md` gradient (`#ff9e7a`, `#ff7eb0`, `#8d7bff`) everywhere, or the Dawn Line one (`#ff9688`, `#ee7fc0`, `#aa7de6`)? Both are in the code today.
5. **AI sparkle.** Replace it with a mono glyph, or keep a gradient sparkle as the AI signature?
6. **Space icons.** OK to prune the 88-icon picker to about 24 neutral glyphs? Existing users' chosen icons would still render.
7. **Sidebar toggles.** Merge "compact mode" and "collapse sidebar" into one control?
