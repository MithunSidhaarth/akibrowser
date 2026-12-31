# Tara Ember and Terminal: Slint-ready tokens

For Dev 1. Every number below is read from `ember.html` and `terminal.html` (the mocks Reviewer 1 passed). Nothing here has been built or seen in Slint. Where Slint cannot do what the mock does, the row says what to bake or drop. Contrast numbers are in each page's table; do not change a colour here without re-running `src/contrast.rs`.

Slint limits that shaped this (1.19.1): no inset shadow, no blend modes, no repeating gradients, no negative shadow spread, no variable fonts. So: rims are a 1.5 px border, inner glows and grain and scanlines are baked PNGs laid over the pane, glows are `drop-shadow` with a colour.

## 1. One token struct

```slint
export struct Look {
    g1: color, g2: color, g3: color,           // panel gradient stops (160deg: g1 0%, g2 55%, g3 100%)
    rim: color, rim-width: length,             // border
    edge: color,                               // 1 px top highlight, a 1 px Rectangle at the top edge
    bloom: color, bloom-blur: length,          // outer glow, drop-shadow, no offset
    text: color, text-2: color, dim: color, inactive: color,
    accent: color,                             // graphics, big numerals, bars, caret
    accent-small: color,                       // small text on glass
    on-accent: color,                          // text on an accent fill
    track: color,                              // empty bar / pill track
    tab: color,                                // corner mark colour
    panel-radius: length, cell-radius: length,
    ui-font: string, display-font: string, mono-font: string,
}
```

## 2. Values

| Token | Ember | Terminal |
|---|---|---|
| g1 / g2 / g3 | #47160f / #2a0c09 / #1a0706 | #0d1c12 / #08130c / #050b07 |
| rim (1.5 px) | #ff4a2e at .55 | #7dff9a at .45 |
| edge (1 px top) | #ffaa96 at .35 | #c8f5cf at .22 |
| inner glow (baked PNG, bottom 34 px, blur 44) | #ff3d12 at .16 | #7dff9a at .16 |
| bloom (drop-shadow, blur 34, offset 0) | #ff3d12 at .10 | #7dff9a at .10 |
| text | #ffece6 | #c8f5cf |
| text-2 | #e4aea3 | #8fcf9d |
| dim | #c48a80 | #7bb88a |
| inactive (exempt from AA) | #a56b60 | #4f8a5f |
| accent (graphics, numerals >= 24 px, bars, caret) | #ff4a2e | #7dff9a |
| accent-small (small text) | #ff6a4d | #7dff9a |
| on-accent | #1a0706 | #050b07 |
| track | #000000 at .38 | #000000 at .38 |
| tab (corner mark) | #ff9682 at .85, 34x26, inset 8, 1.5 px, radius 20 top-left | #7dff9a at .80, 14x14, inset 8, 1.5 px, radius 0 (square bracket) |
| panel radius | 26 | 10 |
| cell radius (tracks, cells, rows, pills) | 12 (cells), 16 (csage rows), 9 (nav keys), 3 (bar track), 15 (pill bars), 8 (most-used icon) | 3 everywhere |
| ui font | Geist 400/500/600 | Geist Mono (400, 800 only) |
| display font | Bricolage Condensed ExtraBold | Geist Mono 800 |
| mono font | Geist Mono | Geist Mono |
| texture | 7% noise grain, baked PNG, screen blend: drop the blend, bake it into the PNG at 7% | scanlines baked PNG: 1 px of black at .18 every 3 px. Option "Reduce texture" omits the overlay |

