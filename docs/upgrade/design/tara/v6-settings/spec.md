# Tara settings panel v6: spec for Dev 1 and Dev 2

Designer proposal. **Designed and screenshotted in Chromium; not built in Slint.** Anything marked "needs a build" cannot be confirmed here. Written for Dev 1 (looks, on `dev1/tara-ten-looks`) and Dev 2 (`app.slint`).

CEO brief: the TARA button panel should be "much more user friendly" and "mad clean", using the **Ten looks** picker.

Files in this folder:
- `panel.html`: static mock. `?look=<id>&tab=appearance|behaviour|widgets|about&more=1&widgets=1&full=1`, `?view=states`. Token values come from `../v3/looks-data.js`.
- `shots/`: `appearance-{dawn,ember,terminal,paper,contrast}`, `appearance-dawn-175` (780 x 439 logical), `appearance-dawn-more` (long), `behaviour|widgets|about-{dawn,ember,terminal}`, `states-dawn`.
- `contrast.md`: computed, all ten looks. Script: `../../_tools/tara-v6-contrast.mjs`. Shots: `../../_tools/tara-v6-shots.mjs`.

## 1. What is wrong with the RC3 panel

Read from the real shots (`shots/real-rc2/panel-rc3-pinned.png`):
1. Eleven controls in one scrolling column, no grouping and no titles. The eye has nothing to rest on.
2. Every on/off is a two-button pair ("Off" | "On"). Which one is active is shown only by a grey fill.
3. No helper text: "Show", "Live desktop", "Start hidden" are labels with no explanation.
4. The bottom of the panel (Customize, Replay welcome, About and privacy) is clipped behind the footer at 1366 x 768 (see the cut "Replay welcome").
5. No Look picker.

## 2. Structure: four tabs, one section at a time

The panel keeps its size (360 logical wide) and gets a title, a tab row, a body that scrolls, and a pinned footer.

| Tab | Contents (visible by default) |
|---|---|
| **Appearance** | Look (ten), Layout, Background, and a closed **More appearance** row (Icons, Motion) |
| **Behaviour** | Show, Start with Windows, When Tara opens, Customize apps and groups |
| **Widgets** | Widgets (on/off); **Hide titles** appears only when Widgets is on |
| **About** | About and privacy, Replay welcome, one privacy line |
| (footer, always pinned) | Back to desktop, Quit Tara |

Why tabs, not one long list: only 3 to 5 controls are on screen at once, nothing is clipped at 175% scale, and each group has a name. Rejected: accordion sections (still one tall column that scrolls at 125% and up), and a left rail (the panel is only 360 wide).
Progressive disclosure: **More appearance** (Icons, Motion) is closed by default; **Hide titles** only exists when Widgets is on.
Tab memory: the panel opens on Appearance every time. (Remembering the last tab is an option; not needed for v1.)

## 3. Exact strings (plain words, one-line helper each)

No "free / safe / fast / never / always / tested / light / small / lightweight / hotkey / anywhere" anywhere in this panel.

| Place | String |
|---|---|
| Title | `Settings` |
| Tabs | `Appearance` · `Behaviour` · `Widgets` · `About` |
| Look | heading `Look`, helper `Colours and glass for the whole of Tara.`, status line `Now using: <Name>. <blurb>` |
| Layout | helper `How your apps are arranged.` · `Library` `Shelves` `Monolith` `Ribbon` |
| Background | helper `What shows behind your apps.` · `Sky` `Wallpaper` `Live desktop` |
| More appearance | `More appearance` with hint `Icons, Motion` |
| Icons | helper `How app icons are drawn.` · `Glass` `Frost tint` `Mono` |
| Motion | helper `How much Tara moves.` · `Fluid` `Calm` `Off` |
| Show | helper `Which apps Tara lists.` · `Apps I use` `Everything` |
| Start with Windows | helper `Open Tara when you sign in.` · switch `On` / `Off` |
| When Tara opens | helper `Start hidden keeps it out of view until you open it.` · `Show Tara` `Start hidden` |
| Customize apps and groups | row, helper `Rename groups, hide apps, pick favourites.` |
| Widgets | helper `Show a clock, your music and more beside your apps.` · switch |
| (Widgets off) | note `Turn widgets on to choose what shows and how.` |
| Hide titles | helper `Hides song titles on screen. Tara still reads them.` · switch |
| About and privacy | row, helper `What Tara reads and saves.` |
| Replay welcome | row, helper `Show the first-run tour again.` |
| Privacy line (About tab) | `Tara has no networking code of its own. If you press Enter on text that is not an app, it hands the text to your browser.` |
| Footer | `Back to desktop` · `Quit Tara` |

