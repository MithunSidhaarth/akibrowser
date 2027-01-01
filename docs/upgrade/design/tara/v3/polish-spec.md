# Tara polish spec for v0.1.1 / v0.2: type, spacing, placement, scale, looks

Audience: Dev 2 (layout, auto-fit, type) and Dev 1 (looks). One document, ordered by visible impact.
Status: a proposal. Nothing here is built or run. No screenshot of anyone's desktop was used.

Sources (all read-only):
- v0.1.0 source: `ui/app.slint`, `ui/widgets.slint`, `src/main.rs`, `src/config.rs`, `src/platform/windows.rs`, `src/backdrop.rs`, `src/sky.rs` (clone `work/tara-final`, cc31512).
- Dev 1's looks tree (`work/tara-dev1`, 0bf6773): `src/look.rs`, the `Look` global.
- My mocks: `slint-tokens.md`, `real-vs-mock.md`, `looks-data.js`, `settings-about-v011.html`, `settings-looks.html`.
- Dev 2's answers on widgets and scale (below), and the Researcher's steer.
- RC2/RC3 real shots already in the repo (`shots/real-rc2/`). Colours sampled from them are marked "estimate".

Rules carried from the Researcher and Dev 2 (adopted here):
- Wording is "fits the main screen", not "any resolution". Main screen only.
- Measure work area and scale at start and on reveal. No polling, no window watcher.
- Clamp to a minimum size. Scroll when content cannot fit.

All sizes are logical px (Slint `px`; physical = logical x scale).

---

## 0. What breaks today (facts from the source, not opinions)

| # | Fact | Where |
|---|---|---|
| F1 | Library is a fixed 4 columns. `lib-w = min(1080, width - 200 - widget-region-w)`, `tile-w = (lib-w - 72) / 4`. With the M/L widget rail (region 440) a 1366x768 screen at 125% (logical 1093 wide) gives tile-w 95; at 150% (911) gives 49; at 175% (781) gives 17. A folder card needs 160 (two 56 icons + 16 gap + 2 x 16 pad). | app.slint L873-881 |
| F2 | Shelves widgets are drawn only if `width >= 1264`. At 1366 physical and 125% or more they disappear. The fallback the code comment promises is not built. | app.slint L964 (Dev 2) |
| F3 | Stack tiles are fixed 132/168/360 high, 132 or 392 wide, no scroll. Region height = window height - 190; a tile that does not fit is dropped (Dev 2: "no scrollback"). The code is correct: `win_h` is already logical. | main.rs 721-742 |
| F4 | The window is sized once to the primary work area. The work area is re-read only in `configure_window` 80 ms after start. Per-monitor DPI v2 aware. | windows.rs 46-79, main.rs 185 |
| F5 | The baked wallpaper frost is built once at start (worker thread) and never rebuilt. A wallpaper change after start leaves stale frost. | backdrop.rs, main.rs 204-216 |
| F6 | Fonts: weight 300 is used (Monolith search, welcome wordmark) but no Geist-300 is imported. Weight 800 is used for Mono digits but only GeistMono-600 is imported. | app.slint L1104, L1708; widgets.slint L20-23 |
| F7 | 19 different font sizes, 9.5 to 92. Sizes 9.5, 10 and 10.5 are used for widget labels. | app.slint, widgets.slint |
| F8 | About: the privacy wall, the card overflow and the half-cut rows are fixed or scoped elsewhere (v0.1.1 items). Not repeated here. | about-v011-strings.md |
| F9 | Dawn (dynamic) ignores the Rust Dawn tokens. The app uses Slint defaults: text #ffffff, muted #ffffffcc, accent #ff3d12, focus #59d0ff. My mock Dawn used coral #ff9e7a. The product wins. | main.rs 587-590 (Dev 1) |
| F10 | Dev 1's `Look` Slint global has no bloom, dim, inactive, accent-small, on-accent, track, chip, glow or font tokens. Terminal's all-mono fonts are not applied. | widgets.slint 57-72 (Dev 1) |