Panel shadow (both): a 2 px hard drop `0 2px 0 #000000` (Slint: drop-shadow-offset-y 2, blur 0, colour #000), plus the bloom above.

## 3. Sizes and type per widget (px, 1x scale)

Panel padding 14 everywhere. Panel sizes: S 132x132, M 392x168, L 392x360, XL 392x552 (csage only), prompt bar 392x56 (radius 20, padding 0 14 0 22).

| Element | Size / line height | Weight | Colour | Notes |
|---|---|---|---|---|
| Header `~/name` | 12 / 16 | 500 mono | text-2 | left pad 6, top margin 2. Terminal writes `~/[name]` |
| Header count (superscript) | 9 / 9 | 600 mono | accent-small | raised 5 |
| Caption | 12 / 16 | 500 mono | text-2 | |
| Label (caps) | 10 / 12, letter-spacing .12em | 500 mono | dim | |
| Big numeral, M/L | 56 / 48 | 800 display | accent | glow: drop-shadow blur 18, accent at .35, no offset |
| Big numeral, S | 40 / 36 | 800 display | accent | same glow |
| Big numeral, csage L | 48 / 44 | 800 display | accent | |
| LED clock M | 64 / 64 | 700 mono | accent | glow blur 22 at .4. Ghost "88:88" behind it in #4d1811 at .9 (Terminal #12311c) |
| LED clock S | 30 / 32 | 700 mono | accent | |
| LED clock L | 92 / 88 | 700 mono | accent | |
| Caret | .34em wide, .8em tall, radius 3 (Ember) or 0 (Terminal) | accent | | steps blink 1.06 s, static under reduced motion |
| Prompt line | 12 / 16 | 500 mono | dim | the user part is accent-small. Ember: `user@tara ~ %`. Terminal: `$` |
| Calendar cell | 14, cell height 36, gap 6, 7 columns | 500 mono | text | fill #000 at .28, rim 1 px accent at .14. Today: accent fill, on-accent text, bold 700, glow blur 18 at .6. Weekend: accent-small. Other month: inactive, no fill |
| Calendar weekday row | 11 / 16 | 500 mono | dim | |
| Pill bars (7-day) | width up to 30, height 56 (M) or 64 (screen-time), gap 8 | | track fill, bar gradient #ff5a36 to #c9301a (Ember) or #7dff9a to #3fae5f (Terminal) | today's bar is the solid accent with a 12 px glow. Letters 10 / 12 mono dim; today's letter is accent-small |
| Bar track | height 6, radius 3 | | track | fill is clipped inside the track. Never let it pass 100% |
| csage account row | pad 8x12, radius 16 (Ember) / 3 (Terminal), gap between rows 6 | | fill #000 at .24, rim 1 px accent at .16. Active row: accent at .10 fill, 1.5 px rim | grid: label 20, bar 1fr, percent 36 (right, mono tabular), reset 58 (right, nowrap). Row height 20. Name: 14 / 18 UI, plan tag 11 mono dim (active: accent-small). Status dot 9 px |
| Favorites icon | S 40, M 52, L 80 (radius .26 x size) | | | name 11 / 13, centre. Always the app's real icon (black tile = bug) |
| Most-used usage bar (clamp) | track height 6, radius 3, x from the name column start to (pane inner right edge − 34 count − 10 gap) | | track #000 at .38 | Track sits inside the pane's inner padding (14), so its right end is ≥ 14 + 1 (rim) = 15 px from the pane edge, never on it. Fill width = min(share, 1) × track width, clipped to the track, with a round end cap (radius 3). Bar never overlaps the count column or the icon. Min fill 6 (a dot) when share > 0. Bar overflow past the pane edge is a bug |
| Most-used row | grid 34 (rank) / 30 (icon, radius 8) / 1fr / 34 (count, right) | | | row height 42 (M 38, L 54). Rank 28 / 28 800 display text-2; rank 01 is accent with glow blur 14 at .4. Name 14 / 16 UI text; count 12 mono 600 text-2 |
| Key cap (prompt bar) | 11 mono 600, letter-spacing .06em, padding 7x12, radius 9 | | on-accent on accent fill | shadow 0 2 0 #7a1a0a with a 14 px accent glow (Ember). Terminal: shadow 0 2 0 #2f6b3f |
| Nav keys (month) | 28x24, radius 9, 13 mono 600 | | text-2 on #000 at .3, rim 1 px accent at .30 | |

## 4. Rules that must survive the port
- Light text on the Ember accent fill is 3.10:1 and rejected. Text on an accent fill is always `on-accent`.
- Small red text uses `accent-small`, never `accent` (#ff4a2e is 4.51:1 on the lightest glass, so it is for graphics and numerals of 24 px or larger).
- Digits that change (clock, counts, percentages) are mono in fixed cells, per `type.html`.
- csage: "Account N" by default, an optional typed label per slot from Tara's config, never an email. See ember.html.
- A "csage not found" state is a calm empty panel, no bars.
- Reduced motion: no caret blink, no entrance motion, no scanline animation (there is none).

## 5. Not decided / unverified
- Whether Slint can draw the baked PNG overlays (grain, scanlines, inner glow) at the pane's radius without a mask; if not, bake them with the corners already rounded for each size.
- Exact PNG sizes: one overlay per panel size (S, M, L, XL, prompt bar) per look. I have not generated them; say so if you want them.
- Glow cost: Slint `drop-shadow-blur` on many panes may be expensive. If a frame-time problem shows, bake the bloom into the same PNG.

## Ten looks (v3/looks.html is the picture; v3/looks-data.js is the source of these numbers)

Geometry is identical in every look: panel S 132x132, M 392x168, L 392x360, padding 14, same grids, same type sizes (sections above). A look changes only the values below. Dawn is the default. All text pairs are at least 4.5:1 and graphics 3:1 at the worst point of the glass (lightest stop, darkest stop, each with the chip fill on top); computed by `_tools/tara-looks-contrast.mjs`, shown live on looks.html.

Default looks use friendly labels (Clock, Calendar, Screen time, Favourites, Most used, Now playing, Day arc). Only Ember and Terminal keep the `~/name` and prompt style. Claude usage (csage) is an optional card and is hidden unless the user turns it on.

Paper is a light look: the app has no light panes yet (PANE_LIGHT is a no-op), so it needs the baked-glass path with this light stop set before it can ship. Plan it as later work, not part of the first build.

Slint: every value is a plain brush/colour/length. No blend modes, inset shadows or backdrop blur. Glow = a baked soft shadow image or a drop-shadow on the text; skip it when `glow` is off.

| Token | Dawn | Ember | Terminal | Midnight | Paper | Forest | Harbor | Sunset | Graphite | High contrast |
|---|---|---|---|---|---|---|---|---|---|---|
| g1 (lightest glass stop) | #3b3040 | #47160f | #0d1c12 | #1f2b4a | #fbf7ee | #1d3a29 | #163e55 | #4a2b1c | #34363b | #000000 |
| g2 | #2b2434 | #2a0c09 | #08130c | #151f38 | #f4ecdc | #132a1d | #0f2c40 | #331d13 | #26282c | #000000 |
| g3 (darkest) | #1f1a26 | #1a0706 | #050b07 | #0d1428 | #ebe1ca | #0b1b12 | #091d2c | #21120b | #1a1b1e | #000000 |
| rim (1.5 px inside) | rgba(255,214,196,.42) | rgba(255,74,46,.55) | rgba(125,255,154,.45) | rgba(140,180,255,.40) | rgba(70,50,20,.28) | rgba(120,220,160,.38) | rgba(150,205,235,.38) | rgba(255,190,120,.42) | rgba(255,255,255,.26) | rgba(255,255,255,.95) |
| top light (1 px inside) | rgba(255,230,220,.30) | rgba(255,170,150,.35) | rgba(190,255,205,.25) | rgba(190,215,255,.28) | rgba(255,255,255,.9) | rgba(190,245,210,.26) | rgba(200,230,245,.26) | rgba(255,220,180,.30) | rgba(255,255,255,.22) | rgba(255,255,255,0) |
| bloom (outer, blur 34) | rgba(255,158,122,.10) | rgba(255,61,18,.10) | rgba(125,255,154,.08) | rgba(110,168,255,.10) | rgba(0,0,0,.10) | rgba(95,211,141,.09) | rgba(255,200,87,.08) | rgba(255,166,61,.10) | rgba(255,255,255,.05) | rgba(0,0,0,0) |
| corner tab | none | rgba(255,150,130,.85) | none | none | none | none | none | none | none | none |
| text | #fff4ee | #ffece6 | #c8f5cf | #eef3ff | #1d1a14 | #ecfbf1 | #eef8ff | #fff1e4 | #f4f5f7 | #ffffff |
| text-2 | #e9d6d2 | #e4aea3 | #8fcf9d | #c3d0ee | #453e33 | #bfe0cb | #c0dcec | #ecceb6 | #cfd2d8 | #ffffff |
| dim | #cdb7b6 | #c48a80 | #7bb88a | #a3b4d8 | #5f5748 | #9cc5ab | #9cc0d6 | #cfae95 | #aeb2ba | #e6e6e6 |
| inactive (exempt) | #9d8a92 | #a56b60 | #4f8a5f | #7385ad | #8a8170 | #6e957d | #6f93aa | #a08068 | #82868e | #a8a8a8 |
| accent (graphics, big numerals, bars) | #ff9e7a | #ff4a2e | #7dff9a | #6ea8ff | #c2410c | #5fd38d | #ffc857 | #ffa63d | #f2f3f5 | #ffe600 |
| accent-small (text) | #ffb396 | #ff6a4d | #7dff9a | #8fbcff | #9a3208 | #7be0a3 | #ffd37a | #ffb862 | #ffffff | #ffe600 |
| on-accent (text on accent fill) | #1f1218 | #1a0706 | #050b07 | #0d1428 | #fff8f0 | #0b1b12 | #091d2c | #21120b | #1a1b1e | #000000 |
| track | rgba(0,0,0,.38) | rgba(0,0,0,.38) | rgba(0,0,0,.38) | rgba(0,0,0,.38) | rgba(60,40,10,.16) | rgba(0,0,0,.38) | rgba(0,0,0,.38) | rgba(0,0,0,.38) | rgba(0,0,0,.40) | rgba(255,255,255,.28) |
| bar gradient | #ffb396 to #e0704c | #ff5a36 to #c9301a | #7dff9a to #3fae5f | #8fbcff to #4a82e0 | #e0581a to #b23a08 | #7be0a3 to #35a463 | #ffd37a to #e0a21c | #ffb862 to #e0801c | #ffffff to #a9adb5 | #ffe600 to #ffe600 |
| key shadow | 0 2 0 #8a4a36 | 0 2 0 #7a1a0a | 0 2 0 #2f6b3f | 0 2 0 #2a4a8a | 0 2 0 #7a2a06 | 0 2 0 #1f6b3f | 0 2 0 #8a6410 | 0 2 0 #8a4a10 | 0 2 0 #666a72 | 0 2 0 #8a7d00 |
| chip fill (calendar cells, nav keys, rows) | rgba(0,0,0,.28) | rgba(0,0,0,.28) | rgba(0,0,0,.28) | rgba(0,0,0,.28) | rgba(60,40,10,.07) | rgba(0,0,0,.28) | rgba(0,0,0,.28) | rgba(0,0,0,.28) | rgba(0,0,0,.28) | rgba(255,255,255,.10) |
| grain | 0.07 | 0.07 | 0.05 | 0.06 | 0 | 0.06 | 0.06 | 0.07 | 0.05 | 0 |
| glow on numerals / today / key | on (accent at .35 to .6, blur 12 to 22) | on (accent at .35 to .6, blur 12 to 22) | on (accent at .35 to .6, blur 12 to 22) | on (accent at .35 to .6, blur 12 to 22) | off | on (accent at .35 to .6, blur 12 to 22) | on (accent at .35 to .6, blur 12 to 22) | on (accent at .35 to .6, blur 12 to 22) | off | off |
| panel radius / cell radius | 26 / 12 | 26 / 12 | 10 / 3 | 26 / 12 | 22 / 12 | 26 / 12 | 26 / 12 | 26 / 12 | 18 / 10 | 14 / 8 |
| label font | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) | Geist Mono, lowercase headers `~/name`, prompt lines | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) | Geist 500, normal case headers (Clock, Calendar...) |

