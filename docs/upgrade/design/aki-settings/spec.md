# Aki Settings look v1: spec

Designer proposal for Dev 1. Status: **designed and screenshotted in Chromium; not built, not run in Gecko.** Everything marked "needs a build" cannot be confirmed here.
Brief (CEO): professional, glassy, "mad good". Aki dawn brand, light and dark, AA, 32 px+ targets, reduced motion, compositor-only motion, no backdrop-filter or blur on moving layers (v5 rule).

Files (this folder):
- `aki-settings-look.css`: the drop-in sheet. Targets the **real** ids and classes in `src/zen/settings`. The mock uses this same file, so what you see is what the patch does.
- `mock.html`: `?view=general|appearance|states&theme=light|dark&full=1`. Strings are the en-US ones from `locales/en-US/browser/browser/zen-settings.ftl` with Aki as the brand name.
- `shots/`: `general`, `appearance-top`, `appearance-long`, `states`, each `-light` and `-dark`.
- `../_tools/aki-settings-contrast.mjs`: computed contrast (output below). `../_tools/aki-settings-shots.mjs`: regenerates the shots.

## 1. What is wrong today (read from the source)

1. The accent is `AccentColor` (the OS accent). Selected nav and primary buttons are system blue on Mac and plain grey on Windows. Nothing says Aki.
2. Flat greys: sidebar `#262626` / `#e9e9eb`, cards `rgba(255,255,255,.045)`. No depth, no edge, no field. Light cards are nearly the same as the page.
3. The hierarchy is compressed. Page title 2.15rem but group headings and row labels are nearly the same weight. Rows have no secondary line except a few.
4. Sizes are odd rem values (1.077rem body, 0.615rem tiny) that are not the Aki type scale.
5. Controls are mixed: Firefox `menulist`, Firefox `moz-toggle`, Zen buttons, custom Aki Customize widgets. Each looks like a different product.
6. Hover is a `background` change (paint, not compositor). Focus uses Firefox's default ring.
7. The default window is 760 px wide: a 208 px rail leaves 552 px, and a row label plus a 40 px switch plus 32 px page padding gets cramped.

## 2. Direction

One restrained idea: **a quiet dawn field, with frosted cards floating on it.**
- The window has one static backdrop: the Aki paper/ink base with three very soft washes (coral top-left, violet bottom-right, cyan top-right). The washes never move and never scroll.
- The nav rail is a frosted plate. Content cards are frosted cards. A selected nav item is a brighter chip.
- Dawn colour appears once, as the brand rule says: a 2 px vertical dawn gradient on the selected nav item. The primary fill is ink in light and coral in dark (tokens.css role `accent-fill`).
- Nothing gimmicky: no gradient text, no glow, no animated background, no emoji.

## 3. Tokens

All values come from `tokens.css` / `tokens-chrome.css`, with **two dark deviations** that I computed as necessary on glass (section 9):

| Role | Light | Dark | Note |
|---|---|---|---|
| base | `#f4f2ee` | `#100f14` | tokens `--bg` |
| text | `#17131f` | `#f2eff6` | |
| muted | `#57525c` | `#b4aec0` | **dark deviates** (tokens `#aaa4b6`): 4.08 on the selected segment track, 4.58 now |
| control edge | `#85807a` | `#8a849c` | **dark deviates** (tokens `#77718a`): 2.55 on the glass, 3.31 now |
| accent fill / on-accent | `#17131f` / `#fff` | `#ff9e7a` / `#17131f` | primary button, switch on, selected ring |
| focus / link | `#5b46e0` | `#a99cff` | violet |
| ok / warn | `#1d7448` / `#8f5400` | `#5fd38d` / `#ffcf5a` | status dots |

Ask for the tokens owner: either raise the two dark values in `tokens.css`, or accept them as Settings-local (they are `--sv-muted` and `--sv-edge` in the sheet).

`--zen-settings-*` variables are **re-pointed** in the sheet (`:root` block), so every rule in `zen-settings-window.css` that I did not touch still picks up the new colours. `--focus-outline` is redefined once: `2px solid <focus>`, offset 2 px. That one line restyles every existing focus ring.

## 4. Type, spacing, shape

