# Tara: 25 creative seeds + 5 "nobody has done this" interactions

Written for: the Designer (pick 3-4, mock them) and Dev 3 (feasibility). Date: 2026-12-30. Research only.
Branch `research/tara-v3`. Builds on `tara-awwards.md` (budget, palettes, Slint limits there).

Tags: **[V]** verified today. **[D]** memory. **[I]** my proposal. **Ref = unverified** unless marked [V]: I did not open any reference; each gives a search term to find real examples, not a promise they exist. Only verified fact I have: Bruno Simon's portfolio is listed as an Awwwards Site of the Month with Developer Award in early 2026 [V, search result, month unconfirmed] https://bruno-simon.com **[D: URL]**.

**Slint ground rules for the widgets** (from `tara-awwards.md` §4.1 [V docs]): `Rectangle` + `backdrop-blur` (Skia, unverified in 1.19), `spring` easing, `@conic-gradient`, `Path` with `stroke-dash-array/offset`, `transform-rotation/scale`, `colorize`, `letter-spacing`. No shader/Canvas. All widgets: offline, no account, update on event or on reveal, no polling.

**Site ground rules:** plain HTML/CSS/JS, no WebGL, no smooth-scroll library, reduced-motion fallback, "interactive illustration, not the app" label, honest claims only (Tara 0.1, no release yet).

---

## A. 25 seeds

Format: **idea** · *first 5 s* · *nav/scroll model* · *finale* · *widget (Slint)* · ref.

### Sky and instruments

1. **Planetarium dome.** The page is the inside of a dome at dusk; the drawer's icons are stars. · Visitor sees stars; moving the cursor drifts the sky and one constellation "lights" into Tara's app groups. · Scroll = Earth rotating: hours pass (Sky background on the site), icons become constellations of each layout. · Dome dawns into the desktop wallpaper; stars settle into the drawer. · **Sky clock:** real Tara sky arc plus star field, from `sky.rs` [V]. Easy. · Ref (unverified): search "planetarium website star map awwwards".
2. **Telescope cursor.** The cursor is an eyepiece; only a circle of the page is sharp and labelled, the rest is dim. · Hover to discover features as "objects" with catalogue numbers (Library, Shelves…). · Horizontal drag = slewing across the sky. · Pull back out to the full "desktop sky". · **Lens magnifier** is *not* a widget (needs screen capture), skip; use **catalogue card** widget showing app group counts. · Ref (unverified): "spotlight cursor reveal site".
3. **Star chart / cartography.** The four layouts are four map projections of the same apps. · Pan a chart with app "cities"; hovering a group draws its border. · Navigation = zoom (scale levels: world, region, city). · Zoom to street level: one app, Enter to "open". · **Map of your day:** a compass-style dial showing the part of the day (clock only). Easy. · Ref (unverified): "cartographic interactive site Dribbble".
4. **Ship's bridge.** Instrument panel: telegraph lever, depth gauge, compass. · Pull the engine-order telegraph from "Stop" to "Full ahead" to load the page. · Scroll = sailing; each section a gauge; hash and version as a ship's log. · Lever to "Finished with engines" = download. · **Telegraph widget:** a lever that sets Focus/Break/Away states (local). Medium (drag + `spring`). · Ref (unverified): "ship telegraph UI skeuomorphic".
5. **Cockpit checklist.** Pre-flight checklist you tick to boot the page. · Tick 4 items ("Alt+Space bound", "No browser engine", "No web results", "Idle: nothing") and each lights an annunciator. · Scroll = flight phases. · "Cleared for takeoff" button. · **Annunciator lights:** a row of status lamps (battery low, focus on, mic muted). Easy. · Ref (unverified): "cockpit interface web design".
6. **Swiss station clock.** The hero is the Swiss railway clock; hands are the scroll position. · Red second hand pauses then jumps (the famous "stop at 58 s" behaviour **[D]**). · Scroll rotates the minute hand; each hour = a section. · Clock reaches 12:00, and the dial flips into the desktop. · **Station clock widget** with a ticking (1 Hz) second hand, never 60 fps. Easy. Trademark: don't use SBB's exact design/name **[D]**.
7. **Observatory dome slit.** A slit in a dome opens as you scroll. · Slit = a narrow CSS clip-path reveal. · Scroll widens the slit; features appear in the slice. · Slit fully open = open sky = Tara background. · **Moon-phase widget** computed from the date, offline, easy [D: algorithm is a known short formula].

