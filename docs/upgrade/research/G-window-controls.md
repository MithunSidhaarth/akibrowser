# G. Window controls: keep the Mac-style dots? (research, 2026-12-20)

Researcher 1. Research only. Nothing here was run in an Aki build: everything about in-browser behaviour is **UNVERIFIED (needs a build)**. Reopens plan decision C.

## Summary
1. What ships today is **Mac-looking dots in Windows positions**: top-RIGHT, order min / max / close, in a dark-glass chip (`src/aki/window-controls/aki-window-controls.css:43-63`). Not a true Mac layout.
2. Evidence of demand is **thin**: a niche enthusiast audience wants it as an option. Windows, GNOME and Ubuntu all kept the right side. No survey data found either way.
3. By source reading, restyled buttons **keep Windows 11 Snap Layouts** (same `appearance:none` technique Firefox uses). The real costs are in our CSS: 20px-wide cells, a dead 8px corner strip, colour-only meaning, no high-contrast branch, reduced-motion bug, autohide on by default.
4. **Recommendation: Option C**, Dawn-styled native Windows geometry as default, with the dots as an opt-in in Settings after the fixes in section 5. If the owner insists on dots as default, section 5 is the minimum.

## 1. User reaction evidence (thin, high selection bias)
| Source | What it shows |
|---|---|
| Zen docs, about:config flags: `zen.view.experimental-force-window-controls-left` "Forces the window controls to appear on the left side of the window. Disabled by default." https://docs.zen-browser.app/guides/about-config-flags | Zen offers placement flags only, no traffic-light style. Mac look is a community mod. |
| Neowin on Zen releases (secondary) https://www.neowin.net/software/zen-browser-117b/ | Zen moved Windows/Linux controls toward "more native... flat". |
| Arc for Windows: no first-party doc found. Heise: follows "the design language of Windows 11" https://heise.de/-9704710 | Weak evidence Arc kept Windows placement. |
| Vivaldi mod restyling buttons to macOS look https://github.com/AntonioNarcilio/vivaldi-window-buttons-mod | Enthusiast mod; a Vivaldi moderator says CSS mods stopped applying once buttons became native (not fetched). Nothing found for Opera/Edge. |
| Steam request: "option to move the Minimize, Maximize, and Close buttons to the left side ... style these buttons to match the macOS design"; reply: no guidelines, inconsistency https://steamcommunity.com/app/1787090/discussions/0/4417550902862643860 | Niche enthusiast signal, not majority. |
| HowToGeek on Ubuntu moving buttons back right: "A user survey narrowly expressed a preference for the right." https://www.howtogeek.com/320836/ubuntus-window-buttons-are-moving-back-to-the-right-after-all-that-innovation/ | Reason was consistency with GNOME, not strong user preference. |
| Linux Mint forum, layout option removed: "a horrible, terrible, ABSOLUTELY INFURIATING change"; dev: "leads to confusion and bug reports" https://forums.linuxmint.com/viewtopic.php?t=307615 | People want **choice**; consistency inside a desktop matters. |
| GTK `gtk-decoration-layout` https://docs.gtk.org/gtk3/property.Settings.gtk-decoration-layout.html | On Linux left/right is a user setting. Windows has no OS-level equivalent. |

Reading: no evidence of widespread like or dislike. Not found: Reddit/HN threads (403 or search-summary only, not opened).

## 2. Accessibility and usability
| Topic | Finding | Source |
|---|---|---|
| Hit target | WCAG 2.2 SC 2.5.8 AA: "at least 24 by 24 CSS pixels", with a spacing exception (24px circle must not touch another target). Our cells are 20x28 with centres 20px apart, so the circles overlap: **fails** by my reasoning. Dot size (12px) is irrelevant, the button box counts. WCAG formally covers web content; use as benchmark. | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html |
| Windows size | Standard title bar is 32px tall, caption buttons full-bleed. The 46px width is NOT in a Microsoft page I could open; my estimate from Firefox's `padding: 8px 18px` + ~10px glyph is ~46px (estimate). | https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design |
| Fitts's law | "the screen edges act as natural walls for the cursor". Native close is flush in the corner, so overshoot is free. Aki's close cell ends 8px short of the right edge (container padding, `:55`), so slamming the corner does nothing. Vertical axis still fine (`top:0`). A true left placement keeps the corner benefit on the left but loses learned position (muscle memory, not geometry). | https://www.nngroup.com/articles/fitts-law/ ; Mozilla treated corner reach as a bug: https://bugzilla.mozilla.org/show_bug.cgi?id=2038022 |
| Snap Layouts | Gecko supports it on the native max button: `nsWindow::ClientMarginHitTestPoint` returns `HTMAXBUTTON` inside the registered button rect. Firefox CSS: "Even though we use appearance: none, -moz-default-appearance is necessary for Windows 11's 'snap layouts' feature". The rect is the button's CSS box, so a restyled dot should keep it **if** the box stays rendered, no `display:none`/`visibility:hidden`, and `-moz-default-appearance` is untouched. Aki's CSS touches none of these. Autohide (`opacity:0`) still paints, so hovering the invisible button would still pop the flyout. | https://bugzilla.mozilla.org/show_bug.cgi?id=1718629 ; https://bugzilla.mozilla.org/show_bug.cgi?id=1730309 ; https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-snap-layout-menu |
| Mica | With Mica, native caption buttons must be shown; hiding them "breaks features like Windows 11 Snap Layouts". Whether Aki enables Mica: not checked. | https://bugzilla.mozilla.org/show_bug.cgi?id=1934139 |
| Drag / system menu | Microsoft: right-click on non-interactive title bar shows the system menu, double-click toggles maximize, "Do define a drag region along the top edge". Aki collapses Zen's full-width top strip (`:35-40`), likely shrinking drag, right-click and double-click-to-maximize surface. Needs a build test. | titlebar-design page above |
| Colour only | Microsoft: "Do not rely solely on color to convey important information." Dots are red/yellow/green; glyphs only on group `:hover` (`:141`), not keyboard focus. WCAG 1.4.1 (stated from memory, not fetched). | |
| Contrast / forced-colors | Firefox's own CSS has `@media (prefers-contrast)` branches; Aki has none (confirmed by reading the file). | `browser/themes/windows/browser.css` (Firefox source snapshot) |
| Accessible names | Stock Firefox gives only localized tooltips (`browser.ftl`). Aki changes nothing, so no worse than stock. Alt+Space and Win+Arrow are OS-level, not re-verified in Gecko. | |

