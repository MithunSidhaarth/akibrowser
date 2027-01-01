# Tara auto-fit layout test matrix

A screenshot-free, arithmetic gate for Dev 2's auto-fit work. Runner:
`docs/upgrade/design/_tools/tara-layout-matrix.mjs`. Node stdlib only; no build, no
capture (the built app is a D3D flip-swapchain — PrintWindow returns black and
`CopyFromScreen` is banned because it leaks other windows). Reviewer and Dev 3 gate
each Dev 2 sha with this.

## Run

```
node tara-layout-matrix.mjs                         # baseline, load M, full-screen H
node tara-layout-matrix.mjs --tree <tara-src-root>  # + drift-check the source constants
node tara-layout-matrix.mjs --load L --taskbar 48   # heavier load, subtract taskbar
node tara-layout-matrix.mjs --json matrix.json
```

Exit non-zero if the built-in self-check invariants break (guards formula edits).

## The matrix — 128 cells

4 resolutions × 4 display scales × 4 layouts × widgets {off,on}.

- Resolutions: 1366×768, 1920×1080, 2560×1440, 3840×2160 (physical).
- Scales: 100 / 125 / 150 / 175 %.
- Layouts: 0 Library, 1 Shelves, 2 Monolith, 3 Ribbon.
- Widgets: off (clean-install default) and on. Monolith + Ribbon host no widgets, so
  their two widget cells share one result (annotated "no-op here").

**Logical viewport = physical ÷ scale** (Slint; verified `src/main.rs`≈1130
`logical = window.size().width / scale_factor()`). This is the whole point: a
1366×768 laptop at 175 % is only ~781×439 logical, and the fixed-pixel layouts clip
there. With `--taskbar N`, logical H loses `ceil(N/scale)`.

## Verdicts

- **PASS** — the reference load fits with no clip/overlap and tiles stay usable.
- **TIGHT** — fits but within one tile/row of clipping; auto-fit should add headroom.
- **FAIL** — clips or overlaps at the reference load. **Auto-fit must make these pass.**

The run prints an AUTO-FIT TARGETS list (all FAIL cells) — that is Dev 2's to-do.

## Reference content load (`--load`)

Fit depends on how much the user has. Loads bracket it:

| load | groups | fullest group (apps) | ribbon "For you" |
|------|--------|----------------------|------------------|
| S | 6 | 6 | 10 |
| M (default) | 12 | 8 | 16 |
| L | 20 | 10 | 24 |

The run also prints each cell's **capacity** (rows/apps that fit), which is the
durable number — it doesn't depend on the chosen load.

## Fit formulas (derived from source; update when Dev 2 makes a dimension adaptive)

All constants live in the `K` block of the .mjs with the same line refs. The `--tree`
drift check greps the signature lines below and warns if one moved.