---

## 1. Fixes by visible impact (do in this order)

1. **Library auto-fit columns (F1).** Rule in section 4. Exact numbers there. This alone removes the worst break at 125-175%.
2. **Shelves fallback below 1264 (F2).** Below 1264 logical, Shelves shows one 400-wide column on the side the rail is on, or drops to the Library rule (pick one, section 4.4).
3. **Scroll the app area when rows do not fit.** Section 4.3.
4. **Type: minimum 11, one scale, three roles.** Section 2.
5. **Import the real font weights (F6).** GeistMono-700 (digits) and Geist-300 only if kept; otherwise drop weight 300 to 400. Section 2.1.
6. **Centre folder icon blocks, left-align S widgets** (real-vs-mock items 4 and 5, still true of the layout rules). Section 3.4.
7. **One radius scale and one icon scale.** Section 3.
8. **Look tokens complete in the Slint global (F10), accents readable on the real card colour.** Section 6.
9. **Re-measure work area and scale on reveal (F4)** and rebuild widget budget and the Library rule. No watcher. Section 5.
10. **Rebuild wallpaper frost when the wallpaper path or its modified time changes, checked on reveal only (F5).** Section 5.3.

---

## 2. Type

### 2.1 Roles and files
| Role | Family | Use | Files to import |
|---|---|---|---|
| UI | Geist 400 / 500 / 600 | labels, rows, buttons, paragraphs, search | Geist-400, -500, -600 (already) |
| Display | Bricolage Grotesque Condensed ExtraBold (family string as in code: "Bricolage Grotesque 96pt ExtraBold") | widget titles and names, big date and system numerals, the welcome wordmark | already |
| Mono | Geist Mono | every time or countdown digit (HH:MM, m:ss, Day arc time), Terminal look's UI | add **GeistMono-700** for digits; add GeistMono-400 only for Terminal |

Rules:
- Digits that change every second or minute are Mono in fixed cells (Designer ruling, built in 0bf6773). Date numerals (Month 40/52, System 34) stay Display: they do not tick.
- Weight 300 is not imported. Use 400 for the Monolith search box and welcome wordmark, or import Geist-300 if a real light wordmark is wanted. Default: 400.
- Mono digits: request weight 700 with a real 700 file. Weight 800 on a 600 file is a guess by the renderer. Unverified how Slint matches weights here (section 8).
- Welcome wordmark: the comment in code says Geist is a stand-in for the display face. Proposal: Display family at 92. Cannot confirm glyph quality without a capture (section 8).

### 2.2 Scale (one list, replaces 19 sizes)
Slint has no line-height: vertical rhythm comes from row heights. The "lh" column is the intended row height for a single line.

| Token | Size / lh | Weight | Use | Replaces |
|---|---|---|---|---|
| micro | 11 / 14 | 600, +0.04em caps allowed | widget captions, unit labels, "Next ...", anchor labels, month weekday header | 9, 9.5, 10, 10.5 |
| caption | 12 / 16 | 500 | app labels, muted hints, counts, "All N" | 12, 11.5 |
| body | 13 / 18 | 400 or 500 | paragraphs, chips, pills, About body | 13 |
| ui | 14 / 20 | 500 | list rows, names, menus, Customize rows | 14 |
| ui-lg | 16 / 22 | 400 | search box (not Monolith) | 15, 16 |
| heading | 15 / 20 | 600 | About section titles, panel group titles | 15 |
| title-s | 20 / 24 | Display | widget names M | 20, 22 |
| title | 24 / 29 | 600 (UI) | panel titles, folder title, About title | 24, 26 |
| title-l | 26 / 30 | Display | widget names L | 26 |
| num-s | 30 | Display or Mono | Focus hub, clock S | 30 |
| num-m | 40 | Display or Mono | Month day S, Day arc time S/M, clock M 36 | 34, 36, 40 |
| num-l | 52 | Display or Mono | Month day L, flap digits 44-56 | 44, 52, 56 |
| search-xl | 30 | 400 | Monolith search only | 30 |
| wordmark | 92 | Display | welcome only | 92 |

