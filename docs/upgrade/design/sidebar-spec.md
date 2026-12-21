# Aki sidebar — full build spec (v2.0)

Written for: Dev 3 (builds `src/aki/sidebar/aki-sidebar.css` + the Aki panel).
Mockup (truth for look): `docs/upgrade/design/features/sidebar.html` — render with
`node _tools/shoot.mjs features/sidebar.html shots/x.png 1120 <light|dark>`.
Shots: `shots/sidebar-light.png`, `shots/sidebar-dark.png`.

**Rules (non-negotiable):** dawn is an accent, never a fill. Text ≥4.5:1, icons/UI
state ≥3:1. Motion 80/140/220/360ms, transform/opacity only. Spacing 2/4/8/12/16/24/32/48/64
(`--aki-s-1..9`). Every icon-only control has a tooltip. Min hit target 32px.
Check 56 / 176 / 236, light + dark, default + long names. All tokens in `tokens-chrome.css`.

---

## Top to bottom

**1 · Title strip + nav row.** Two slim rows, so the address field never competes with nav
(an earlier single-row attempt crushed the field to one letter — don't repeat it):
- **Title strip:** dots (left) + **Aki mark** (right, `margin-inline-start:auto`). Dots are
  three 12px with `box-shadow:inset 0 0 0 1px` (rgba ink .22 / white .28) so they read on
  paper *and* graphite — colour alone isn't enough.
- **Nav row:** toggle · back · fwd · reload — four 32px buttons, `--aki-s-3` (8px) gaps,
  `--aki-r-md`, hover `--aki-hover`, disabled `--aki-text-disabled`. **Measured: fits 176**
  (4×32 + 3×8 = 152 ≤ 160 inner).

**2 · Address field — its OWN full-width row.** `width:100%`, height 32, `--aki-bg` inset,
`--aki-border`, radius `--aki-r-md`; focus → `--aki-focus`. Shield in `--aki-ok` when
protection is on; placeholder `--aki-text-muted` (AA), ellipsised. **Sparkle (Ask Aki,
`--aki-accent-text-coral`) and tune hide below 236** so the placeholder keeps room —
measured: 176 shows "Search or enter a…", 236 shows "Search or enter ad…" + sparkle + tune.
At 56 the field collapses to the shield glyph; nav back/fwd/reload hide (gesture/menu).

**3 · Space header + pins + one folder.** Header row (32px): 10px space-colour dot +
**active space name** (semibold, ellipsised) + count (faint, right). **The active space is
named HERE, not in the footer** — this row has the width for long names. Pins: 32px square
buttons, `--aki-bg` + border, `--aki-s-2` gaps. **Exactly one folder, "aki basics"**:
chevron + folder icon + label (medium) + count; hover `--aki-hover`.

**4 · Tab rows.** 32px, radius `--aki-r-sm`, hover `--aki-hover`.
- Favicon 16px. **Fallback = a real line icon (globe for a new/blank tab, doc for untitled),
  never an empty grey square.**
- Selected: `background:--aki-surface-2` + a 3px inset edge in `--aki-active-space-color`
  (your existing rule, lines 20–26) + medium weight. ≥3:1.
- Sleeping (`[pending]`,`[aki-resting]`): opacity .5, icon `saturate(.3)` (your lines 29–36).
- Close (×) appears on hover only, 20px, `--aki-pressed` on its own hover.

**5 · "Clear" divider.** Hairline `--aki-border` + a right-aligned "Clear" text button
(faint → `--aki-accent-text-coral` on hover). Hidden at 56.

**6 · Footer switcher (Dev 1's file, dev1/space-switcher — do not duplicate).** Only two
things: the **space switcher** (equal 1fr cells, icon-only at every width; **inactive icon =
`--aki-text-muted`, active icon = `--aki-text`** — never the pale space colour, which fails
3:1 on paper and reads as disabled; the space colour lives only on the active 16% tint pill +
its 2px bottom edge; slides on `--aki-space-index`, spring token) and **"+" new space**. **No name here** (it lives in the
header, §3) — removes the width conflict entirely. The old footer toggle is dropped (it
duplicated the top toggle) and **the gear is removed** (Settings opens from the Aki panel and
the app menu — one fewer control is what makes 176 fit). Measured at 176 and 236: every cell
≥32px, every gap 8px.

**Footer-icon contrast (measured):** inactive **7.59:1** light / **7.49:1** dark; active
**18.3:1** / **15.9:1** — both well past the 3:1 icon floor. The space-colour 2px edge is a
*reinforced cue* (2.0:1 light / 9.0:1 dark): the active state is also carried by the darker
icon and the pill tint, so it never depends on the edge colour alone.

**Settings in two clicks (gear is gone):** click the **Aki mark** → click **"Settings › Aki"**
in the panel footer. Two clicks, and the mark is visible at every width. (Also via the app
menu → Settings.) The panel-footer link must open the Settings window at the Aki pane. Space gap = `--aki-s-3` (8), not 4, so 1fr rounding never drops a gap
below the 4px floor.

---

## The Aki panel (discoverability)

One calm place to find and toggle every feature; **no clutter on the main chrome**.
- **Entry:** a single dawn-gradient mark button (tooltip "Aki — features & controls").
  It lives **top-right at 176/236 and in the footer stack at 56** — present at every width,
  32px target, never clipped. The **same panel is the Settings › Aki pane** — build the list
  once, mount it both places.
- **Shape:** 320px, `--aki-r-xl`, `--aki-shadow-2`. Header = mark + "Aki" + one-line
  subtitle + close. Then grouped sections (uppercase faint label) of rows: icon + name +
  one-line description (ellipsised) + a control.
- **Control = a switch** (on by default for most) OR an **"Open"** link for actions. The
  switch shows state by **knob position + track fill + a border** — never colour alone
  (survives forced-colors). Row ≥48px.
- **Scroll, never grow past the viewport:** `.panel` is a flex column with
  `max-height:calc(100vh - 64px)`; the header and footer stay put and **the group list
  (`.pn-body`) scrolls** (`overflow-y:auto`). Verified: all groups visible, no page overflow.
- **Groups now wired from Dev 2's audit** (`feature-visibility.md`). Four features that had no
  entry point are added as **"Open" rows with their shortcut shown as `<kbd>` hints**:
  Media hub (`Alt ⇧ M`), Shelf (`Alt ⇧ B`), Video tools (`S` `D` `R` page keys) — in a
  **Media & capture** group — and Space snapshots (no shortcut) under Tabs & spaces.
- **Automatic safety items stay invisible** (expiring permissions, clean links, cookie
  banners, safe downloads, password health, dead-link & typed-text rescue). The Privacy group
  carries **one line** saying they run automatically — no per-item control.
- Each item's on/off state still comes from Dev 2's table; footer: "The same list lives in
  Settings › Aki."

---

## Folded (56px) collapse map — where every control goes

| Control (176/236)        | At 56px |
|--------------------------|---------|
| Title strip (dots + mark)| Hidden; dots gone (window keeps its titlebar controls), mark → footer |
| Sidebar toggle           | Nav row, centred (the only nav control) |
| Aki mark                 | Moves to the **footer stack** |
| Back / fwd / reload      | Hidden (gesture/menu) |
| Address field            | Collapses to the shield glyph; click expands to type |
| Pins                     | Wrap, centred |
| "aki basics" folder      | Chevron+folder icon only, centred |
| Tab rows                 | Favicon only (title on hover) |
| "Clear" divider          | Hidden |
| Space switcher           | **Footer stack**, vertical, 3 × 32px cells |
| "+" new space            | **Footer stack**, below the spaces |

At 56 the footer is a vertical column: spaces → "+" → Aki mark. Measured: every cell 32×32,
gaps ≥4px.

## Self-review (the classic mistakes, checked on the render)

- Clipped text: header + panel descriptions **ellipsise**, never hard-clip. Long space name
  tested ("Home / personal reading") — clean at 176. ✓
- Icon-only without label: every control has a `title`. ✓
- Targets <32: cells and nav 32; panel rows 48. ✓
- Low contrast in dark: text `--aki-text` on surface, muted AA, dots ringed; footer icons
  measured 7.5:1 inactive / 15.9:1 active (no pale pastel-on-white). ✓
- Controls at 176: measured — footer cells ≥32px/gaps 8px; nav row 4×32 with 8px gaps; the
  address field is full-width and shows "Search or enter a…" (not one letter); no overflow. ✓
- Discoverability (Aki mark) present and 32px at 56 / 176 / 236. ✓
- State without feedback: switch (position+fill), selected tab (edge+fill), protection
  (shield colour). ✓

---

## v2.0 ships / v2.1 defers

**v2.0:** all six areas above + the Aki panel from the mark and from Settings, wired to
Dev 2's visibility table; favicon fallback icons; the header-as-active-name.
**v2.1 (cut, mark as planned):**
- Per-space custom folder sets (v2.0 = the one "aki basics" folder only).
- Drag-reorder of pins/tabs polish and folder nesting.
- Live counts/badges on panel items (e.g. "12 trackers blocked today").
- Window-dots glyph-on-hover + the mac/Windows control-style switch (own track,
  `handoff-window-controls.md`).
- A folded (56) flyout for the Aki panel — at 56 it opens from Settings only.
