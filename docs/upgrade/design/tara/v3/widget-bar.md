# Tara widgets: the agreed bar (roundtable, draft 1)

Chair: Master Designer. Inputs: Researcher (references, remembered not verified), Dev 3 (motion), Dev 1 (Slint 1.19.1, source-verified). **Reviewer 1's critique has not arrived**; its votes are pending. Not CEO-approved.

## Decisions

| # | Decision | Who argued | Status |
|---|---|---|---|
| 1 | **Material (Manager merge): the PANE is baked glass; the OBJECTS on it (record, split-flap, dial, ticket, keys) are matte hardware.** Baked glass for every widget; Real backdrop-blur is optional and only on a static widget over the static Wallpaper. Any animating widget (spinning record, digit roll, breathing halo) uses the baked pane. | Dev 1: re-blur every frame is the cost. Researcher: matte objects, avoid unverified blur. Designer: CEO asked for glass, so keep the look and bake it. | Proposed. Researcher's pure "matte objects" vote differs: pending the vote of five. |
| 2 | **One motion system, three tokens:** press 160-220 ms (small overshoot), settle ~420-550 ms, ambient linear. Digit columns never overshoot. | Dev 3, Designer | Agreed by 2; kit.css has it. |
| 3 | **Direct manipulation:** 1:1 while the pointer is down, spring only on release. | Dev 3 | Agreed by 2. Slint `animate` does not carry velocity, so on interrupt restart cleanly. |
| 4 | **The sun is shared.** Day arc and every widget's shadow/rim angle read Tara's `sky.rs`. No second arc maths. | Researcher, Dev 1 | Agreed by 3. |
| 5 | **One datum collapsed (S), detail on demand (M/L).** Fewer elements. | Researcher | Agreed by 2. |
| 6 | **Nothing moves idle.** Spin only while playing; every loop pauses when the drawer is not in front; reduced motion honoured. | Dev 1, Researcher | Agreed by 3. |
| 7 | **Web-only effects are labelled.** soft-light grain, inset shadows, repeating gradients, clip-path, color-mix, tabular-nums, variable font axes do not exist in Slint. Pre-bake: grain PNG, groove PNG, 9-slice shadow, static condensed TTF. | Dev 1, Dev 3 | Agreed by 3. |
| 8 | **A11y is a feature:** slider role + arrow keys on scrubbers, focusable controls. | Dev 1 | Agreed by 2. |
| 9 | **Sizes: S 132² / M 392×168 / L 392×360** (Manager decision, Dev 1 changes host constants). | Dev 1 | Settled by Manager. |

## Bugs to fix in the old mocks (Dev 3, Designer confirmed in code)
Record slide transition never runs (spin owns transform); digit roll runs backwards at 59→00; sun lags finger; halo claimed but not built; skip rebuilds the tile; progress steps once a second; scrubbers not focusable.

## Cut
Grain on Sky; per-widget bezier curves; the "Golden hour" caps label and "Local clock" line on Day arc (clutter); the mountain silhouette as the only demo wallpaper (use real Wallpaper in the desktop page).

## Next
Redo Now playing and Day arc on kit.css at the agreed size, with three rejected compositions shown; then Focus, Countdown, Month, Most used, Clock, System glance; then a desktop page.