## 3. What looks wrong today (file:line, `src/aki/window-controls/aki-window-controls.css`)
| # | Defect | Where |
|---|---|---|
| 1 | Dark-glass chip `rgba(18,16,22,.55)` + `backdrop-filter: blur(12px) saturate(140%)`, fixed, z-index 10000, floats over page content. Foreign on light pages and on the Dawn chrome. | 43-63 |
| 2 | Dots 12px, cells 20x28, gap 0 so dots sit 8px apart; header comment claims "8px gap, 28px hit area" (not what the code does). Below 24px minimum. | 24, 74, 80-82, 106-107 |
| 3 | 10px/8px container padding is not clickable: corner slam does nothing; close is not flush. | 55 |
| 4 | Colours `#ff5f57 / #febc2e / #28c840` are macOS system colours, unrelated to the Dawn palette; colour-only meaning. | 125, 130, 135 |
| 5 | `0.5px` border `rgba(0,0,0,.18)` vanishes at 100% DPI. | 111 |
| 6 | Glyphs are 8px, 1.1 stroke, dark brown/green: tiny, and shown on `:hover` only, never on `:focus-visible`. No focus ring. | 127-137, 141 |
| 7 | Inactive dots `#ddd6d3` (light grey) on a dark chip read brighter than the active state; macOS inactive is dim. | 184 |
| 8 | Autohide default **on** (`prefs/zen/aki-window-controls.yaml`): `opacity:0 !important` but still clickable, so a first-time user cannot see how to close or minimise. Poor discoverability. | 158-160 |
| 9 | Reduced motion does not work: base `transition: opacity .15s ease !important` (:160) beats `transition: none` without `!important` (:177-179); the `::before` opacity transition (:164) is not covered at all. | 158-180 |
| 10 | No `forced-colors` / `prefers-contrast` branch. | whole file |
| 11 | Collapsed top strip (`visibility:hidden`, :35-40): drag region and double-click-maximize surface may be gone. UNVERIFIED. | 35-40 |

## 4. Options
| | A. Keep dots as default, better look | B. Dots as opt-in, better look | C. Native Windows geometry styled in Dawn (default), dots opt-in |
|---|---|---|---|
| Muscle memory / Fitts | Worse than native unless fixed (flush corner, 24px cells) | Same as native by default | Native: flush corner, ~46x32 |
| Snap Layouts | Probably kept (source reading), needs a build | Kept by default | Kept; Firefox's own technique |
| Accessibility | Needs shapes on focus, forced-colors branch | Default is native a11y | Native a11y path incl. `prefers-contrast` |
| Matches owner's taste | Yes | Partly | Partly: "Dawn" look, no dots by default |
| Cost | M (redraw + fixes) | M | S for default (CSS recolour), plus M for opt-in dots fix |
| Risk | Highest: untestable here, owner is unhappy with the current look | Medium | Lowest |

Option C Dawn styling (plain CSS on selectors Aki already touches): keep ~46x32 flush top-right, glyph colour from the Dawn accent, hover tint from the Dawn gradient at low alpha, red-family close hover kept, Firefox's `prefers-contrast` and `:focus-visible` rules kept.

## 5. Recommendation
**Pick C as default, B as the opt-in** ("Window buttons: Windows / Mac-style dots" in Settings, no nagging, no pre-selection tricks). Why: the evidence shows demand for the dots as a choice, not as a default; the native path keeps corner target, Snap Layouts and high-contrast for free; and it is the only form that is low-risk without a build.

If the owner wants dots as default anyway, minimum fixes before shipping:
1. Cells at least 24px wide, close cell flush to the screen corner (move the padding inside the button).
2. Replace macOS red/yellow/green with Dawn-derived colours that differ in shape or glyph, not hue alone; glyph visible on `:focus-visible` and `:hover`, with a visible focus ring.
3. Drop the dark glass chip: use the chrome surface colour, no `backdrop-filter`.
4. Autohide default off (or only fade the glyphs, never the dots).
5. Fix reduced motion (`!important`), add `forced-colors`/`prefers-contrast` fallback to Firefox's own look, make 0.5px border 1px.
6. Verify in a build: Snap flyout on the max dot, drag region and double-click-maximize with the strip collapsed, window-inactive look.

## 6. Unverified (needs a build or device)
Snap Layouts on a restyled max button; left-anchored flyout (no Microsoft statement found); drag/double-click surface with the strip collapsed; Mica interaction; accessible names in the tree; forced-colors rendering; Reddit/HN/Vivaldi-forum threads were not opened (403 or search summary only); 46px Windows width is an estimate.
Source snapshots of Firefox code came from the mozilla-firefox GitHub mirror `main`, line numbers may drift.