Clock digit heights stay as coded (36 M, 40 S... 44 L) until a screenshot check; they are ch values of the Mono cell, not text sizes.

### 2.3 Where small text must move up (exact edits)
| Now | To | Where |
|---|---|---|
| 9.5 Month weekday letters | 11 (row 14 high, was 12) | widgets.slint month grid |
| 10 Focus label, "Next", anchor labels (05/08/12/17/21) | 11 | Day arc M, Focus M/L |
| 10.5 Clock label, Countdown unit, Month ticket text, Sys titles | 11 | widgets.slint |
| 9 (Look/panel) | none found | - |
| PillBtn 10 (24 high) | 11, height 26, width text + 22 | widgets.slint PillBtn |
| 11 hint "No room..." | 12 | app.slint L1320 |

Why: 9 to 10.5 px labels are unreadable for many people on a 1080p screen at 100%. Eleven is the floor everywhere.
Watch out: the Day arc M anchor band is 12 high; 11/14 needs 14. The Clock L planning ruler labels are 9 and need the ruler at 60 to 64.

### 2.4 Contrast (computed, WCAG 2.x, white at the stated alpha composited on the named colour)
| Pair | Ratio |
|---|---|
| muted #ffffffcc on Dawn g2 #2b2434 | 10.05 |
| muted on Dawn g1 #3b3040 | 8.64 |
| muted on real card top, estimate #30435a | 7.15 |
| accent #ff3d12 on Dawn g2 | 4.22 |
| accent #ff3d12 on real card top, estimate #30435a | **2.86** (fails 3:1 for graphics) |
| accent #ff3d12 on real card bottom, estimate #213449 | 3.59 |
| #ff4a2e on Ember g2 #2a0c09 | 5.43 |
| #7dff9a on Terminal g2 #08130c | 15.01 |
| #ff8a6a on #30435a | 4.38 (fails 4.5 AA for small text); on #213449 5.51 |
| **#ff9e7a on #30435a (chosen accent-small)** | **5.01**, passes 4.5 at the lightest stop; on #213449 6.3 |
| #ff4a2e on #30435a (graphic accent) | 3.02, clears 3:1 by 0.02 only: verify on real pixels |
| #ff9e7a on #30435a | 5.02 |
| placeholder #ffffff9e on #1b2a40 (estimate) | 6.47 |

Decision: on Dawn, **accent stays vermilion for graphics but moves to #ff4a2e** (lighter than #ff3d12, clears 3:1 on the estimated top colour: verify with real pixels), and **accent-small (small text, links) is #ff9e7a** (5.01 on the estimated lightest card stop #30435a; #ff8a6a was 4.38 and fails 4.5). The graphic accent #ff4a2e is only 3.02 on that stop, a 0.02 margin on an estimated colour: it must be re-checked on real pixels, and if it fails, lighten to #ff5236 (computed 3.13) before shipping. Focus ring stays #59d0ff (5.73 or better).

---

## 3. Spacing, radius, icon and grid tokens

### 3.1 Spacing scale (4 px base, one exception)
`s1 4, s2 8, s3 12, s4 16, s5 24, s6 32`. Widget inner padding stays **14** (every widget uses it; changing it resizes all content). Row gaps inside widgets 8 or 12. Tile-to-tile gap in the stack 16 (as coded). Folder card gap 24 (as coded).
Anything not on the scale must have a reason in a comment. Off-scale values found: 6 (Clock vertical, Countdown S), 10 (panel spacing), 18 (panel padding), 26 (About inner). Keep where they are unless a real screenshot shows a misalignment; they are not visible defects.

