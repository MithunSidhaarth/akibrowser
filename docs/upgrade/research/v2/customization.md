# Aki v2.0: how much customization, without breaking "clean and efficient"

Researcher 1, 2026-12-21. DRAFT for Manager review. Pref names below were read from `prefs/zen/*.yaml`; behaviour is UNVERIFIED until a build. No option is listed unless it has a real pref or a stated build path.

**Promise (CEO-approved wording): "The default needs no adjusting, but everything you'd want is one tap away."** Scope locked by the CEO: curated presets, about a dozen dials, each with a reset, all contrast-safe. No free sliders, no custom CSS/JS.

## Rule

Every option multiplies the QA matrix (light/dark, 100/125/150% text, rail/expanded, reduced motion). Aki is two developers and a 2nd-year maintenance crew. So: **presets over free sliders, one place to change things, every option has a reset, and a cap of about a dozen visible options in four groups.** "Max customization" is delivered by good defaults plus a few high-value dials, not by 200 toggles.

## Safe via prefs/tokens (no engine work)

| Dial | Backing | Value | Effort | Note |
|---|---|---|---|---|
| **Accent** (pick from 6 + custom) | `zen.theme.accent-color`; Aki's `aki.design.dawn` (keep static, per cut list) | High, most visible | S | Contrast clamp so any colour passes AA (the Designer already computes this in `design/contrast.md`). |
| **Light / dark / system** | `zen.view.window.scheme` | High | S | Already exists. |
| **Layout: Rail vs expanded** | v2 W5, plus `zen.view.sidebar-expanded`, `zen.view.sidebar-expanded.max-width` | High | M | The Rail is the headline layout. Remember the choice; toggle always visible. |
| **Toolbar: single vs two-line** | `zen.view.use-single-toolbar` | Medium | S | Exists. |
| **Compact (auto-hide)** | `zen.view.compact.*` in `prefs/zen/compact-mode.yaml` | Medium | S | Exists; test the 8 px edge zone. |
| **Density** (3 row heights: 32/40/48) | new `aki.density` driving the `--aki-row` token | High for power users | S–M | Three presets only (Designer's token rule). |
| **Corner radius** (3 steps) | `zen.theme.border-radius` | Low–medium | S | Limit to the token radii 6/10/14. |
| **Window controls** (right / left / hidden) | `zen.view.experimental-force-window-controls-left`, `zen.view.hide-window-controls` | Medium | S | Exists but flagged "experimental" by Zen: verify. |
| **Blur** (acrylic on/off) | `zen.theme.acrylic-sidebar`, `zen.theme.acrylic-urlbar` | Medium | S | Also a battery win. Default off per north-star. |
| **Start page**: theme (Launchpad + one calm theme after the cut), which widgets show | `aki.newtab.theme`, widget prefs | High (it is seen constantly) | S | See `start-theme-mcp.md` for the data-only schema. |
| **Spaces**: name, colour, icon, order | Zen workspaces | High | exists | Already core. |
| **Page text size / zoom default** | stock `browser.zoom`, `font.minimum-size.*` | Medium (accessibility) | S | Page content only. |

## Needs real work

| Dial | Why | Effort |
|---|---|---|
| **Keyboard shortcuts editor** | Zen has `zen.keyboard.*` prefs (`prefs/zen/static.yaml:11,18`). A full rebinding UI is in Zen's settings in some versions: UNVERIFIED in this tree, check `src/zen/settings/` before building anything. | M |
| **Per-space themes** | Zen has per-space colour; deeper per-space layout multiplies the matrix. Keep colour only. | exists |
| **Custom fonts for the browser UI** | North-star says system fonts only. Offer "UI text size" (100/110/125%), not a font picker. A font picker means font fallback and metric breakage across the rail. | M |
| **Import/export of all settings as one JSON** | Cheap and valuable (also the answer for juniors and for support). Same fixed-schema validator as the start-theme work. | M |

## Deliberately not offered

- **Arbitrary CSS/JS mods in the chrome** (Zen Mods, `userChrome`-style). It is the ceiling of customization and also arbitrary code in a privileged context; the Mods store uses Zen infrastructure (earlier finding). If ever shipped: local files only, off by default, with a warning. Not in v2.0.
- **Free-form sliders for spacing, radius or colour of every element.** It breaks the contrast audit and the Designer's token system.
- **Sounds, cursor, animation themes.** Cut already.

## Ranking (value ÷ effort)

1. Accent and light/dark (S, high). 2. Rail vs expanded plus compact (the layout headline). 3. Density presets. 4. Start page theme and widgets. 5. Settings export/import JSON. 6. Window-control side. 7. Shortcut editing (after checking Zen's). 8. UI text size.

## Needs a build to verify

Every pref above (names are real, behaviour on Aki's tree is not run), density tokens in the rail, and Windows rendering at 125/150%.

## Decided

CEO chose curated presets and the wording at the top (2026-12-21). The doc above is the scope.
