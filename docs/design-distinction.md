# Making Aki distinct from Zen (not just renamed)

Two parts: (A) what "zen" is still in the tree and why, (B) a menu of design/layout
changes to make Aki look and feel its own, split into cheap-now vs Planned.

## A. Remaining "zen" references — audit

User-visible strings are already Aki. What remains is **internal and
deliberate** (kept so upstream Zen fixes still merge):

| Category | Count | Decision |
| --- | --- | --- |
| Paths/dirs `src/zen/**`, `prefs/zen/**` | ~2,700 files | **Keep** (agreed). Renaming breaks every upstream merge. |
| Fluent message IDs `zen-*` | ~678 | **Keep** — IDs are never shown; only their text is, and that's Aki. |
| CSS classes/vars `.zen-*`, `--zen-*` | ~920 | **Keep** — internal selectors, invisible to users. |
| JS/C++ identifiers `Zen*`, events `Zen:*` | ~190 | **Keep** — internal code. |
| Env vars `ZEN_*`, bundled font `Zen-Junicode` | ~30 | **Keep** — build-internal / font family name. |
| "Based on Zen Browser" credit (README, About, desktop) | a few | **Keep on purpose** (attribution). |

Nothing user-visible still says Zen except the intentional credit. If you're
seeing "zen" a lot, it's in the **code/filenames** (expected), not in the
running browser. Full inventory: `docs/rebrand-inventory.md`.

## B. Design & layout distinction — menu

### Cheap now (CSS/prefs/small JS, no engine work)
1. **Dawn accent theme** — default the UI accent to the Dawn gradient
   (`#ff9e7a → #ff7eb0 → #8d7bff`): active workspace pill, pinned-tab ring,
   new-tab, URL-bar focus. Zen generates its accent from a user color; we ship
   Dawn as the default. CSS in `src/zen/common/styles/`.
2. **Loading animation** — *done 2026-12-07*: an Apple-style launch built
   from the user's motion kits (motionspec + Dawn Line). See
   `docs/aki-features.md` §11.
3. **Tinted space pills** — give each workspace a soft dawn-tinted pill shape
   instead of Zen's default, so the sidebar reads as Aki.
4. **Branded tab-unload micro-interaction** — when a tab auto-unloads (the RAM
   feature we enabled), fade it to a small dawn "z…"→"a" glyph with a tooltip
   "slept to save memory". Ties a real feature to the brand.
5. **New-tab / start page** — a clean Aki start page: workspace switcher, quick
   links, and the tracker-blocked count. Replaces the inherited page.
6. **Rounded "floating canvas"** — add a few px margin + larger corner radius
   around web content so the page floats on the dawn-tinted chrome (Arc-like).
   One CSS rule on the browser box.

### Planned (needs engine or bigger work)
7. **Spring motion language** — consistent spring easing on tab open/close,
   split, glance. Partly CSS, partly tuning engine animation prefs.
8. **Resource dashboard** — a dawn-styled panel showing per-tab RAM/CPU with a
   "sleep tab" button (surfaces `about:performance`).
9. **Privacy shield UI** — toolbar button with live "N blocked here" + per-site
   toggle (on top of the blocking already enabled).
10. **Custom window controls / tab shape** — a distinctly Aki tab silhouette.

### Recommended first three
1 (Dawn accent) + 2 (loading animation, your pick) + 5 (start page) give the
biggest "this is Aki, not Zen" effect for the least code. Say the word and I'll
build them.