All sizes are on the Aki scale (11 / 12 / 13 / 14 / 16 / 20 / 28). System fonts only (tokens `--font-ui`). Weights 400 / 500 / 600.

| Role | Size / weight | Where |
|---|---|---|
| Page title | 28 / 600, tracking -0.02em | `#zen-settings-title` (the pane name) |
| Group heading | 16 / 600 | `.zen-settings-pane h2` |
| Row label, control text | 14 / 500 | `.zen-settings-row-text` |
| Row description, notes | 13 / 400, muted, line 1.45 | `.zen-settings-row-description`, `.zen-settings-note` |
| Customize group label | 12 / 600, muted, +0.02em | "Look", "Layout", "Window" |
| Meta (swatch names) | 11 / 400-600 | floor is 11 px |

Spacing (4 pt): window padding 32; between groups 32; heading to card 12; row min-height 52, row padding 10 / 16; separators inset 16; nav item 36 tall, gap 2; rail padding 16 / 12.
Radius: **card 14, controls 10, pill for switches** (tokens: at most two radii per screen). Window plate 20 (OS window radius, not ours).
Hit targets: buttons, menus, segments, swatches 32 px+; switch is visually 40 x 24 with a pseudo-element extending the hit area to 32 tall; nav items 36.

Window size: change `width="760"` to `width="920"` in `zen-settings-window.inc.xhtml` (min width stays 760). Needs a build to verify. I did not test the mock at 760; I expect description rows to wrap more there.

## 5. The glass (baked, no blur)

Recipe, per surface, all static paint:
1. translucent vertical gradient fill (`--sv-card`: white 86% to 66% in light; white 8.5% to 4.5% in dark),
2. 1 px **inner top highlight** (`inset 0 1px 0`),
3. 1 px **hairline** (`0 0 0 1px`),
4. soft two-layer drop shadow (`--sv-shadow`).

The "frost" is the card revealing the fixed coloured field through its translucency. Because the field is fixed and the cards scroll over it, it reads as glass while scrolling, with no `backdrop-filter`.

**Where real blur is allowed.** Nowhere in this look. Honest reasoning:
- The rail and cards sit over a smooth gradient. Blurring a smooth gradient changes nothing you can see, so real blur would cost GPU for no visual gain.
- The only thing that moves under glass is the scrolling pane, and a blurred layer over scrolling content is exactly the v5 rule's forbidden case.
- The one static candidate is the native `dialog::backdrop` scrim of the Sync dialog. A `backdrop-filter` there is technically safe (nothing behind it moves while the dialog is open). I recommend **not** doing it: the dialog already has a dimming scrim, and it is a perf risk on low-end GPUs for no gain.
- On Windows 11 the **OS Mica** material already gives real blur, for free, outside our paint. The sheet keeps Mica when present (`@media (-moz-windows-mica)`), drawing only two faint washes over it. Whether text contrast holds over Mica needs a build.

## 6. Components

**Nav rail** (`#zen-settings-sidebar`, 232 px wide, was 208): frosted plate; search field 36 tall with hairline; nine pane items then a hairline, then the four "opens Firefox settings" items with their arrow at 55%; Mods / More Settings / About Aki pinned to the bottom. Selected = brighter chip + hairline + highlight + 2 px dawn rule + weight 600. Hover = a faint overlay. The icon is 16 px, stroke 1.5.

**Cards and rows** (`.zen-settings-card`, `.zen-settings-row`): as section 5. Rows carry a label and an optional muted description; the control sits at the trailing edge, 16 px gap.

**Buttons** (`.zen-settings-button`): 32 tall, radius 10, frosted fill and hairline. **Primary** (`-primary`): solid accent-fill with an inner 22% white top highlight.

**Menu** (`menulist` in a row): 32 tall, radius 10, frosted fill, 1 px edge in `control edge` (3:1), chevron. The open popup is native and is not restyled here.

**Switch** (`moz-toggle`): 40 x 24 pill. Off: faint fill plus 1 px edge. On: accent-fill, knob in on-accent. The knob moves with `transform` only (160 ms).