Blurbs for the status line are in `../v3/looks-data.js`, with two display overrides in the mock (it is the build's copy that matters): **Paper** `Clean and bright, like a notebook.` (the data file says "Light", which is on the wording list) and **High contrast** `Black and white with bright yellow. Easy to read.`. Dev 1: please change those two in the data.
The privacy line is the About-text rule ("Tara has no networking code") with the Manager's wording "of its own". The full "What Tara reads / saves" page stays as in `../v3/about-v011-strings.md`.
Not invented: any widget sub-list. If Dev 2's v0.1.1 build has a "choose and reorder widgets" list, it goes on the Widgets tab under the switch, shown only when Widgets is on; use its own labels.

## 4. The Look picker (ten looks, two rows of five)

- Block: heading `Look` 14/600, helper 12/400, then the grid, then the status line (12, `Now using: ` + **Name** 600 + blurb). The status line is a live region so a screen reader hears the change.
- Grid: 5 columns, gap 6, inside the 316 px inner width, so each cell is about 58 wide. Order: Dawn, Ember, Terminal, Midnight, Paper / Forest, Harbor, Sunset, Graphite, High contrast (the order of `looks-data.js`).
- Cell: padding 4 / 3 / 5, radius 12, **min height 64**, whole cell is the target (above 32 px).
  - Swatch: 34 high, radius 8. Background = that look's wallpaper gradient (`wp`); inside it a small panel drawing in the look's glass gradient with its rim as a 1 px inset line. Drawings, not the real material.
  - Name: 11/500, centred, up to two lines ("High contrast" wraps). Never shortened below 11.
- **Selected**: 2 px inset ring in the **current look's accent-small** (`acct`), plus a faint selection fill, plus the status line. Colour is never the only cue (ring + fill + text line). Hover: faint fill. Focus-visible: 2 px ring in the text colour, 2 px offset.
- Keyboard: one tab stop; arrow keys move and select; the current look applies immediately (preview is the look itself). Screen reader: radio group, each cell labelled with the look's name.
- Every look is selectable, including Paper (the old mock greyed it as "later").

## 5. Controls

All sizes logical px. Type: UI font Geist 400/500/600; Terminal look uses its mono face (`lf:'GM'`); min 11 px.

| Control | Spec |
|---|---|
| Title | 18/600 |
| Tab | 13/500 dim; selected 600 text colour plus a 24 x 3 accent-small bar on the baseline. Min height 40. Tabs share the row (about 79 wide each). |
| Group heading | 14/600; helper 12/400 in text-2 |
| Segment (`seg`) | track = the look's `chip` with a 1 px line; segments min height 36, radius = look's `cr` (max 12); selected = brighter fill + weight 600 + a 14 x 2 accent-small bar under the label. Hover = faint fill. Equal-width segments; four labels fit at 13 px in 316 (Library, Shelves, Monolith, Ribbon). |
| **Switch** (all on/off) | 44 x 26 pill; hit area 36 tall. **Off**: transparent, 1.5 px edge in `dim`, knob in `dim`. **On**: track = accent, knob in the look's `on` colour, moved 18 px. The words **On** / **Off** sit left of it (12/600), so state is never colour alone. |
| Disclosure | `More appearance`, 40 tall, chevron turns 90 deg. Expanded content fades in; the list below does not slide. |
| Action row | 56 tall, radius = `cr`, chip fill, 1 px line, label 14/500, helper 12, chevron 16 in text-2. |
| Footer buttons | two equal buttons, 40 tall, chip fill, label 13/500; pinned below the scroll area with a 1 px top line. |

Radius follows the look: panel `r` (26 / 22 / 18 / 14 / 10), controls `min(cr,12)`. Terminal keeps its tighter radii and mono face; the mock draws a scanline overlay for Terminal only.

## 6. Size, scale, clipping

- Panel width **360 logical**, fixed. The window is sized once to the work area, so 100 to 175% scaling only changes the logical height available.
- Panel max height = **work-area height − 64**. Header + tab row + footer = **154** (measured in the mock), pinned. Only the body scrolls. At least 120 px of body must remain; if the work area is smaller than 154 + 120 + 64 = 338 logical, the panel keeps the 338 minimum and the panel itself scrolls (needs a build to confirm the fit logic).
- Natural body height (mock, measured): Appearance 713 total / **918 with More appearance open**, Behaviour 552, Widgets 282 (308 with Widgets on), About 382.
- Body space on a 1366 x 768 display: 100% → 704 max, 550 body; 125% (614 logical) → 396; 150% (512) → 294; **175% (439) → 221**. Only Appearance scrolls at 100%. At 175% Appearance, Behaviour and About scroll; Widgets fits. Scroll is never hidden behind the footer (see `shots/appearance-dawn-175.png`).
- A bottom fade (24 px, baked gradient to the panel colour, opacity only) signals more content; hide it at the end (same pattern as the About card in `../v3/about-v011-strings.md`). Not drawn in the mock.
- Labels wrap, never clip: helper text wraps to two lines at most in English; rows grow. No fixed row heights above the minimums.

## 7. Motion

- Tab change: the new pane fades in (opacity) and moves 4 px up (transform), 160 ms, ease-out `(.16, 1, .3, 1)`.
- Switch knob: transform only, 140 ms. Disclosure chevron: transform only, 140 ms.
- Hover/press: instant fill change (no animated paint).
- Nothing animates blur, shadow or layout. No backdrop blur anywhere; all glass is the baked look gradient (Slint cannot blur a moving layer).
- **Reduced motion**: Tara's own Motion setting applies: Fluid = as above; Calm = opacity only, no 4 px move; Off = no animation at all. If Tara can read the Windows "animation effects" setting, Off is forced when it is off (needs a build; unknown whether the app reads it).

## 8. Contrast (computed, all ten looks)

`contrast.md` composites every pair over the three glass stops of each look. **Result: all pass.** Text 4.5:1, graphics 3:1, worst glass stop.

- Text on glass, helper (text-2, 12 px), inactive tabs (dim), segment and action-row text, look names on selected/hover cells, On/Off words: all 4.5 or more in all ten looks.
- Accent-small ring / tab bar / segment bar vs glass and vs the selected fills: 3.33 or more (Ember is the tight one at 3.33 ring vs selected cell).
- Switch edge and off knob (dim) vs glass: 5.25 or more. On knob vs track: 4.92 or more. On track vs glass: 3.98 or more (Paper lowest).
- Focus ring (text colour): 8 or more everywhere.

**One failure found and fixed:** the ring and bars first used the plain accent; in Ember (`#ff4a2e`) that was 2.81:1 against the selected cell fill. They now use **accent-small** (`acct`, `#ff6a4d` in Ember), which passes in all ten. Use `acct`, not `acc`, for every ring and bar; `acc` stays for the switch track and primary fills.

Not modelled (needs real pixels): the wallpaper bloom behind the glass, Terminal's scanlines, and the look previews' own colours.

## 9. Dev notes

Dev 2 (`app.slint`): the panel shell, tabs, body scroll, pinned footer, disclosure, switch and segment components, the Look grid (5 x 2 of one component, bound to `looks`), sizing rules in section 6. One `Switch` component replaces every Off/On pair; one `Segment` replaces every row of buttons; tokens from the current look (`Look` struct). Suggest: `Tab` state as an enum property, panes as `if` blocks.
Dev 1 (looks): the fields used are `g, rim, hi, t, t2, dim, acc, acct, on, chip, r, cr` from `looks-data.js`, plus two derived per look that I set in the mock: `sel` (selected fill: white at 16% on dark looks, white at 75% on Paper) and `hov` (white at 8%, or the Paper ink at 8%); and `line` (white at 16%, or Paper ink at 22%). Put them in `Look` so the contrast test can cover them. Update the two blurbs named in section 3.

## 10. Honest limits

- Chromium mock, not Slint. Slint has no line-height control and matches fonts by file and weight; text wrapping and exact heights will differ a little.
- The tab row's four labels fit at 13 px in Geist (about 297 of 316 px used). In Terminal's mono face they fit with little room (see `appearance-terminal.png`); a translated or larger-font UI would need the tab row to scroll or wrap. Not handled.
- Widget sub-settings beyond Hide titles are not designed here (I have not seen Dev 2's v0.1.1 list).
- The Window's Windows-scale setting is read by the app; the mock only simulates the resulting logical sizes.
- `../v3/settings-looks.html` is the superseded earlier mock: its "Later version, not in RC2" banner and the "coming later" note are removed, and its PNG is re-shot. It is not the design to build.
