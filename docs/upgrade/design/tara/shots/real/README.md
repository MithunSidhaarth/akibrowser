# Real-window Tara shots — 5-widget Library scene (Dev 3)

Captured from the **real build** (Dev 1 tip `af9a8fc`, "material: unify widgets +
folders on one FrostPane"), not the mockups. PrintWindow-by-PID of Tara's own
window, 2560×1600, sky background, Now-playing titles blanked.

Config: Library layout, 5 default widgets (Now playing M, Day arc M, Focus S,
Countdown S, Most used S), `motion=calm`. Phase forced with `TARA_HOUR`
(dawn=7, day=13, dusk=18.5, night=23).

| file | phase | TARA_HOUR |
|------|-------|-----------|
| real-lib-dawn.png  | dawn  | 7    |
| real-lib-day.png   | day   | 13   |
| real-lib-dusk.png  | dusk  | 18.5 |
| real-lib-night.png | night | 23   |

All 5 widgets fit with no overflow/scroll; the clock colon renders ("13:00").

## Widget-vs-folder darkness (reconciled with the Designer's measurement)

Mean Rec.601 luma (0–255) of a clean pane interior, away from text/icons —
folder tile (Creative) vs widget pane (Day arc band):

| phase | folder | widget | widget − folder |
|-------|-------:|-------:|----------------:|
| dawn  | 49.3 | 60.2 | **+10.9** |
| day   | 45.3 | 52.6 | **+7.3**  |
| dusk  | 39.1 | 46.2 | **+7.1**  |
| night | 18.9 | 24.2 | **+5.3**  |

**Verdict: widgets read slightly LIGHTER than folders, by ~+5 to +11 luma** —
agrees with the Designer's +3 to +10. (The Day-arc band carries a faint dotted
track, so the true material delta is a touch smaller.) Both surfaces are now the
**same `FrostPane`** (`app.slint:181 component Frost inherits FrostPane`), so the
residual is position-dependent sky-glow through the shared frost + the panes' own
light elements, not two materials. The old "widgets darker" note was the
pre-`af9a8fc` build (opaque navy slabs) — superseded.

## Bug baseline — three Designer-reported bugs, all PRESENT at af9a8fc

Verify these are gone after Dev 1's fix by re-running `shoot-phases.ps1` and
re-checking the crops:

- [ ] **Now playing** — time shows "00 00" (space, no colon; should be "00:00")
      AND a stray dot renders below the controls. Both visible in every phase.
- [ ] **Most used (S)** — the 4 icons crowd the pane; the bottom row sits on the
      pane's bottom edge (overflow).
- [ ] **Day arc** — the "05" axis label hugs/clips the pane's LEFT edge (outside
      the safe area). "17" sits at the right edge but inside.

## Light mode — NOT available at af9a8fc

No light-mode switch and no config field exists. `PANE_LIGHT` is a constant
guarded only by a contrast test (`contrast.rs:27`); `widgets.slint` marks the
light pane a **v1 no-op** that lands with the themes (item D). So light mode
can't be shot or seeded yet. Ember/Terminal looks likewise aren't built yet —
I'll shoot all three the moment Dev 1 lands them.

Harness: `work/tara-site/qa/real/shoot-phases.ps1` +
`measure-darkness.ps1`.