### 3.2 Radius scale (replaces 17 values)
| Token | px | Use |
|---|---|---|
| r-xs | 8 | bars, matte cells, flaps (7), tiny controls, Seg (9 to 8) |
| r-sm | 12 | cells, rows, buttons, PillBtn (12 as coded), Chip row items, context-menu items |
| r-md | 26 | widget panes, panels, About card, menus (18 to keep: menu), look panel (24 to 26), Theme default |
| r-lg | 32 | Library folder cards, Results, Monolith panel 34 to 32, Ribbon strip 34 to 32, Customize 30 to 32 |
| r-xl | 38 | open folder overlay |
| pill | height / 2 | search bar, chips, Done, look button |
Icon tile radius stays `size x 0.27`.
Fixed looks override r-md and r-sm via `Look.panel-radius` and `Look.cell-radius` (Terminal 10 and 3, section 6).

### 3.3 Icon sizes
`32` (MostUsed L rows), `36` (MostUsed S), `52` (MostUsed M), **`56`** (Library, Shelves grid), **`64`** (Results, Monolith, Ribbon, Folder overlay).
Now: 56, 56, 66, 62, 64, 70. Proposed changes: Monolith 66 to 64, Ribbon 62 to 64 (cell 92 x 110 still fits), Folder 70 to 64.
Icon labels stay caption 12/500, 8 below the tile, width icon + 44.

### 3.4 Alignment rules (exact)
- **Folder card icon block** (real-vs-mock 5): `n = min(count, 2)` per row, `rows = ceil(min(count,4)/2)`. `block_w = n*56 + (n-1)*16`, `block_h = rows*56 + (rows-1)*16`. `x = (card_w - block_w) / 2`, `y = (168 - block_h) / 2` (2 rows give 20, as coded; 1 row gives 56). The caption stays below the card (y 178).
- **S widgets** (real-vs-mock 4): left-aligned to the stack's left edge, not centred in the 392 column. v0.1.1: keep one per row. v0.2: two S per row: `132 + 16 + 132 = 280` fits the 392 stack.
- **Day arc "05" and "21" labels** (real-vs-mock 3): left label at pane left + 14, right label right-aligned at pane right - 14. Add "21" to M.
- **Every text block inside a pane** sits 14 from the pane edge and nothing crosses the 4 px inner edge (as in slint-tokens.md).
- **Search bar** centred on the Library column, not on the window (it is, at `(width - 580)/2`; with a rail the column centre is `lib-x + lib-w/2`: align it to that).

---

## 4. Placement and auto-fit

