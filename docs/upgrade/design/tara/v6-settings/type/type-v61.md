# Tara settings panel v6.1, piece 1: type values

For Dev 2 (`app.slint`) and Dev 1 (`Look`). Values only; token names and structure stay as in v6. **Not run in Slint**: the comparison below is Chromium on Windows 11, which does not reproduce Slint's glyph rasteriser. Treat every size as a proposal to check in the real build at 100, 125 and 150%.

## 1. Why the footer text looked uneven

`type/compare-{1,1.25,1.5,2}x.png` (same strings, Ember glass, Geist vs Segoe UI Variable Text vs Geist Mono):
- At **1x, 13 px / weight 500 is thin and uneven in both fonts** ("Quit Tara", "keeps it"). At **14 px / 500 it is visibly cleaner, and 14 px / 600 is the strongest**. At 1.5x and 2x every variant is smooth.
- So the main fix is **size and weight**, not the typeface: move body text up one step and stop using 400 below 13 px.
- Segoe UI Variable Text at the same size reads smaller and lighter than Geist (smaller x-height, narrower). Geist has more presence on dark glass.

## 2. Font recommendation: Geist (bundled), Segoe UI Variable as a one-line A/B

| | Geist (bundled static 400/500/600) | Segoe UI Variable Text |
|---|---|---|
| Windows 11 | as designed | installed, nothing to bundle |
| Windows 10 | identical to Windows 11 | **not present**. Falls back to **Segoe UI** (static: 400, 600, 700; **no 500**), so every 500 label becomes Regular and gets thinner, which is the problem we are fixing |
| Slint | matched by the imported file and weight, deterministic | a system *variable* font: whether Slint honours 500/600 instances is **unverified**; it may draw only the default weight |
| Look | stronger at 13 to 14 px | lighter at 13 to 14 px |

**Recommend Geist.** It looks the same on both Windows versions and its weights are real files. Dev 2: if you want to test Segoe, change one `font-family` on the panel root to `"Segoe UI Variable Text"` and look at 100/125/150% in a real build before deciding; keep Geist unless the weights come through and the text is clearly cleaner. Titles: keep Geist 600 (Segoe UI Variable *Display* is only for large sizes and the same risk applies).

## 3. The scale (logical px; every value is one step up from v6)

| Role | v6 | **v6.1** |
|---|---|---|
| Panel title ("Settings") | 18 / 600 | **20 / 600** |
| Tab | 13 / 500 (sel. 600) | **14 / 500 (sel. 600)** |
| Group heading ("Look", "Layout") | 14 / 600 | **15 / 600** |
| Row label, segment label | 14 / 500, 13 / 500 | **14 / 500** both (sel. segment 600) |
| Helper line | 12 / 400 | **13 / 400**, text-2 |
| Switch state word (On / Off) | 12 / 600 | **13 / 600** |
| Look / layout name under a tile | 11 / 500 | **12 / 500**; **11 / 500 in mono looks** (so "Midnight" and "Terminal" fit a 58 px tile) |
| "Now using: ..." line | 12 / 400 | **13 / 400** (name 600) |
| Action row label / helper | 14 / 500, 12 / 400 | **15 / 500**, **13 / 400** |
| Disclosure ("More appearance") | 13 / 600 | **14 / 600** |
| Footer buttons | 13 / 500, 40 tall | **14 / 600, 44 tall** |

- New floor: **12 px** (11 only for mono tile names). No 400 below 13 px.
- Only **400 / 500 / 600** are used. No 300, 700 or 800 in this panel.
- `dim` is never text: inactive tabs use **text-2** (dim fails 4.5:1 on Dawn frost, 3.54).
- Slint has no line-height control: the mock uses 1.3, which is close to Slint's default. Do not add spacing to fake it.

## 4. Spacing with the bigger type

| Item | v6 | **v6.1** |
|---|---|---|
| Panel padding (sides / top) | 22 / 18 | **24 / 20** |
| Gap between groups | 20 | **24** |
| Label to helper | 2 | **3** |
| Row min height | 52 | **56** |
| Segment min height | 36 | **40** |
| Tab min height | 40 | **44** |
| Look / layout tile min height | 64 | **76** (bigger swatch, see piece 5) |
| Inner width | 316 | **312** |

The panel stays **360 wide**. Inner width 312 gives five tiles of (312 − 4 × 6) / 5 = **57.6** px.

## 5. Ember as a mono-label look

Piece 2 (Ember) sets `ui-font = Geist Mono` for Ember's labels. The scale above applies with mono metrics: keep sizes, but mono is wider, so **Layout and Look tiles** (five columns) use 11 px names, tab labels stay 14 but the four tabs must not exceed 312 (Appearance 10 chars x 8.4 = 84, Behaviour 9, Widgets 7, About 5 = 31 chars = 260 + padding 4 x 20 = 340, **too wide**). Fix for mono looks: tabs 13/500 with 12 px padding = 31 x 7.8 + 48 = 290. Dev 1: add `tab-size` to `Look` (14 default, 13 for mono looks). Geist Mono is not bundled yet (`look.rs` comment): bundle static `GeistMono-400/500/600` (OFL).

## 6. Compare shots

`type/compare-1x.png`, `1.25x`, `1.5x`, `2x`: rows Geist 13/500, 14/500, 14/600; Segoe 13/500, 14/500, 14/600, 13/400; Geist Mono 13/500. Regenerate: `node ../../_tools/tara-v6-typeshots.mjs` (from design/).