**Segment** (Customize `.aki-customize-seg`): 2 px-padded track, selected segment is the same bright chip as the nav. **Accent swatches**: 20 px dot, name below, selected = 2 px base gap + 2 px accent ring. Ink/Graphite swatches use their dark-theme fills in dark (mock shows it). **Presets**: four cards with a small look thumbnail; selected = 2 px accent ring, not just a colour.

**States** (`shots/states-*.png`): default, hover, focus-visible, pressed/selected, disabled for primary button, button, switch, menu, segment and nav item.
- Hover: an overlay whose **opacity** animates 140 ms (no `background` transition).
- Press: same overlay, stronger.
- Focus-visible: 2 px violet ring, 2 px offset, on every control. Never removed.
- Disabled: 50% opacity. Disabled is exempt from contrast and never carries information alone.

## 7. Motion

Pane change: opacity 0 to 1 and `translateY(6px)` to 0, 220 ms, ease-out `cubic-bezier(.16,1,.3,1)` (tokens). Hover overlay: opacity only. Switch knob: transform only. Nothing animates `background`, `box-shadow`, `filter` or layout. `prefers-reduced-motion: reduce` removes the pane animation and the transitions.

## 8. Implementation (for Dev 1): smallest safe order

1. Add `src/zen/settings/aki-settings-look.css` (copy from here). Register it in `src/zen/settings/jar.inc.mn` and link it **after** `zen-settings-window.css` in `zen-settings-window.inc.xhtml`. One revertable commit. The window now uses the new tokens, cards and nav with **no markup change**.
2. Customize widgets (`.aki-customize-*`, `#aki-settings-startpage`): restyle to the mock's preset card, segment, swatch and dial rows. Their CSS is at the end of `zen-settings-window.css`; the mock's `.sv-*` rules are the reference. I could not copy them verbatim because the mock's markup is a stand-in; use the mock as the visual target.
3. `moz-toggle`: confirm the `::part(button)` hook in a build (`moz-toggle::part(button)` in the sheet). If it does not exist in this Gecko, fall back to the documented toggle custom properties and tell me.
4. `width="920"` in the xhtml.
5. Build, then run `tools/aki/qa/smoke.mjs`; send me the Settings shots and I compare them to `shots/`.

## 9. Contrast (computed, WCAG 2.x, worst-case field point)

`node ../_tools/aki-settings-contrast.mjs` composites the card, plate and chip over the base, and over each wash at full strength. Text needs 4.5:1, control edges and focus rings 3:1.

| Pair | Light | Dark |
|---|---|---|
| text on card | 16.69 | 10.42 |
| muted 13 px on card | 6.93 | 5.51 |
| muted on the selected segment track | 6.14 | 4.58 |
| link on card | 5.65 | 5.02 |
| status ok on card | 5.26 | 6.32 |
| control edge on card (3:1) | 3.57 | 3.31 |
| focus ring on card (3:1) | 5.65 | 5.02 |
| accent fill vs card (3:1) | 16.69 | 5.88 |
| on-accent label on accent | 18.27 | 9.07 |
| text on nav plate / chip | 15.37 / 16.96 | 11.47 / 8.66 |

Not measured (needs a real build): contrast over Windows Mica; the real `moz-toggle` and `menulist` rendering; the Windows high-contrast / forced-colors mode (the sheet does not set `forced-colors` rules; the fills vanish there and the hairlines and text remain, but unverified).

## 10. Limits, stated plainly

- The mock is Chromium. Gecko differences (scrollbars, `light-dark()` in gradient stops needs Firefox 120+, which the fork already relies on) are untested.
- The nav icons in the mock are my own simple line stand-ins; the build uses the existing `zen-icons` SVGs. If those are filled or a different weight, the line-icon toggle (`aki.design.line-icons`) decides; not judged here.
- The Customize block is built by JS in the product; the mock is a static copy of its strings and structure, not its DOM.
- The Sync dialog, Shortcuts pane, Containers pane and Search pane are not mocked. They inherit card, row, button and focus through the variables; the Shortcuts key caps (`.zen-settings-keycap`) and the sticky category rows have their own CSS and should be checked in the build.
- Right-to-left: the dawn rule has an RTL background-position override; the rest is logical-property based. Unverified.