### 4.1 Measurements
- `W`, `H` = logical window width and height. Work-area height already excludes the taskbar.
- `stack_w` = 0 if no widgets, 132 if all kept widgets are S, else 392. `rail = stack_w + 48` (as coded) or 0.
- `m` (side margin) = clamp(round(W x 0.04), 24, 100). Now a fixed 100 (`width - 200`).
- `gap` 24, `tile_min` 160, `tile_max` 252 (today's effective max at W >= 1400 with no rail).

### 4.2 Library columns (replaces the fixed 4)
```
avail = min(1080, W - 2*m - rail)
if rail > 0 and avail < 344:          # two columns do not fit beside the rail
    rail = 180 (S only)  ; recompute avail
    if avail < 344: rail = 0 (widgets hidden, show the 'No room' hint) ; recompute avail
cols  = clamp(floor((avail + gap) / (tile_min + gap)), 2, 4)
tile_w = (avail - gap*(cols-1)) / cols
rows  = ceil(folders / cols)
lib_x = m + (W - 2*m - rail - avail) / 2
```
Card height 168, caption at 178, row pitch `max(214, min(240, ...))` as coded.
Folder overlay (780 wide, 5 columns at 146 pitch): `overlay_w = min(780, W - 2*m)`; columns `clamp(floor((overlay_w - 52)/146), 2, 5)`; height grows with rows, max `H - 120`, inner scroll.
Results panel (660 wide, 4 columns at 156): `results_w = min(660, W - 2*m)`; columns `clamp(floor((results_w - 36)/156), 2, 4)`.

### 4.3 Scroll
If `150 + rows x 214 - 2 > H - 36` the app area scrolls vertically: wheel and keyboard (PageUp/PageDown, arrows), a 32 px bottom fade like About (section 6.2 of about-v011), no visible scrollbar unless hovering. The search bar and the TARA button stay fixed. Minimum window clamp: W >= 640 and H >= 420 logical; below that show the message "This screen is too small for Tara's layout" centred, no crash.

### 4.4 Shelves and the other layouts
- Shelves (two 400 columns at x 36 and W - 436): needs `W >= 936`. Below 1264 widgets hide today. Proposal: 1264 and up as coded; 936 to 1263: widgets move under the left shelf column if `H` allows, else hidden with the hint; below 936 switch to the Library rule for that session without changing the saved layout.
- Monolith (600 wide panel at x 40): needs `W >= 700`; below that, panel width `W - 80`, app grid 2 columns.
- Ribbon: strip `W - 160` wide; apps per row `floor((W - 160 - 56)/100)`; extra apps scroll horizontally (wheel and shift-wheel), edges fade 24. Today there is no overflow handling.

### 4.5 Widget stack
- Region top = 150 (aligned to the folder grid top); bottom margin 40 (`region_h = H - 190`, as coded).
- Order stays as saved; add two rules: (a) a widget that does not fit is hidden, not shrunk; (b) the hint "No room for more widgets" (12, muted) shows below the TARA panel toggles, not over the desktop.
- Expanded tiles (392) never overhang: `stack_w` is 392 whenever any tile is M or L (as coded); the Library column shrinks by the rule above.
- No drag-to-move, no saved x/y (Dev 2: fixed slots; widget-host-plan.md says drag is later). YAGNI stays.
- Right rail x = `W - stack_w - 24` (as coded).

### 4.6 What this gives (my computed table; 8 folders; taskbar 48 logical)
Rows: the screen and scale. "Now" is today's tile width with the M/L rail; "Rule" is columns and card width under 4.2. Scroll = rows need more height than `H - 36`.

| Screen | Scale | Logical W x H | Now (tile px) | Rule (cols, card px) | Scroll |
|---|---|---|---|---|---|
| 1366x768 | 100% | 1366 x 720 | 163 | 4, 186 | no |
| 1366x768 | 125% | 1093 x 566 | **95** | 3, 172 | yes |
| 1366x768 | 150% | 911 x 464 | **49** | 2, 188 (full rail kept) | yes |
| 1366x768 | 175% | 781 x 391 | **17** | rail drops to S (180); 3, 164 | yes |
| 1920x1080 | 100% | 1920 x 1032 | 252 | 4, 252 | no |
| 1920x1080 | 125% | 1536 x 816 | 252 | 4, 252 | no |
| 1920x1080 | 150% | 1280 x 672 | 142 | 4, 166 | no |
| 1920x1080 | 175% | 1097 x 569 | **96** | 3, 174 | yes |
| 2560x1440 | 100% to 175% | 2560 to 1463 wide | 252 (175%: 252) | 4, 252 | no |

Note: all Rule values are hand-computed from 4.2 (m = 0.04 W, gap 24, tile_min 160) and were NOT run in Slint; treat as targets to verify. Example, 1920x1080 at 150% (W 1280, rail 440): avail = 1280 - 102 - 440 = 738, cols 4, card (738 - 72)/4 = 166. Example, 1366x768 at 175% (W 781, m 31): avail with the 440 rail = 781 - 62 - 440 = 279, below 344, so the rail drops to S (180): avail = 781 - 62 - 180 = 539, cols = floor((539 + 24)/184) = 3, card = (539 - 48)/3 = 164 (above 160). Example, 1366x768 at 150% (W 911, m 36): avail = 911 - 72 - 440 = 399, at or above 344 so the full rail stays, cols = floor(423/184) = 2, card = (399 - 24)/2 = 188. (Corrected after review: earlier drafts said 2 columns at 175% and a dropped rail at 150%; the formula in 4.2 gives the values above.)

---

## 5. Scale and resolution

### 5.1 Scale 100 to 175%
- All values here are logical px. Slint multiplies by `scale_factor`. Do not hard-code physical px anywhere.
- 1 px rims are drawn at 1 logical px: at 125% and 175% that is a fractional physical width and may look softer on some edges. Keep rims at **1 px** (not 1.5) in new code; the look spec says 1.5 for mock only. Cannot judge without a capture (section 8).
- Round every computed x, y, width and height to whole logical px (`round()` in the formulas) so tiles do not straddle pixels: `tile_w`, `lib_x`, `x` in the icon block.
- Raster assets: icon textures are requested at `size x scale_factor` (physical). Confirm the icon cache at 175% is not upscaled from 56 (Dev 2).
- Text: at 100% the minimum is 11 logical (11 physical); at 175% 19 physical. Do not add a separate text scale setting in v0.1.1.

### 5.2 Windows events
- Re-measure `work_area()` and `scale_factor` at start and **on reveal** (Alt+Space or TARA back to front), then re-run `widgets_rebuild`, the Library rule and `refresh_frost`. **No WM_DISPLAYCHANGE / WM_DPICHANGED handler, no timer** (Researcher's steer). If the scale changed since the last reveal, rebuild once.
- Main screen only (as coded). Say so in the README, as "fits the main screen".

### 5.2b Wording changes this makes (About, README, site)
v0.1.0 bakes the wallpaper frost once at start-up, and the About text and README may say the wallpaper is read "once at start-up". Re-measuring and the frost rebuild in 5.2/5.3 change that. Before they ship, change every such line to:
"Tara reads your wallpaper image file when it starts and again each time you open it, only to draw the blurred background. It does not watch the file while Tara is hidden, and it does not send it anywhere."
Places to check: the About string "What Tara reads" (`about-v011-strings.md`), the README privacy section, and the site privacy block. Also say the screen size and display scale are read on the same two occasions. If the rebuild is cut from the build, keep the old wording. The wording must match the build that ships.

### 5.3 Frost resolution and freshness
- Frost image is `max(area_w/10, 32)` wide (as coded), where area_w is physical. Keep 1/10. The physical size does not change with scale, so the image stays the same; only the logical-to-image ratio changes. Recompute `frost-ratio = frost_w / logical_w` after the reveal re-measure.
- On reveal, if the wallpaper path or its modified time differs from the baked one, rebuild the frost on the worker thread and swap when ready (no loading flash: keep the old one until then).

---

## 6. Looks

### 6.1 Set and order
Shipped in v0.1.1: **Dawn (dynamic, default), Ember, Terminal** (Dev 1). Later, same tokens: Midnight, Paper (light), Forest, Harbor, Sunset, Graphite, High contrast (values in `looks-data.js` and `slint-tokens.md`, "Ten looks").
Geometry is identical in every look; a look changes colour, radius, font and glow only.

### 6.2 Tokens the Slint `Look` global must carry (Dev 1)
Currently: fixed, g1, g2, g3, rim, edge, text, text-2, accent, focus, panel-radius, cell-radius. **Add:** bloom (colour + blur 34), dim, inactive, accent-small, on-accent, track, chip, glow (bool), ui-font, display-font, mono-font. Read fonts in Slint (`font-family: Look.ui-font`). Until then Terminal stays in Geist: say so in the look hint or hide the claim.

### 6.3 Values for the three shipped looks (from `look.rs`, checked against my tables)
| Token | Dawn (dynamic) | Ember | Terminal |
|---|---|---|---|
| glass g1 / g2 / g3 | wallpaper-driven; defaults #3b3040 / #2b2434 / #1f1a26 | #47160f / #2a0c09 / #1a0706 | #0d1c12 / #08130c / #050b07 |
| rim | rgba(255,214,196,.42) | rgba(255,74,46,.55) | rgba(125,255,154,.45) |
| edge | rgba(255,230,220,.30) | rgba(255,170,150,.35) | rgba(190,255,205,.25) |
| bloom | rgba(255,158,122,.10) | rgba(255,61,18,.10) | rgba(125,255,154,.08) |
| text / text-2 / dim / inactive | #ffffff / #ffffffcc / #cdb7b6 / #9d8a92 | #ffece6 / #e4aea3 / #c48a80 / #a56b60 | #c8f5cf / #8fcf9d / #7bb88a / #4f8a5f |
| accent / accent-small / on-accent | **#ff4a2e / #ff9e7a / #1f1218** (changed, section 2.4) | #ff4a2e / #ff6a4d / #1a0706 | #7dff9a / #7dff9a / #050b07 |
| focus ring | #59d0ff | accent | accent |
| track / chip | rgba(0,0,0,.38) / rgba(0,0,0,.28) | same | same |
| panel-radius / cell-radius | 26 / 12 | 26 / 12 | 10 / 3 |
| fonts (ui / display / mono) | Geist / Bricolage / Geist Mono | same | Geist Mono for all three |
| glow | on | on | on |
Light text on an accent fill is not allowed (on-accent is dark): Ember 3.10:1 rejected earlier.

### 6.3b Update from Dev 1 (dev1/tara-foundation @ 34279fd, supersedes 6.2/6.3 where they differ)
- Four picker entries: Dawn (dynamic), **Dawn Fixed** (flat glass #3b3040/#2b2434/#1f1a26, text #fff4ee, text-2 #e9d6d2, accent #ff9e7a), Ember, Terminal. Config key `look`: "dawn" | "dawn-fixed" | "ember" | "terminal". UI is a "Theme" Seg row in the TARA panel. The full token set (rim, edge, bloom, text-2, dim, inactive, accent-small, on-accent, track, chip, glow, fonts) is already in `src/look.rs`, with an AA unit test. So 6.2 is done in Rust; what remains is wiring (below). Picker: four labels, so the swatch-dot Seg row still fits.
- Dawn dynamic accent stays #ff3d12 in their build; my proposed #ff4a2e / #ff9e7a (2.4) is still open decision 1. Note #ff9e7a is already Dawn Fixed's accent, so accent-small can reuse it.
- All looks are dark. A light look needs its own contrast check (Paper, later).

### 6.3c Ruling: which literals become Look tokens (answers Dev 1's ~150 hex literals)
Rule: a colour becomes a token only if it carries the look's identity (tint, warmth, accent). Otherwise it stays literal.
Tokenise (re-theme with the look):
1. Decorative fills and glows that are tinted coral/warm: use `Look.accent` at alpha, or `Look.bloom`.
2. Shadows: black at alpha, keep literal; but shadow tint on Ember/Terminal should be `Look.g3` at .6.
3. Day-arc night bands and sky gradient stops: `Look.g1`/`g2`/`g3` mixed toward the accent at 6 to 10%.
4. Split-flap board: flap face = `Look.chip` darkened, digits = `Look.text`, divider = `Look.track`. Keep its mechanical feel, drop its own palette.
5. MostUsed/Focus/Countdown progress fills and rings: `Look.accent`; their tracks: `Look.track`.
Keep literal:
- MatteCell cap colours for low/ok/high battery/CPU states (red/amber/green carry meaning; same in every look).
- Black/white at alpha used only for depth (inner edges, scrims).
- App-icon-derived colours and light/dark-mode literals for Windows theme matching.
Method: list the literals by file and line, tag each T (token) or K (keep), one commit per widget so any can be reverted. Target: no more than ~40 literals left, each with a one-word comment (`meaning`, `depth`, `icon`).

### 6.4 Wiring gaps Dev 1 already knows (from their comments)
- Widgets still hard-code Bricolage for titles and `#ff3d12` in seven places (widgets.slint 865, 1488, 1689, 1692, 1764, 1804). Point them at `Look.accent`.
- The matte cell "low" colour (#ff3d12) must stay a warning red in every look, not the accent.
- Stale comments in `look.rs`, `widgets.slint` (L18, L55-56), `app.slint` L177-179: remove.

### 6.5 Picker
- v0.1.1 (three looks): the existing Seg row in the TARA panel, labels Dawn / Ember / Terminal. Add a 12 px swatch dot (glass g2 with rim) before each label so the choice is visible without reading. Order: Dawn, Ember, Terminal.
- Later (more than five looks): replace the row with the ten-tile picker drawn in `settings-looks.html` (two rows of five, 40 high tiles, ring 2 on the selected one).
- Changing a look applies at once and is saved as `look` in config.json (as coded).

---

## 7. Decisions still open (need a person)
1. Dawn accent: #ff4a2e for graphics with #ff9e7a text (proposed) or stay #ff3d12. Needs a pixel check on the real card (section 8).
2. Welcome wordmark: Display family or Geist 400.
3. Whether two S widgets per row ship in v0.1.1 (I say v0.2).
4. Below 936 logical, Shelves falling back to the Library rule for the session (proposed), or forcing Library.

---

## 8. What I cannot judge without a real screenshot
- How the wordmark, 700-weight Mono digits and Display titles actually render in Slint (weight matching, hinting, baseline).
- Crispness of 1 px rims and text at 125% and 175% (fractional physical px).
- Whether vermilion clears 3:1 on the real card top colour (my value is an estimate, 2.86 at #30435a).
- The look of the baked frost on real wallpapers (busy or very bright), and the fade colour match.
- How Library rows, the scroll fade and the 160 px card minimum feel on a real 1366x768 at 125% and 150%.
- Multi-monitor behaviour (main screen only here) and the taskbar at the top, left or right.
- Terminal's font change (needs GeistMono-400 imported first).
- Motion feel of the reveal re-measure (a re-layout on reveal may flash).
Each needs one clean-profile capture at the named size; none need a capture of anyone's desktop.

---

## 10. Build order (Dev 2 and Dev 1 both touch app.slint and widgets.slint)
One commit per widget or per screen area, so any step reverts alone. To avoid merge conflicts:
1. **Dev 2 first, `app.slint` only:** Library columns, Shelves fallback, scroll, min window, radius and icon scales, panel type sizes, reveal re-measure (Rust). No `widgets.slint` edits in this step.
2. **Dev 1 next, `widgets.slint` colour tokens (6.3c, 6.4):** one commit per widget in this order: MostUsed, Clock, Countdown, Focus, Month, Day arc, System, Now playing. Dev 1 also adds the font files (GeistMono-700, and GeistMono-400 for Terminal) and the `Look` global wiring in `app.slint` Theme only. Base: Dev 2's step 1 merged.
3. **Dev 2 last, `widgets.slint` type and spacing (2.3 edits, 3.4 alignment):** the same widget order, each rebased on Dev 1's commit for that widget.
4. Reviewer 1 reviews after each step; Dev 3 gates the build (layout table 4.6, contrast) at the end.
Why this order: layout work lives in `app.slint`, colour and type both live in `widgets.slint`; colour tokens are mechanical and shrink the file diff, and the type pass then lands on a clean base.

## 9. Checks for Dev 2 and Dev 1 when building
- Layout: at each row of the section 4.6 table, no element overlaps, no text crosses a pane edge, rows scroll instead of clipping.
- Type: no text under 11; only scale tokens; no weight 300 or 800 on a file that is not imported.
- Contrast: recompute with real pixel values once captures exist (script: `_tools/tara-looks-contrast.mjs` for looks).
- Config: layout, look, icons, motion, background saved; a corrupt file still renames to `config.bad.json`.
- No new polling, timers or watchers.