Backdrop used in the mock only (the real app shows the wallpaper):

- Dawn: `linear-gradient(180deg,#3d63b8 0%,#7da0d8 55%,#f1c7a6 100%)`
- Ember: `#000`
- Terminal: `#000`
- Midnight: `linear-gradient(180deg,#0b1430 0%,#1c2f63 60%,#33508f 100%)`
- Paper: `linear-gradient(180deg,#9fb2c8 0%,#c9d2d8 55%,#e8dcc6 100%)`
- Forest: `linear-gradient(180deg,#10261a 0%,#2a5a3e 60%,#6e9a6a 100%)`
- Harbor: `linear-gradient(180deg,#0a2234 0%,#1c5a7c 55%,#e9b97a 100%)`
- Sunset: `linear-gradient(180deg,#3a1f3a 0%,#b5563a 55%,#f4b070 100%)`
- Graphite: `linear-gradient(180deg,#2a2c30 0%,#4a4d54 60%,#7a7e86 100%)`
- High contrast: `linear-gradient(180deg,#1a1a1a 0%,#3a3a3a 100%)`

### New widgets (Now playing, Day arc), all looks

| Widget | S 132 | M 392x168 | L 392x360 |
|---|---|---|---|
| Now playing | title 13/16 + artist 11/14, art 34 + play button 30 high | art 112 square (radius 14), title 16/20 600, artist 12/16, track 6, time 11/14, controls 36x32 and play 52x32 | art 150 high, title 20/24, artist 12/16, track, times, controls |
| Day arc | arc + time 12:48 (caption) | big time 56/48 left, arc 150 wide right, sunrise and sunset 11/14 under | big time, caption, arc 250 wide max, sunrise/sunset row, daylight line |

Arc: stroke 6, round caps, track colour for the full arc, accent for the part the sun has passed, sun dot r 8 in accent with a 3 stroke in g2. Data (example information only): the arc position comes from the local clock and sunrise/sunset must come from a source the Researcher confirms, else show only the time.
