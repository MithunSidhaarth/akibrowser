# Tara pane material, v3.1 "Frost-baked" (replaces the flat baked navy)

Written for: Dev 1 (Slint build) and the Manager. Source of truth for the numbers: `_tools/tara-material.mjs` (rerun it with sky.rs colours; env `M=<frost>,<spec>,<need>`).

## Why the widgets look bolted on (measured from the CEO's screenshot, night, Library)

| Surface | Measured fill | Reading |
|---|---|---|
| Wallpaper behind folders | #070a1f to #0a0d2c | near-black navy |
| Shell group folder | #414455 top, #34354d bottom | white at about .23 (top) to .17 (bottom) over the sky |
| Folder top edge | 1 px, about #d4d5d8 | a bright hairline highlight |
| Shell "Most used" pane | #3e4052 to #34364d | same as folders |
| My widgets | #223040 flat, #18222f bottom | OPAQUE navy: no frost layer, no edge, no pointer light |

The folders are frost over the sky. My widgets were an opaque dark slab chosen only to pass contrast. Contrast was fixed; the family resemblance was lost.

## The one material

Every pane (folders, widgets, search) is the same 4 layers, bottom to top. Widgets add layer 0; folders keep what they have, so nothing changes for them except that the three constants below become shared Theme tokens.

| # | Layer | Slint | Values |
|---|---|---|---|
| 0 | Scrim (widgets only) | `Rectangle { background: scrim; border-radius: parent.border-radius; }` | colour and alpha per phase, table below |
| 1 | Frost | `@linear-gradient(180deg, #ffffff29 0%, #ffffff1f 100%)` | white .16 top, .12 bottom. (Folders are .23/.17: see the contrast note, they stay as they are, labels are outside the pane) |
| 2 | Edge | one 1 px `Rectangle` at the top, inset by the radius, `#ffffff99`; plus `border-width: 1px; border-color: #ffffff24` all round | the same hairline the folders have |
| 3 | Pointer light | `Rectangle` with `@radial-gradient(circle, #ffffff0a 0%, #ffffff00 70%)`, 160 px, position follows the pointer, clipped to the pane | white .04 peak (was .10: too hot for AA) |

Shadow (unchanged from the kit, same as folders): `drop-shadow-offset-y: 2px; drop-shadow-blur: 3px; drop-shadow-color: #00000040;` plus a soft one `offset-y 10px, blur 18px, #00000033`. Slint allows one drop shadow per Rectangle: put the tight one on the pane and the long one on a rectangle behind it. Radius: use the shell's folder radius token for every pane so the corners match; if the shell uses a bigger radius on folders than 26, widgets take that.

No backdrop blur anywhere. The scrim is a plain colour; the frost is a plain gradient. Nothing here depends on what is behind the pane, so animated widgets cost nothing extra.

## Scrim per phase (minimum alpha that gives 80% white text at least 4.6:1 on the BRIGHTEST sky behind a pane, specular peak included)

| Phase | Brightest sky behind the pane (kit stops) | Scrim colour | Scrim alpha | Slint colour | Text contrast, fg2 / fg |
|---|---|---|---|---|---|
| Dawn | #f3d8a6 | #2a1f26 | .88 | `#2a1f26e0` | 4.63 / 6.1 |
| Day | #d6e8f0 | #14202c | .87 | `#14202cde` | 4.60 / 6.1 |
| Dusk (sunset) | #ffaa5a | #2a1814 | .82 | `#2a1814d1` | 4.63 / 6.2 |
| Night | #292453 (the shell's purple horizon) | #0c1020 | .40 | `#0c102066` | 5.7 / 7.7 (alpha 0 would also pass; .40 keeps the pane the same luminance as the folders) |

Resulting pane colour (top of pane): dawn #645958, day #525d66, dusk #705545, night #4b476f. The night pane lands within a few levels of the folder (#414455), so the rail reads as the same glass; in other phases the scrim is a warm or cool grey that picks up the sky's hue.

Use the sky.rs colours in `WALL` in the script and rerun if the real sky differs from my kit stops (the night horizon already does). Dev 1's `contrast.rs` gate should use these three constants: frost .16, specular .04, scrim table. Text stays white .80 for secondary, 1.0 for primary.

Honest limit: the folder frost (.23) with white labels would fail AA on a bright day sky, but folder labels sit OUTSIDE the pane on the sky. Check the label contrast against the day and dawn sky separately (white labels on #d6e8f0 fail). A shadow or a darker label plate is needed; I am not changing that here.

## Every other mismatch between the screenshot and the mockups, ranked

1. **Material**: opaque navy instead of frost over scrim (above). Fix: the 4 layers.
2. **Type**: widget titles use condensed Bricolage ("Money Is the Name of the G…", "Semester ends"); folders use the shell sans. Fix: titles, captions and body use the shell UI font; condensed stays ONLY on numerals 36 px and up (clock, countdown flaps). Details in the type spec.
3. **Missing colon glyph**: Now playing reads "00 00", Day arc reads "02 00"; a stray ":" floats mid-pane in Day arc. Cause: the condensed static TTF has no usable colon at that size, and the colon is positioned separately from the digit row. Fix: draw the colon as two 3 px dots (two Rectangles) centred on the digit cap-height, in the same row as the digits; do not use a glyph.
4. **Moon sprite overlaps the "Social" label.** Fix: clamp the sun and moon centre to the band above the search row (y under 110 px) or to x over the rail; the sky must never draw behind a folder label.
5. **Most used is half empty**: four icons packed left with no names, bars or counts, in a pane taller than the M size. Fix: M is 392×168: 4 equal columns, 52 px icon, 10 px caption name, 3 px bar, count; if there is no usage data, show the empty state ("Open an app from Tara and it shows up here"). Keep the pane at the size token.
6. **Day arc proportions**: the arc sits low with a dead band under the time, and the phase list is too tight. Fix (L, 392×360): time at the top, arc 112 px tall starting 56 px below the pane top, phase list below it with 24 px row height.
7. **Primary control colour**: Now playing and Focus use the shell's white pill. Keep it: vermilion belongs to the website, not the app. The Focus ring and the Now playing progress take the shell accent token, not #ff3d12. Update my mockups to match.
8. **Hierarchy**: only two sizes of text in the Now playing pane (title, rest). Use the 4-step scale: title 14/20 semibold, secondary 12/16 at .80, caption 10/12 caps at .80.
9. **Rail spacing**: the panes sit 12 px apart: correct. Check the rail inset against the folder grid's top: the first pane top should align with the folder row top (it does; keep it).
