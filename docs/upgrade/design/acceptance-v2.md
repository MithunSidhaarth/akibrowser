# Aki v2 — visual acceptance checklist

Run this on the real installed build. One pass = ship-ready for look; a fail is a
numbered gap back to the owning dev. Judge against the tokens, not taste.

**Reference tokens.** Durations 80 / 140 / 220 / 360 ms. Enter/move/settle
`cubic-bezier(.16,1,.3,1)`; exit `cubic-bezier(.7,0,.84,0)`. Spring 380 ms for
tabs/pills only. Animate transform/opacity only. **Dawn is an accent, never a
fill.** Default accent **Violet #8d7bff**. Contrast floors: text 4.5:1, UI state
(selected tab) 3:1, accents clamped to AA.

Capture at 100% text, 1366 and 1920 wide, unless a row says otherwise. For each
row: **Capture → Pass → Fail.**

---

## 1. Startup + first run
- **Capture:** first launch on a clean profile; the window at 1.5 s and settled.
- **Pass:** opens to the Quiet start page; nothing reads "edited"; no error toast;
  the Dawn launch mark plays once then is gone (no idle motion after).
- **Fail:** a half-painted frame, a stuck splash, "edited: N" on a fresh profile,
  or anything still moving at rest. *(First-run 3-question card is v2.1, not here.)*

## 2. Sidebar — OS light and dark
- **Capture:** the sidebar on a default space (Job), once in OS light, once in OS dark.
- **Pass:** the sidebar is **paper** in light and **graphite** in dark, with only a
  whisper of the space hue (~7%). Dark default surfaces: Job `#251c28`, Work
  `#271f23`, Home `#1f1c2c`; label/icon ≥ 12:1. The space colour shows as the dot
  and the selected edge, not as a fill.
- **Fail:** a saturated pink/coloured sidebar; a **light sidebar on a dark OS**;
  text under 4.5:1 on the tint. *(This is P1 — the main "amazing" gate.)*

## 3. Selected-tab state
- **Capture:** one tab selected, in light and dark, on the most saturated default space.
- **Pass:** the selected tab carries a clear bar — **ink in light, light in dark**
  (the contrasting end of the surface), ≥ 3:1 against the sidebar; a subtle surface
  fill for grouping is fine.
- **Fail:** a pale pill with no visible edge (≈1:1), or a Dawn-coloured bar that
  drops below 3:1 on a coloured sidebar.

## 4. Start themes — all 4, light and dark
- **Capture:** each shipped start theme, OS light and OS dark.
- **Pass:** every theme **follows the OS scheme** (light content in light, dark in
  dark); chrome and page tone agree; empty space reads as one calm line, not three
  stacked zeros; the layout fills the window, no dead lower half.
- **Fail:** a dark hero beside light chrome (or vice-versa); a blank cream/black
  canvas; "0 open / 0 resting / 0 playing" count-theatre; a big empty bottom band.

## 5. Settings
- **Capture:** Settings landing (Account and sync) and the "Make default" card.
- **Pass:** the **Aki mark** in the header; the "Make default" card uses Aki art;
  **no Firefox fox, no Mozilla wordmark** anywhere; the "managed by your
  organization" banner is present only because the QA profile sets a policy (OK).
- **Fail:** any Firefox fox or Mozilla logo/trademark; a card that still reads as
  stock Firefox branding.

## 6. Private window
- **Capture:** a private window with the intro card showing.
- **Pass:** **dark** sidebar with the violet top line; accent is violet, not coral;
  the intro copy is the short line ("Private tabs are forgotten when you close
  them.") and fits without wrapping to ~10 lines.
- **Fail:** a pink/light private sidebar; a ten-line wrapped card; coral accent.

## 7. Customization pane (Settings → Appearance)
- **Capture:** the Appearance pane, light and dark; then click High contrast.
- **Pass:** Look / Layout / Window / Text groups, 9 dials; **Violet** selected by
  default with nothing marked "edited" on a fresh profile; every accent swatch
  reachable by keyboard (arrow keys); segments and Reset ≥ 32 px; Reset text is a
  readable accent token (**not** the OS AccentColor). High contrast keeps the OS
  scheme and uses the **Ink** accent (`#16131c`/18.4:1 light, `#f0edf5`/15.6:1 dark).
- **Fail:** "edited: 3" on first run; an unreachable swatch; a 28 px segment; Reset
  text that fails 4.5:1; High contrast flipping a dark user to light.

## 8. The rail — open and closed + the step-back (frame strip)
- **Capture:** a **frame strip** (≈ every 2–3 frames) of the sidebar opening and
  closing over a text-heavy page. v2.0 ships narrow↔wide (56 ↔ 236, right edge fixed).
- **Pass:** the page's **right edge never moves**; it slides and narrows together;
  **no text rewrap is visible mid-slide** — the reflow shows once, as a short
  dissolve at the end; open ≈ 360 ms, close ≈ 220 ms; **no discontinuous frame** at
  the start or the end (last frame = the settled layout); reduced-motion = instant,
  no slide.
- **Fail:** the right edge jumps; text rewrapping frame-by-frame during the slide; a
  visible snap at commit; a timer that runs when idle. *(Judge against Step Aside in
  features/v2-rail.html.)*

## 9. Dawn load line
- **Capture:** load a page; watch the top edge of the content card.
- **Pass:** a 2 px Dawn line draws across the top while loading, then fades; **gone
  at rest** (no idle shimmer). Reduced-motion = a 220 ms fade, no sweep.
- **Fail:** a line that lingers, loops, or pulses when nothing is loading.

## 10. Android (screen list)
- **Capture:** home / new tab, the tab tray, a private tab, settings, and a
  content page with ads.
- **Pass:** layouts fit the screen with no clipped controls or overlap; uBlock
  Origin is active and ad slots are blocked on a test page; the + / Done targets are
  ≥ 48 dp; private copy matches desktop.
- **Fail:** clipped or overlapping chrome; ads showing through; a sub-48 dp target.

---

### How to report a fail
Number it, name the screen and the owner, and attach the capture: e.g.
"3. Selected tab, dark — pale pill ≈1.2:1, no edge bar (Dev 3)." Send the list to
the Manager; the Designer grades the rail strip (item 8) against Step Aside.
