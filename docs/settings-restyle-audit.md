# Settings restyle — audit & commit plan

Audit of `src/zen/settings/` for the Settings-window restyle. Branch:
`dev1/settings-restyle` (off `release/v2.0-next`). **Audit only** — implementation
starts when the Designer's spec lands. Unbuilt until then; nothing here has run
in a browser.

## 1. What drives the look today

The Settings window is a **bespoke Aki/Zen surface**, not Firefox's
`about:preferences`. One stylesheet owns nearly all of it:
`src/zen/settings/zen-settings-window.css` (1458 lines), linked from
`zen-settings-window.inc.xhtml:27`.

### Look tokens — all local, all in one `:root` block
`zen-settings-window.css:7–148` declares ~50 settings-scoped custom properties.
Restyle these and the whole window moves with them. Key groups:

- **Surfaces:** `--zen-settings-sidebar-background` (19), `--zen-settings-card-background` (49),
  `--zen-settings-sticky-background` (31), `--zen-settings-main-mica-background` (26),
  Windows-Fluent variants `--zen-settings-win-card-*` / `--zen-settings-win-tile-*` (90–109).
- **Text:** `--zen-settings-text-color` (78), `--zen-settings-muted-color` (79),
  `--zen-settings-subtitle-color` (83).
- **Interaction:** `--zen-settings-hover-background` (53), `--zen-settings-button-background[-hover]` (57/61),
  `--zen-settings-primary-background-hover` (65), `--zen-settings-separator-color` (70).
- **Type scale:** `--zen-settings-font-size-{title,heading,body,small,tiny}` (8–13),
  plus Linux and Windows-Fluent overrides (142, 107).
- **Metrics:** `--zen-settings-min-width/height` (15/16), `--zen-settings-sidebar-width` (17),
  `--zen-settings-icon-size` (12).

### Shared tokens it leans on (do NOT edit for a restyle)
The CSS also consumes global Zen tokens: `--zen-space-*`, `--zen-border-radius-*`,
`--font-weight-*` / `--zen-font-weight-medium`, `--focus-outline*`,
`--zen-dialog-*`. These live in `src/zen/common/styles/zen-tokens.css` and style
the **entire browser chrome**. Only one settings value lives there:
`--zen-settings-background` (`zen-tokens.css:344`). **Rule:** override it locally
in the settings `:root` instead of editing the global file — editing
`zen-tokens.css` risks the whole chrome. *Why: blast radius — a global token
change is untestable from the Settings window alone.*

### Selector surface (what the tokens paint)
Clean, consistent class hierarchy — the same few classes repeat across every pane:
- Shell: `#zen-settings-root` → `#zen-settings-sidebar` / `#zen-settings-main`
  (`#zen-settings-header`, `#zen-settings-panes`).
- Sidebar nav: `.zen-settings-category` (tab + link buttons), `#zen-settings-filter-box`.
- Content: `.zen-settings-pane` → `.zen-settings-group` (+ `h2`) →
  `.zen-settings-card` → `.zen-settings-row` (+ `.zen-settings-row-text`,
  `-description`, `-note`).
- Controls: `.zen-settings-button[-primary]`, `.zen-settings-toggle` (moz-toggle),
  `.zen-settings-input`, `menulist`, `.zen-settings-keycap`, `.zen-settings-icon-button`.
- Feature blocks: layout picker (`#zen-settings-layout`, `.zen-settings-layout-option`),
  shortcuts (`#zen-settings-pane-shortcuts` + art keys), Aki start-page picker
  (`#aki-settings-startpage`, 1155+), Aki v2 customize picker (`#aki-customize`, 1232+).

Row separators are drawn with an inset `::before` pseudo (444), not borders —
worth knowing before touching row rhythm.

## 2. Restyle-able by CSS alone

Almost everything. Because the look is token-driven on a stable class tree:
- Palette / surfaces / hover+accent treatment → retoken `:root`.
- Card shape, elevation, separators, row height & padding, type scale → tokens + class rules.
- Sidebar width/background/selected-tab treatment → `#zen-settings-sidebar`,
  `.zen-settings-category[aria-selected]` (327, 338).
- Header, title size, filter box → existing selectors.
- Platform skins (macOS `-moz-platform: macos`, Windows Mica/Fluent at 1103,
  GTK at 123) are already branched in CSS — restyle each branch in place.

No markup change is needed for a visual refresh of colors, spacing, radius,
typography, card/sidebar/header treatment.

## 3. Needs more than CSS

- **DOM structure changes** (regroup rows, new section dividers as elements,
  reordered panes): edit the `.inc.xhtml` fragments under `panes/` +
  `sidebar.inc.xhtml`. These are C-preprocessor includes assembled by
  `zen-settings-window.inc.xhtml:47–56`.
- **Dynamically-built sections**: some blocks are generated in JS, not markup —
  `#aki-customize` is built by `sections/ZenSettingsCustomize.mjs`, Appearance
  rows partly by `ZenSettingsAppearance.mjs`, shortcuts by `ZenSettingsShortcuts.mjs`.
  Structural/class changes there live in the `.mjs`, not the `.inc.xhtml`.
- **Icon swaps**: category icons are `chrome://browser/skin/zen-icons/*.svg`
  referenced in `sidebar.inc.xhtml` — changing the icon set is a markup (src) edit.
- **New strings**: any new visible label needs a `data-l10n-id` +
  `browser/zen-settings.ftl` entry (en-US; other locales fall back).

## 4. Smallest safe commit plan

Small commits, one step each, on `dev1/settings-restyle` (never `main`). Land the
CSS-only refactor first so each step is independently revertible and visually
diffable:

1. **Tokens only.** Rewrite the `:root` token values in `zen-settings-window.css`
   to the new palette/scale. No selector changes. (Biggest visual move, smallest diff.)
2. **Shell.** Sidebar + header + main-pane treatment (background, border, selected tab).
3. **Cards & rows.** Card shape/elevation, row rhythm, separator, group headings.
4. **Controls.** Buttons, toggles, inputs, menulists, keycaps to match.
5. **Platform branches.** Reconcile macOS / Windows-Fluent / GTK blocks with the new look.
6. **Feature blocks.** Layout picker, start-page picker, customize picker, shortcuts art.
7. **Markup/JS (only if the spec requires it).** DOM regroup in `panes/*.inc.xhtml`
   / the `.mjs` builders; icon-set swap; new `.ftl` strings — one commit per area.

Each commit: `cargo`-free (chrome CSS/markup only) — **cannot be verified here**,
needs a build. Flag every step "needs a build to verify" in its message. No Claude
attribution lines (project rule §2.6).

### Watch out (for juniors picking up a step)
- Don't edit `zen-tokens.css` — it's global chrome, not Settings. Override locally.
- Row separators are a `::before` pseudo, not a border — restyle the pseudo, don't add borders.
- Three platform skins exist; a token change shows in all, a selector change may not.
- The `-moz-windows-mica` / `-moz-platform` media queries make the window
  transparent — background changes interact with the OS backdrop.