### Transport and public boards

8. **Departure board.** Split-flap board lists "Layouts / Icon styles / Alt+Space / Download" with platforms and "on time". · Letters flip into place in 1 s; click a row to "board". · Scroll = the board scrolls and rows change status ("Boarding"). · Last row flips to "DESKTOP, GATE 1, NOW". · **Split-flap countdown** (exam/fest days, `transform-scale-y` flips). Medium. · Ref (unverified): "split flap display website".
9. **Metro line map.** The page is a Delhi/Bengaluru-Metro-style line map. · Stations = sections; the train dot moves as you scroll. · Click a station to jump; Tara's four layouts are four lines. · Terminus = "Download". · **Next-class strip** (user-entered timetable, local). Easy. Culturally relevant to BMSCE [I].
10. **Boarding pass / ticket.** One long ticket, perforated. · Visitor "tears" the first stub. · Scroll tears off stubs; each stub holds a feature. · Final stub = hash and download. · **Ticket countdown** (palette D). Easy. See `tara-awwards.md` §4.2 #6.

### Games, machines

11. **Arcade cabinet.** CRT with attract mode "PRESS ALT+SPACE". · Visitor presses the real key; the cabinet boots the demo drawer. · Joystick (arrow keys) navigates the layouts like a menu. · High score = "apps launched" (local, fake). · **Score widget:** "launches today" from Tara's own counts [V `usage_counts`], opt-in. Easy.
12. **Pinball.** Icons are bumpers. · Plunger = hold space; ball ricochets, lighting layout names. · Scroll = tilt between tables (layouts). · Multiball = all four layouts at once. · **Pinball counter** (rolling digits) for "apps launched this week". Medium. Needs a small 2D physics (custom, ~100 lines) **[I]**.
13. **Vending machine.** Grid of glass compartments with coil rows. · Click a code ("B4") and an icon drops. · Navigation = typing codes; the keypad is the nav menu. · Coin slot = Download; item drops to a tray. · **Quick-launch coil**: 6 favourites in a vending grid. Easy: Library layout already does favourites [V README L28].
14. **Slot/claw machine.** Claw grabs a window and drops it away. · Click-hold; claw grabs a window from the desktop; release drops it off-screen to reveal the drawer. · This is the "drag-a-window-away" hero as a toy. · Finale: prize chute delivers the download tile. · Widget: none (fun, site only).

### Audio, print, rituals

15. **Cassette / tape deck.** Hero is a tape deck; cassette label reads "Tara · Side A". · Press PLAY and a spool turns; the sections are tracks. · Scroll = tape position; fast-forward on drag. · Eject pops the download. · **Now-playing as cassette**, reels spin only while playing. Medium (`transform-rotation`, stop when hidden). · Ref (unverified): "cassette tape UI skeuomorphic".
16. **Mixtape J-card.** Visitor writes a mixtape "tracklist" of five apps; page prints a J-card (the paper insert). · Typewriter effect; drag to reorder. · Single-screen app with a printable result. · Download the card as a PNG (client-side canvas, no upload). · **Playlist-of-apps widget** (your five most-used apps as a tracklist). Easy.
17. **Letterpress.** Type is pressed into paper; every headline "punches" in. · Hover leaves an impression (CSS inset text-shadow). · Scroll = turning paper sheets (CSS sticky). · Final sheet: foil-stamped "Get Tara". · **Letterpress card widget:** quote/note with deboss look (`drop-shadow` inner). Easy. Palette A or D.
18. **Brutalist zine.** Photocopied, torn, stapled. · Page loads as a zine cover; flip pages by clicking edges. · Horizontal page-turn instead of scroll. · Back cover: barcode that is the SHA-256. · **Zine cut-out clock:** big condensed numerals with halftone fill. Easy. Palette A.
19. **Tarot spread.** Four cards = four layouts. · Click to flip a card; the "reading" explains it ("The Ribbon: everything within reach"). · Choose three cards = pick your layout, icon style, background. · Result card = "your Tara", with a shareable image (client-side). · **Daily card widget** (deterministic from the date, offline, no randomness needed). Easy. Light-hearted; keep copy factual.
20. **Seance / Ouija.** A planchette spells "ALT SPACE" to summon the drawer. · Drag the planchette; letters light. · Nav = spelling words (Search, Layouts). · Finale: the drawer rises through the "table". · Widget: none; a **Search spotlight** teaser only.

