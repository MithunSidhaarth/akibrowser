# December Settings, simpler (piece 3)

Mock: `settings.html?look=<id>&view=top|full&tune=1&state=custom` (plain HTML, not Slint). Shots: `shots/settings-{ember-top,ember-full,ember-tune,paper-top,dawn-top,terminal-top}.png`. Unbuilt. Look values: `looks-on-T.md`.

## What stays from December
Drawer with category tabs left and Customize / Settings pinned at the bottom (Settings active); one scrolling column on the right; `// name` mono section headings; same controls (Seg, Toggle, Slider, swatches, text field, Btn). Column 520 max, rows 44 high, section gap 26.

## What changes
1. **Look picker first.** `// look`: ten tiles in two rows of five (88x58 swatch: wallpaper tint, a glass chip, an accent dot; name below). Selected = 2 px ink ring + check badge; the name turns ink/500. A line under it: "Now using Ember. Red glass on black." (blurb from `looks-data.js`). Picking a look sets accent, base, glass, corners, glow together (see `looks-on-T.md`); icons and motion stay.
2. **Fine tune colors** is a collapsed disclosure under the picker holding what used to sit at the top: accent swatches, "Any color" hue slider, Glass, Corners, Glow, Icons (Glass/Neon/Bare). Touching any of them shows a `custom` tag after the look name and a "Back to Ember" link that restores the look's values.
3. **Jump chips** under the title (look, widgets, clock, apps, you, system) scroll to each section. Optional; drop if it costs time.
4. **Plain words:** sentence-case labels, one help line under `// look` and `// widgets`, small grey notes only where a row needs one (Screen time: "Off until you turn it on. Stays on this PC."; Day arc: "Needs your city."; Claude usage: "Read only.").
5. **Widgets list** now has all eight cards plus Sticky note, each a single switch row; Lock positions and sizes; "Put widgets back how they started" as a ghost button.
6. **// you** shows a live prompt preview under the name field.
7. **// system:** Motion, Replay intro, Quit Tara (the only primary-filled button, so it is never hit by accident next to Replay).
8. Footer: "Tara 0.1.0 · Windows · pre-release, unsigned. Tara has no networking code of its own."

## Sections, in order
look, widgets, clock (Style Neon/Terminal/Clean, Hours, Show seconds), apps (Favorites per row 3/4/5, Apps in most used 3/5/8, Icon size in the drawer), you, system. Setting names and options are December's own.

## Keyboard and screen reader
- Look picker: `radiogroup` named "Look"; arrows move between tiles (Left/Right ±1, Up/Down ±5), selection follows focus, Home/End. Each tile name is its label; announce "Ember, selected".
- Switches `role=switch`, name = row label, note as description. Segments `radiogroup`, arrows select.
- Fine tune: button with `aria-expanded`; sliders announce their value ("Glass 86 percent").
- Focus ring: 2 px `T.accent` outline, 2 px offset, on every control (all controls need one in Slint; December has none on Seg/Toggle).

## Contrast
Uses the same tokens as the cards: ink/muted/dim pass 4.5:1 on all ten looks (`looks-on-T.md`). Off-switch track and knob: knob is `dim` on an ink 16% track; edge ink 40% (3:1 graphics). Selected-tab and pill fills use `T.sel`. Not measured on a real Slint build.