### Library (`ui/app.slint`≈889 — auto-fit columns, dev2/tara-v011-fit 8820fcc)
- `m = clamp(0.04·W, 24, 100)`; `avail = min(1080, W − 2·m − region_w)`.
- `cols = clamp(floor((avail + 24)/(160 + 24)), 2, 4)`; `tile_w = (avail − 24·(cols−1)) / cols`. 160 = lib-tile-min, 24 = lib-gap.
- `region_w` = 0 off; 180 narrow stack (132 + 48); **440** if any wide (M/L) widget (stack 392 + 48). `--wide` tests the 440 case.
- Rows = ceil(groups/**cols**) from y=150; `row_step = max(214, min(240, (H−386)/max(1,rows−1)))`.
- **Scroll (2b14028 §4.3):** the grid lives in a `clip:true` viewport (`lib-view = H−186`) with wheel + PageUp/PageDown on a TouchArea. `lib-span = (rows−1)·row_step + 212`; rows past the view **scroll, they no longer clip**, so there is **no vertical FAIL**. `span > view` just reports "scrolls" (PASS).
- FAIL only if `tile_w < 120` (unusable horizontally). TIGHT if `tile_w < 160` (below design min).
- NOTE: wheel/Page scroll is runtime behaviour the matrix cannot exercise — **needs a manual check on a real build**.

### Shelves (`ui/app.slint`≈938)
- Two fixed **400 px** columns: left x=36, right x=W−436. Overlap when `W < 872`.
- **Fallback (4b6b5c02 §4.4):** `eff-layout = (layout==1 && W<936) ? 0 : layout`. Below **936 px logical** a Shelves cell renders by the **Library rule** (adaptive cols + scroll); the saved layout is unchanged. The matrix routes these cells through `fitLibrary` and tags them `→Library (W<936)`. This clears the narrow-width overlap/clip FAILs. Deferred by Dev 2: the 936–1263 widgets-under-left-column case (widgets stay hidden there), and Monolith/Ribbon scroll.
- At **W≥936** the real Shelves rule applies: two fixed 400 px columns, rows at **122 px** stride from y=104 (height 110).
- **Scroll (f16a6059 §4.5):** the two columns live in a `clip:true` `shelf-clip` viewport (x:0 y:88 w:root.width h:H−124) with wheel + PageUp/PageDown (gated `eff-layout==1`). `sh-rows = max(left,right)`; `sh-span = (sh-rows−1)·122 + 110`; `sh-view = H−140`; `sh-scroll-max = max(0, sh-span − sh-view)`. Rows past the view **scroll, no longer clip** — so **no vertical FAIL**. Stride stays 122 (icons never shrunk). Scroll-max reaches the last row (bottom flush at the clip's H−124 edge). Matrix flag `K.shelvesScrolls`.
- Widgets still hidden when `widgets && W<1264` → that cell is **TIGHT** (rows scroll, but the widget rail stays hidden in the 936–1263 band). Wheel/Page scroll is runtime-only — **needs a manual check on a real build**.
- Centred widget stack is **hidden below W=1264** (`app.slint`:991, width only — there is no height gate). Widgets otherwise always show ≥1 tile: `region_h = max(132, H−190)` floors at 132, so H changes only how many tiles fit, never whether any do.

### Monolith (`ui/app.slint`≈1055)
- Fixed **600 px** panel at x=40 → needs `W ≥ 640` (does not scale with W).
- Panel height = `H − 80`; horizontal panel still FAILs when `W < 640`. Inside: category list from y=134 step 44, and a 3-col app grid from y=176 step 116.
- **Scroll (cca40b2a §4.3):** the category list and the app grid each scroll in their **own** `clip:true` viewport (both with wheel; PageUp/PageDown gated `eff-layout==2` → app grid). `mono-cat-span = (groups−1)·44 + 40` vs `mono-cat-view = H−238`; `mono-app-rows = ceil(apps/3)`, `mono-app-span = (rows−1)·116 + 104` vs `mono-app-view = H−280`. Either list past its view **scrolls, no longer clips** — so **no vertical FAIL**. Strides unchanged (44 / 116). App scroll resets to 0 on category switch. (726ba12e: app tiles inset +6px inside the clip and the shared Caption right-elides so labels never graze the clip edge — tile width stays 100px, grid fit unchanged.) Both scroll-max reach the last item (bottom flush: cat at H−238, app at H−280). Matrix flag `K.monolithScrolls`. Wheel/Page scroll is runtime-only — **needs a manual check on a real build**.
- Hosts no widgets.

### Ribbon (`ui/app.slint`≈1092)
- Single **214 px** bar at y=H−250 → its top reaches 0 at `H = 250`, so needs `H ≥ 250`.
- Chips start at x=380 inside a (W−160) bar → origin on-screen needs `W − 160 > 380`, i.e. `W > 540`.
- Apps in **one row** (no wrap, no scroll container → clip), 92 px wide, step 100 px from x=28. Count whose full width fits the (W−160) bar = `floor((W−160−28−92)/100)+1` = `floor((W−180)/100)`. The rest clip. This is intended Ribbon behaviour, so over-count is TIGHT, not FAIL, unless the bar/chips themselves don't fit.

## Re-running against a Dev 2 sha

1. Check out / archive the sha's `ui/app.slint` + `src/main.rs` into a tree.
2. `node tara-layout-matrix.mjs --tree <that-tree>`.
3. Read the **SOURCE DRIFT CHECK**: every line should say `ok`. A `DRIFT` line means
   that constant/expression changed — the matching formula in the `.mjs` must be
   re-derived to match the new source *before* its verdicts are trustworthy. (This is
   inherent to "arithmetic from source": when a fixed size becomes a function of W/H,
   the formula has to learn it.)
4. Compare FAIL counts to the baseline. Auto-fit is working when FAIL cells flip to
   PASS/TIGHT and no new FAIL appears.

## Known limits of this gate (honest)

- It reasons about **footprint fit**, not pixel-perfect rendering; it cannot catch a
  colour/contrast or overlap bug that isn't a size overflow.
- It assumes the documented logical-size model; if Dev 2 changes how the window is
  sized (e.g. not full work-area), update the viewport calc.
- The reference loads are assumptions — gate against the load the CEO expects, or run
  all three.
