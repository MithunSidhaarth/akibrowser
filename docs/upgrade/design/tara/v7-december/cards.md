# Cards S/M/L in the December style (piece 2)

Mock: `cards.html?look=<id>&view=sizes|empty` (plain HTML, not Slint; rim, glass and 3D numerals are approximations). Shots: `shots/cards-{ember,paper,harbor}-sizes.png`, `cards-ember-empty.png`. Look values: `looks-on-T.md`. Unbuilt.

Style kept from December: near-black glass (`T.body`), lit rim, top-left glint, `~/name` head (mono 13/500, accent superscript count), Anton 3D numerals (metal gradient fill + stacked `accent.darker` shadow), JetBrains Mono 400/500, 22 px side padding, 16 px head top. Corners = `T.radius`.

## Sizes (logical px at zoom 1; M = December's own base size)

| Card | S | M | L | What each adds |
|---|---|---|---|---|
| clock | 220x124 | 372x210 | 460x250 | S time + "% gone"; M date, bar with ticks; L year, seconds, "week 1 · day 2 of 365" |
| calendar | 220x124 | 300x300 | 372x372 | S one week strip; M month grid + prev/next; L week numbers + "today" line |
| screen time | 220x140 | 300x354 | 372x424 | S total; M 7 day bars + top 2 apps + Clear; L yesterday + top 3 apps |
| claude usage | 220x124 | 300x196 | 372x250 | S two rings (5h, week); M two bars + reset times; L used/left text, "updated", "read only" |
| favorites | 196x126 (2 cols) | 372x222 (4x2) | 460x318 (5x3) | 88 px per column, 96 per row, h = 126 + (rows-1) x 96 (December used 104 + 8; this removes the dead space under the last row) |
| most used | 220x192 (3 rows) | 372x284 (5) | 460x422 (8) | 46 px rows; L adds a count bar |
| now playing | 220x100 | 300x140 | 372x220 | S title+artist; M art, progress; L big art, album, source, prev/play/next |
| day arc | 220x130 | 300x180 | 372x258 | S arc + times; M labels; L city, sunrise/sunset, daylight left bar |

Claude usage is read-only: no account switcher, no email, no buttons. No plan name (the reader does not have one); L ends with "read only".

## Empty and off states (same footprints, text centred under the head)

- **Screen time off:** "Screen time is off." S; M/L add "It counts the time each app has focus, on this PC only." plus a primary **Turn on** button (accent metal, `on-accent` label).
- **Screen time on, no data:** `0m` numeral, "No data yet." (+ "Your top apps show up here." M/L), **turn off** link top right. The **clear** link (M/L, top right) appears once there is data; it needs a confirm in the app (suggest "Clear" / "Keep" in a small menu).
- **Claude usage:** "No usage yet." S; M/L "No usage to show yet. It appears here once Claude has run on this PC."
- **Favorites:** "Nothing pinned yet. Right-click any app and add it to favorites."
- **Most used:** "Apps you open often show up here."
- **Now playing:** "Nothing playing." M/L add "Start music or a video and it shows here."
- **Day arc:** "Set your city in Settings to see sunrise and sunset."

## Open questions for Dev 2

1. **Day arc needs a location.** Tara has no networking code, so sunrise/sunset must come from a city the user picks (or time zone plus a typed latitude), not a lookup. The mock shows "bengaluru" as a sample only.
2. **Now playing source:** the mock assumes Windows media session info (title, artist, album, position). If it is not readable for some apps, show the S layout only.
3. **Claude usage source** is yours; the mock assumes two limits (5 hour, week) with reset times.
4. Clock S/M/L seconds and the 12-hour option follow the existing `T.clock-*` settings; not redrawn here.
5. Text widths: mono 12 px in a 220 px card fits about 26 characters; long app names truncate with an ellipsis, not wrap.

## Contrast
Text uses `T.ink` / `muted` / `dim` from `looks-on-T.md` (all pass 4.5:1 there). Accent small text (`~/` count, weekend labels) is 3.0+ on every look except Ember on a pure white desktop (2.97, accepted by the CEO). Paper: accent `#a8370a`.