### Hardware aesthetics

21. **Teenage-Engineering-style rack.** Grid of orange-on-grey modules (OLED, knobs, 16 buttons). · Press buttons to trigger different layout "patterns". · Scroll = patching cables between modules (SVG `Path`). · Finale: all knobs turn to 12 o'clock = "ready". · **OLED status** (pixel font). Easy. Ref (unverified): "Teenage Engineering website OP-1 interface".
22. **Nothing-OS dot matrix.** Everything is dots: headline, scroll indicator, loader. · A dot grid draws "Tara" in 1 s. · Scroll = dot grid morphs shape to shape (canvas 2D, small). · Dots resolve into the real icon grid. · **Dot-matrix day progress.** Easy. Don't copy Nothing's font/marks **[D]**.
23. **Dieter Rams shelf.** A white wall with Braun-like objects. · Click a radio dial to switch the "theme" (sky time). · Scroll = pan along the shelf. · Finale: all objects power down; the drawer remains. · **Rams dial** (battery/volume). Medium. Ref (unverified): "Dieter Rams inspired UI".
24. **Mission control / oscilloscope.** Dark room, green trace. · A trace draws "Tara"; clicking a trace cycles themes. · Scroll scrubs a timeline of "launch". · T-0 = download. · **Scope widget** is out (continuous redraw); use a **static waveform** of the day's launches. Easy.
25. **Wayfinding / airport signage.** Yellow-on-black signs with pictograms point to features. · Hover a sign: arrows animate. · Nav = following arrows. · Gate = Download. · **Signage widget:** "Where next?" shows your next calendar `.ics` item as a sign. Medium.

---

## B. Five "nobody has done this" interactions for a desktop-launcher site

Nobody-has-done-this is my belief from not seeing them **[I]**, not a proven claim; do not say "first" on the site.

1. **The page *is* a launcher.** Real Alt+Space (with a visible button) opens a search overlay on the *site itself*: type "download", "layouts", "privacy" and Enter jumps there. Search ranking reuses Tara's own rules (initials, ordered letters) ported from `search.rs` [V 118 lines]. The site demonstrates the product by being navigated with it.
2. **Drag a window to find the product.** The hero's "window" (the site's content) can be dragged away like a real app window, uncovering the drawer on the wallpaper beneath. If the visitor never drags, it slides off at 6 s.
3. **Cursor as a light, not a telescope.** A soft spotlight reveals which icon style (Glass / Frost / Mono) each icon would use as it passes: one cursor, three renders, no toggle.
4. **Time-of-day scroll that follows the visitor's own clock.** The site opens in the sky for their actual local hour (clock only, no location, no request), and scroll fast-forwards the day. The scroll bar is a sun arc.
5. **Window-focus honesty meter.** When the visitor switches to another browser tab, the page freezes all animation (Page Visibility API) and the tab title becomes "Tara: nothing running"; return resumes it. The site *shows* the "nothing runs while hidden" promise.

---

## C. Which to mock first (my pick) [I]

| Rank | Seed | Why |
|---|---|---|
| 1 | **#8 Departure board** + B1 (page is a launcher) | Instantly readable, cheap, highly tangible, culturally familiar |
| 2 | **#11 Arcade + real Alt+Space** | Makes the one real feature playable |
| 3 | **#22 Dot matrix** or **#21 TE rack** | Most distinctive look, matches the CEO's board |
| 4 | **#10 Ticket** (finale) | Doubles as the honest download card |

Avoid: #20 (gimmick), #12 (physics cost), #2 telescope magnifier widget (needs screen capture).

## D. What I did not verify

- Every reference except Bruno Simon's listing; links are search terms.
- Browser support for Page Visibility, View Transitions, clip-path on target browsers **[D]**.
- Slint `backdrop-blur` in 1.19.x; none of the widgets has been built.
- Trademark/licence questions (SBB clock, Nothing, Teenage Engineering, Braun) are **[D]**: do not use their names, logos or exact marks.
