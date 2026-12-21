# Window controls: hand-off for Dev 1

Designer, 2026-12-20. CEO decision: **Dawn dots are the default; Windows-in-Dawn is the Settings alternative.** Look: [`desktop/window-controls.html`](desktop/window-controls.html). If this page and that one disagree, that one wins. Everything here needs a build to verify.

Pref: `aki.window-controls.style` = `dots` (default) | `windows`. Reflect it on `:root` like the existing `aki-window-controls` attribute.

## Dawn dots (default)

**Placement.** Top-left, inside the sidebar's top row, before back, forward and reload. Order: close, minimise, maximise. Each hit cell is 32 px wide (`--aki-hit`) and the full row height (44 px). The **close cell runs flush to the window's top-left corner** (its width is 32 px plus the row's left padding), so a corner slam closes.

**Geometry.** Dot 10 px, `border-radius: 50%`, 1 px inner ring. On hover or keyboard focus: `scale: 1.2` (12 px) and the glyph appears. `transition: scale, background-color` at `--aki-dur-fast` with `--aki-ease-out`; the glyph fades with opacity at the same timing.

**Colours** (hex, glyph is `rgba(23,19,31,.82)`, 6 px, 1.2 px stroke, round caps):

| | close | minimise | maximise |
|---|---|---|---|
| Rest, light chrome | `#b87063` | `#9f7d4b` | `#5a8a9b` |
| Rest, dark and private | `#a86a60` | `#a38a5c` | `#5f8d9c` |
| Hover or focus (both) | `#ef6a55` | `#eeb24f` | `#45b4d6` |

Rest colours are 3:1 or better on the chrome (and on the 7% space wash), checked in `contrast.md`, Chrome components. Ring: `rgba(23,19,31,.24)` light, `rgba(255,255,255,.16)` dark. Hover is **group-wide**: pointing at any dot brightens all three, as on macOS.

**States.**
- Pressed: `scale: 1.08`, plus `inset 0 0 0 6px rgba(23,19,31,.14)`.
- Keyboard focus: `outline: 2px solid var(--aki-focus); outline-offset: 2px` on the dot, with scale 1.2 and the glyph shown.
- Window inactive: all three become a solid `var(--aki-border-strong)` fill (3:1 on the chrome) plus the ring, no glyph. Not faded.
- Touch and pen: `@media (hover: none) { glyph opacity: 1 }`, so there is no colour-only state.
- Wake on focus (optional, signature): see `desktop/signature.html`, section 1. Skip for RC1 if not cheap.

**Accessibility.**
- Keyboard: the three dots are tab stops in the order close, minimise, maximise, right after the sidebar toggle and before back. Left and Right move between them, Enter or Space activates. Alt+Space still opens the system menu. Hover and focus look the same.
- Names: "Close", "Minimise", "Maximise" (restore: "Restore"). Tooltip on maximise: "Maximise. Win+Z for layouts".
- `forced-colors: active`: drop the colours. `background: Canvas; box-shadow: inset 0 0 0 1px CanvasText; color: CanvasText;` glyph always visible.
- `prefers-reduced-motion: reduce`: no scale or fade, state changes only.

## Snap Layouts (the risk)

The maximise dot must be the real `.titlebar-max` element: leave `-moz-default-appearance` alone, restyle with `appearance: none`, never `display: none` or `visibility: hidden` on any caption button. Gecko then answers `HTMAXBUTTON` for its box. If a build shows no flyout, in order: (1) re-check the rule above; (2) keep the "Win+Z for layouts" tooltip; (3) ship "Windows" as the Settings option. **No invisible native button in the top-right corner.** Also verify drag from the strip beside the nav row (`-moz-window-dragging: drag`), double-click to maximise, and the inactive look.

## Windows in Dawn (alternative)

Native geometry, flush top-right: three cells **46 x 32**, 10 px glyphs (min `M0 5h10`, max a 9 px square, close a cross), stroke 1 px.
- Rest: glyph `var(--aki-text-muted)` on the chrome colour, no plate.
- Hover: `var(--aki-hover)`, glyph `var(--aki-text)`. Pressed: `var(--aki-pressed)`.
- Close hover: `var(--aki-danger-fill)` (`#c8402b`) with `var(--aki-on-danger-fill)` (`#ffffff`), 4.97:1. Close pressed: same with `filter: brightness(.88)`.
- Focus: `outline: 2px solid var(--aki-focus); outline-offset: -2px`.
- Same Snap Layouts rule as above. `forced-colors`: hand back to the system look.

## Tokens used

All come from [`tokens-chrome.css`](tokens-chrome.css) (every name prefixed `--aki-`): `--aki-text`, `--aki-text-muted`, `--aki-hover`, `--aki-pressed`, `--aki-border-strong`, `--aki-focus`, `--aki-danger-fill`, `--aki-on-danger-fill`, `--aki-dur-fast`, `--aki-ease-out`. Dot colours are literals above (they are brand constants, not roles).

## Settings

Appearance, Window buttons: two options, "Dawn dots" (selected) and "Windows". No prompt, no nagging.
