# Real Tara vs the mocks: ranked deviations with numeric fixes

Source: Dev 3's real-window shots `work\tara-site\qa\real\lib-dawn.png`, `lib-day.png`, `lib-dusk.png`, `lib-night.png`, `lib-5widget.png` (build af9a8fc, debug build, 2560x1600, default 5 widgets). Crops: `real-np-crop.png`, `real-mu-crop.png`. Measured by eye plus pixel sampling. Light mode, Ember and Terminal are not shot yet, so this covers Dawn only. Slint render is the only truth; nothing here is guessed from the mocks alone.

## Matches the spec
- Material: widgets and folders read as one material in all four phases (see the per-phase numbers sent to Dev 1). The day phase matches my recipe's prediction (about 23,44,75 predicted, folders measure 29,48,74).
- Day arc colon is fixed ("07:00" renders with a proper colon).

## Deviations, most severe first
1. **Now playing time has no colon, and a stray dot sits on the pane's bottom edge.** The elapsed time reads "00 00"; a lone ":" glyph is drawn about 22 px below it, on the bottom rim (see `real-np-crop.png`, x about 250, y about 213). Same root cause as the Day arc bug already fixed. Fix: draw the time as one Text "00:00" in Geist Mono (all digits 600/1000 em, so the width never changes), not separate glyphs. For the right-hand "-02:17" do the same.
2. **Most used S: the bottom icon row overflows the pane.** Icons are about 52 px in a 132 px pane, so the second row hangs over the bottom rim (`real-mu-crop.png`). Numeric fix: S pane inner height is 132 - 2x14 padding = 104. Header 16 + gap 8 leaves 80, so two rows of 36 px icons with a 6 px row gap and 6 px column gap fit, 78 px in total. Or show a 1x3 row. Do not let any child exceed the pane's inner rectangle (clip to the pane).
3. **Day arc: the "05" start label hangs outside the pane on the left.** It sits about 11 px left of the pane edge. It should be left-aligned with the pane's inner padding (x = pane left + 14) and the "21" end label right-aligned at pane right - 14. Day arc M ticks (05, 08, 12, 17): in the shot "21" is missing, so check the last label too.
4. **Small widgets are centred in the 392 column.** Focus, Countdown and Most used (132 px) sit centred under the M widgets, so their left edges don't line up with anything. The layout call in `widget-bar.md` packs left-aligned: x = column left. Numeric: S widgets at x = column left, and two S widgets can sit side by side (132 + 12 + 132 = 276 of 392).
5. **Folders' icons are left-aligned in a 2-column grid.** A folder with 1 or 3 icons looks lopsided (Creative, Games, Utilities). The kit centres the grid. Numeric: centre the icon block horizontally inside the folder (the folder is 314 px wide in the shot, the icon block 2 x 72 + gap).
6. **Frost has little life.** Folders are almost uniform slate (46,48,66 at dawn) because the 0.5 patch and .56 scrim leave little show-through. This is the recipe working as specified (it is what keeps AA on a white wallpaper), so I am NOT changing numbers. If the CEO wants more sky showing, the only safe lever is the top-light (.10 to .14), not the scrim.

## Not checked (needs shots)
Light mode, Ember, Terminal, 125% and 150% scale, the TARA picker, the hotkey and chooser screens, Indic names.
