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

> **Scope: later version, not RC2.** RC2 has no Look picker and one look only.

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

## Look picker, first run and the keys screen (spec for Dev 2; pictures: settings-looks.html, ../v5-audience/first-run.html)

> **Scope:** the first-run card (state 1, without the "Change the keys" link) is RC2. The Look picker, the keys screen and first-run states 2 to 4 are a later version, not RC2.

All three use the Dawn glass (g #3b3040 / #2b2434 / #1f1a26, rim rgba(255,214,196,.42), top light rgba(255,230,220,.30), radius 26, text #fff4ee, text-2 #e9d6d2, accent #ff9e7a, small accent #ffb396, on-accent #1f1218, chip rgba(0,0,0,.28)). Font Geist 400/500/600 only. Plain words, no jargon.

### Look picker (TARA panel, "Look"; later version, RC2 has no Settings screen)
| Part | Spec |
|---|---|
| Window | max width 860, padding 28, radius 26 |
| Title / sub | "Look" 24/29 600; "Choose how Tara looks. You can change it any time." 15/22 text-2 |
| Status row | radius 16, pad 14x16, fill #000 .25; left "Now using: **Name**", right the look's one-line blurb in dim |
| Grid | cards min 150 wide, gap 14, as many columns as fit (4 at 860) |
| Card | pad 8, radius 18, fill #000 .22, rim 1 px white .14. Hover fill .32. Selected: 2.5 px inset rim #ffb396 and fill rgba(255,158,122,.12). Disabled (Paper): opacity .62, not focusable by arrows |
| Thumb | height 84, radius 12, the look's backdrop gradient. Mini pane: left 12, top 12, width 62%, height 48, radius min(look radius, 14), the look's glass gradient and rim, text "12:48" 17 700 in the look's accent, a 5 px bar 70% wide in accent. Small pane: right 12, bottom 12, 26% x 30, radius 9 |
| Name row | min height 24, name 14/17 600; tag pill "Default" or "Coming later" 11/13 500, fill #ffe3d6, text #2b1a14, radius 99, pad 2x8; tick 18 px circle #ffb396 with a dark check, only when selected |
| Description | 12.5/17 text-2, under the name |
| Keys | arrow keys move and select, Space or Enter selects, Tab leaves the group. Focus ring 3 px #ffb396, offset 2 |
| Behaviour | choosing a look applies at once and is saved. Paper cannot be chosen until light panes exist |
| Footer note | "Previews are drawings. Your wallpaper shows through in the real app." 13/18 dim |

### First run (shown once, and again from the TARA panel, "Replay welcome")
Card 400 wide, min height 250, padding 26, radius 26. Title 24/29 600, body 16/24 text-2. Keycaps: 17/17 600, pad 11x16, radius 12, fill #ece5d4, text #17140f, shadow 0 3 0 #8d856f; a "+" between them in text-2; gap 8. Primary button: pad 12x22, pill, fill #ff9e7a, text #1f1218 600. Link: #ffd2bf underlined. Message box: radius 12, pad 10x12, 14/20, fill #000 .28, rim 1 px rgba(255,214,196,.3).

| State | Content | Buttons |
|---|---|---|
| 1 First time | "Open any app from the keyboard" / "Press this anywhere, type a few letters, then press Enter." / keycaps of the current keys | **Got it** (closes), link "Change the keys" |
| 2 Choosing | "Press the keys you want" / "Hold a key like Alt, Ctrl or Shift, then press another key." / ghost keycap "Press now…" (transparent, 1.5 px rim) | link "Cancel". Escape cancels |
| 3 Taken | "Try other keys" / message "Alt + Space is already used by another app, so Tara can't use it." / keycaps of the suggestion | **Use these**, link "Pick other keys" |
| 4 Saved | "All set" / "Press these keys to open Tara. You can change them in the TARA panel." (no "anywhere": Tara cannot promise it) / keycaps | **Done** |

Rules: State 1 shows whatever is really registered. If registering Alt + Space fails on first start, open at state 3 directly with the message, never a silent failure. All text is read by a screen reader as it appears (message uses an alert role).

### The keys screen (TARA panel, "Keys"; later version; the same states 2 to 4 inside the panel)
This is the screen the first-run states depend on. It does not exist in the app yet: the app has a fixed Alt + Space and no setting, so build it first.

| Part | Spec |
|---|---|
| Row | label "Open Tara with" 14/17 600; right side: the current keys as keycaps (same style, 15/15, pad 8x12), button "Change" (secondary: rim 1.5 px #ffb396, text #ffd2bf, pill pad 8x16) |
| Listening | the keycaps become one ghost keycap "Press now…"; a line under it: "Escape to cancel" 12/16 dim |
| Accepted | must contain at least one of Alt, Ctrl, Shift or Win, plus one normal key. Show the live combination as keys are held |
| Rejected (reason shown in plain words, nothing is saved) | only modifiers: "Add a letter, number or other key."; no modifier: "Add Alt, Ctrl or Shift first."; reserved by Windows (Win + L, Ctrl + Alt + Del, Win + D and similar): "Windows keeps these keys for itself. Try others."; already taken by another app (registration fails): "Alt + Space is already used by another app, so Tara can't use it." |
| Saved | the new keys show at once, with "Saved" 12/16 in small accent for 2 s, then plain |
| Reset | link "Use Alt + Space again" 13/18, shown only when the keys differ from the default |
| Storage | the chosen keys are written to Tara's config only after registration succeeds. Nothing typed or pressed is logged |
| Failure at start | if the saved keys cannot be registered on a later start, Tara shows the first-run state 3 message once and keeps running (it never exits silently) |

Open items for Dev 2 and the Reviewer: registering a global hotkey is an OS call and can fail; handle every failure as state 3. Nothing here has been built or run.

## About and licences (TARA panel, "About"; picture: settings-about.html; v0.1.1 redesign: settings-about-v011.html)
Dawn glass, same tokens as the picker. Window 520 wide, padding 26, radius 26. Title "About Tara" 24/29 600, sub 15/22 text-2.
| Part | Spec |
|---|---|
| Identity | 56 px mark (radius 16) + "Tara" 20/24 600 + "Version 0.1 · early version for Windows" 14/20 text-2, gap 14 |
| Row | min height 52, pad 10x14, radius 14, fill #000 .28, gap 8 between rows; left: title 14/17 600 over text 13/18 text-2; right: button |
| Button | pill, pad 8x16, 1.5 px rim #ffb396, text #ffd2bf 13/16 500, focus ring 3 px white offset 2 |
| Rows | **Licences** ("Tara is open source (MIT). Other parts have their own licences." / View licences), **Built with Slint** ("The interface toolkit. Opens slint.dev in your browser." / Open), **Source code** (github.com/MithunSidhaarth/tara / Open) |
| Licences page | title "Licences", scrollable region max height 300, radius 14, fill #000 .28, pad 14, text 12.5/19 text-2, headings 14/18 600 text. Sections: Tara, Slint, Fonts, Other libraries. Keyboard focusable, Back button |
Rules: licence text is generated by the build from the real files (LICENSE, Slint terms, font licences, a cargo-licence listing), never retyped. The "Built with Slint" row must stay visible while Tara uses Slint's Royalty-free licence (confirm the exact credit wording with Slint's terms). Bricolage Grotesque's reserved-font-name needs a check before the font ships. Opening a link hands it to the default browser; nothing else goes online.

## Installer wording (TaraSetup): proposed text, not seen in the installer yet
- Welcome: "Set up Tara. Tara shows your apps on your desktop, behind your windows."
- Licence page: title "Licence"; text: Tara's MIT licence in full, then "Tara also uses other open-source parts. Their licences are in Tara, under the TARA panel, About." Button "I agree" (not "Accept").
- Options page, one checkbox, **unchecked by default**: "Start Tara when I sign in to Windows". Under it, dim: "You can change this later."
- No other defaults to tick: no extras, no browser changes, no toolbars.
- Finish: "Tara is ready. Press Alt + Space to open it." with a checkbox "Open Tara now" (checked). Never claim a signed installer or that Windows will not warn; if Windows warns, the page says nothing about it.
- Words to avoid: "hotkey", "admin", "bloat", "lightweight", "fast" (unmeasured).

## Deferred widgets for Dev 2: Claude usage, Screen time, Favourites (S, M, L, empty states; all ten looks)

> **Scope: later version, not RC2.** RC2 has no Claude usage, Screen time or Favourites.
Pictures: looks.html (every look, every size, plus the three empty states). Geometry below is the same in all ten looks; only the colours from the "Ten looks" table change. Default-look labels are plain: "Claude usage", "Screen time", "Favourites". Only Ember and Terminal use `~/name` headers. Panel sizes: S 132x132, M 392x168, L 392x360, padding 14. Header 12/16 (label font), top margin 2, left pad 6.

### Claude usage (optional card, hidden unless the user turns it on)
| Size | Content |
|---|---|
| S | header "Claude usage" + count superscript (accounts); big number (tokens today, e.g. 214M) 40/36 display accent; caption "Tokens today" 12/16 text-2 |
| M | left: big 56/48, caption, label "7.3B all time" 10/12; right 170 wide: 7 day bars (width up to 30, height 56, gap 8, today = solid accent with 12 px glow, day letters 10/12 dim) |
| L | big 48/44 + caption + all-time label left, 150 wide bars (height 52) right; under them the active account row and one more; "+ 3 more accounts" label |

Account rows (privacy, decided): label "Account N" by default (N = slot number); the user may type a label per slot (stored in Tara's config). "Hide my labels" is ON by default. Tara never reads or shows an email. Row = pad 8x12, radius 16 (3 in Terminal), fill chip, rim 1 px edge colour at .16; active row: accent at .10 fill and 1.5 px rim. Grid: label 20, bar 1fr, percent 36 (right, tabular), reset 58 (right, no wrap); row height 20; name 14/18 UI; plan tag 11 dim (active: small accent); status dot 9 px. Bars clamp inside the 6 px track, never past 100%.

Empty state "Claude usage not found" (M): heading 26/28 display text-2 caps, line 12/16 text-2: "Tara reads the usage data on this computer only. Nothing is fetched from the web." No bars, no numbers. If the data exists but is unreadable, same card with "Can't read usage data".

Rules: reads only the local usage cache; no credentials, tokens, keychain or network (build-time rule the Reviewer greps). Never email or organizationUuid into render, log or config. Public-site wording about this card stays on hold until the code is read.

### Screen time
| Size | Content |
|---|---|
| S | header "Screen time"; big "38m" 40/36 accent; caption "Today" |
| M | left: big 56/48 + caption "4h 44m less than yesterday" 12/16; right 168 wide: 7 pill bars (width up to 30, height 64, gap 8, radius 15, today solid accent + glow) with day letters |
| L | M content, then top 3 apps: icon 30 (radius 8) + name 14/16 + 6 px bar clamped in its track + time 12 right; row height 40 |

Empty state (M): "No data yet" / "Screen time appears here once Windows has something to show." No bars. Data comes from existing OS data only; nothing is recorded by Tara (public wording on hold until verified).

### Favourites
| Size | Content |
|---|---|
| S | 2x2 icons, 40 px (radius .26 x size), gap 8, no labels |
| M | 4 icons 52 px with names 11/13 centred, one row |
| L | 6 icons 80 px, 3x2 grid, names 11/13, row gap 30 |

Icons are always each app's own icon (a black tile is a build bug). Names truncate with an ellipsis; nothing wraps past the panel. Empty state (M): "No favourites yet" / "Pin apps to see them here."

All three: nothing may cross the panel's 4 px inner edge (checked by bounding boxes on looks.html: 0 violations across 10 looks at S, M, L and the three empty states). Nothing here has been built in Slint.

## RC2 first-run welcome (one screen, Dev 2 can build in 0.1.x)

Scope: RC2-true. Just "Press Alt + Space". No key change, no looks, no widgets.

- Window: centred, 400 wide, height by content (about 260), Dawn Frost pane (same baked patch and rim as the app), radius 20, padding 28.
- Title: "Welcome to Tara", Bricolage Grotesque 24, `t` colour.
- Body (one line, 15, `t2`): "Tara shows your apps on your desktop. To open it any time, press:"
- Keycaps row, centred, gap 10: two keycaps "Alt" and "Space" (Geist Mono 15, chip fill, 1 px rim, radius 8, padding 8x14), a "+" in `dim` between them.
- Button: "Got it", accent fill `acc`, text `on`, height 40, radius 12, full width, focused by default; Enter or Esc also closes.
- Show once: config.json key `first_run_done` (bool, default false). Set true on close. Not shown again.
- Motion: fade + 8 px rise, 160 ms, opacity/transform only; none under reduced motion.
- Contrast: same tokens as the Dawn look, already checked AA.

## About screen: delta from the RC2 shot (shots/real-rc2/about.png)

Read from the real shot at 1440x900, not from code. Contrast of the grey "Done" pill is estimated by eye and not measured. Nothing here is built.

What works: centred card over a dimmed desktop, clear title, version line, Slint badge visible, Licences listed. Keep.

Changes, most important first:
1. **Privacy is a wall of text** (about 15 lines at 11 px). Split into 3 short titled rows, 13/18 `t2`, gap 8, each at most 3 lines: "What Tara reads" (Start menu apps, wallpaper once, launch counts from Windows' usage records and Tara's own settings), "When it reaches out" (only when you press Enter on text that is not an app: it passes the text to your browser, and to DuckDuckGo if there is none; the browser does the networking, not Tara), "Now playing and System" (song title and artist, battery and drive names and space are kept in memory only, not saved or sent; titles can be hidden).
2. **Plain words.** Remove `%APPDATA%\Tara\config.json`, `HKEY_CURRENT_USER`, "UserAssist", "decoded", "URL", "no installed-app match". Use "Tara's settings file" and "Windows' own records". Replace "built in Rust with Slint" with nothing on this screen (the Slint badge already credits it).
3. **Claims to check with the Researcher before release:** "runs entirely on your PC" next to the browser hand-off is contradictory in tone; say "stays on your PC, except the text you send to your browser". "None of which leaves your PC" and "All of this is kept in memory only" are absolute; keep only what the code proves. "free and total space" should read "available and total space".
4. **Done button** sits outside the card, grey on a grey-blue wall, and reads as a disabled control. Put it inside the card, bottom right, `btn` style (1.5 px accent rim, 8x16), height at least 40, and focus it by default; Esc also closes.
5. **Spacing.** 22 px between the version line and the lead line, then the Slint badge with 16 above and below. Slint's own "Version 1.19.1 / slint.dev" text is 9 px: it is the badge's own artwork, leave it, but do not add more text that small.
6. **Licences block:** three separate lines with 6 px between them, same 13/18. Title "Licences" in `t` 14/17 600, same as "Privacy".
7. **Card:** max height 80% of the window, body scrolls inside the card (keyboard focusable) rather than growing past the screen on small displays.

### Re-check against the final RC2 build (544845a9), about.png 1440x900 and hide-titles.png

Items 1 to 6 still stand. What changed in the build: the Now playing line now says titles can be hidden; "free and total" is now "available and total"; the "All of this is kept in memory only" claim is narrowed to "song, battery, drive and wallpaper details". Still present: the privacy wall (about 16 lines), `%APPDATA%\Tara\config.json`, `HKEY_CURRENT_USER`, "UserAssist", "built in Rust with Slint", "none of which leaves your PC".
New, from the final shot:
8. **Card overflow.** The Licences lines run past the bottom edge of the card (the last two lines sit on the desktop), and Done is below the card. This is item 7 in practice: the card has no height cap or inner scroll. Fix before any About shot goes on the Releases page.
9. **Options panel overflow** (hide-titles.png, the TARA button panel). Rows from Countdown down to Quit Tara sit outside the frosted card, as bare text on the sky. Same cause: the card does not grow or scroll with its content. Dev 2: size the card to its content or scroll inside it, and keep every row 4 px inside the edge.
10. **Replay welcome** is the RC2 welcome intro animation (confirmed by the Manager from source: the star docks into the search bar). It is not the text first-run card above, which stays a later version.
