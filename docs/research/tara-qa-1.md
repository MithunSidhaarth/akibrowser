# Tara — desktop QA checklist, first real run

Reviewer 1. For the first run of a real `tara.exe` on the CEO's Windows desktop.
Grouped so the Manager can screenshot each cell and I can compare shots against
the Designer's mockups + this list. Everything here is checkable by eye or with
Task Manager — no code access needed on the test machine.

**How to drive it:** build `cargo run --release`, then in Look (the gear) toggle
Widgets On and walk the matrix. Reveal/hide is Alt+Space. Change layout in Look
(Library / Shelves / Monolith / Ribbon), background (Sky / Wallpaper / Live), and
Motion (Fluid / Calm / Off). The sky phase follows the clock — to force a phase
without waiting, temporarily change the Windows clock (dawn ≈ 05:00, day ≈ 12:00,
dusk ≈ 18:00, night ≈ 23:00) OR use the mockups for the phase look and only spot
-check one or two live.

Legend: ✅ pass / ⚠️ note / ❌ fail. Fill one row per screenshot.

---

## A. The matrix — widget × size × layout × phase × light/dark

8 widget kinds: **most_used, now_playing, day_arc, focus, countdown, month, clock,
system**. 3 sizes: **S** 132×132, **M** 392×168, **L** 392×360. Full cross is huge,
so test the **high-risk cells**, not all 8×3×4×5×2:

**Per widget, at each of S/M/L** (where the widget offers that size):
- [ ] No clipping — title, numerals, labels, icons fully inside the pane; nothing cut at the rounded corners.
- [ ] No overlap — widget doesn't touch the app grid, the search bar, group pills, or another widget in the stack.
- [ ] Text legible — the muted secondary text (fg2) is readable, not washed out.
- [ ] Motion sane — record spin / flap roll / arc dot / focus dial move smoothly, no jump or flicker; settle, no perpetual motion.

**Layout placement (do each widget once per layout):**
- [ ] **Library** — widget sits in the reserved right-hand rail; the app grid shrank to the left and never slides under the widget. Top-aligned with the grid.
- [ ] **Shelves** — widget is centred in the gap between the two columns; **does not overlap either column**. Then **resize the window narrower than ~1264px**: the widget must **disappear** (not overlap) and reappear when widened. (This is the review-2 M1 fix — verify it actually hides.)
- [ ] **Monolith / Ribbon** — the widget host is **absent** (by design, no room). Confirm no stray/clipped widget appears.
- [ ] **Multi-widget stack** (add 2–3 widgets): they stack top→bottom with even gaps; if too many to fit the height, the extra ones are dropped and the picker stops letting you add more (a "full" state) — no overflow off the bottom of the screen.

**Sky phase × light/dark (pane contrast — the known-risk axis):**
Run one text-heavy widget (clock or countdown) in **dark pane** at each phase:
- [ ] Dawn, Day, Dusk, Night, and **Busy** (set background to Wallpaper or Live over a bright image): the secondary text stays readable. The guard proves dark panes ≥ 4.5:1; your eyes are confirming it rendered.
- [ ] **Light pane** (bone-paper) in a light theme over a **dark wallpaper**: dark ink text must stay readable — this was the original failing case; the panes are now wallpaper-independent, so it should hold. **Flag if any phase/background makes fg2 look grey-on-grey.**

---

## B. Keyboard & accessibility path

- [ ] **Tab** reaches every widget's buttons (Play/Prev/Next, Start/Reset, Edit/Save/Back, Today/Add/Remove) — a visible focus ring (cyan #59d0ff) appears.
- [ ] **Space / Enter** activates the focused button (play toggles, Start starts the focus timer, Edit opens the editor).
- [ ] **Arrow keys** move the Now-playing scrub slider.
- [ ] Known gaps (expected, not fails): the Day-arc **scrub preview** and the Focus **drag-to-set-minutes** ring are pointer-only; the System glance gauges are unlabeled. Note if a screen reader is run, but these are logged Lows, not blockers.
- [ ] Known gap (expected): app-grid / search-result keyboard navigation (review-1 H2) — not the widgets. Note its state; still the one real a11y gap.

---

## C. Alt + Space reveal / hide

- [ ] **Desktop mode** (default): Alt+Space brings Tara to the front and focuses the search box; Alt+Space again sends it **behind** all windows (not minimized, not closed).
- [ ] **Overlay mode**: Alt+Space shows Tara; again hides it.
- [ ] If **another app already owns Alt+Space**, Tara prints "Alt+Space is taken … hotkey disabled" to its console and keeps running — confirm it doesn't crash or silently eat the key.
- [ ] On reveal, a widget that changed while hidden (clock minute, now-playing position, countdown, month day-rollover, system battery/disk) **corrects at once** — not stale, not a visible catch-up animation.

## D. Nothing ticks while hidden — the rest rule (measure it)

This is the headline resource claim. Measure, don't assume.

- [ ] Open Task Manager → Details → `tara.exe`. Bring Tara **front**, leave it idle (Sky background, Motion Fluid), watch **CPU over 60 s** — expect a low but non-zero % (10 fps sky/clouds).
- [ ] Alt+Space to send it **behind**. Watch **CPU over 60 s hidden** — expect **~0.0%** (both timers early-return when not in front; the sky, clouds, record spin, countdown, focus and month updates all stop). **If CPU stays up while hidden, that's a ❌ — the IN_FRONT gate isn't working.**
- [ ] Record both numbers: `CPU front ___% / CPU hidden ___%`. Hidden should be a small fraction of front (ideally near zero).
- [ ] **Idle memory**: note the working set (MB) with widgets off, and with the Now-playing + System widgets on. Record `mem off ___ MB / mem widgets ___ MB`. No growth over 5 min hidden (no leak).
- [ ] Now-playing specific: start media in another app, reveal Tara — the record spins only **while playing and front**; pause the media → spin stops; hide Tara → everything stops. Confirm the spin doesn't keep accumulating behind.

## E. Config written atomically

- [ ] Change a few settings (layout, add widgets, set a countdown date, set a clock zone), then quit Tara cleanly. Open `%APPDATA%\Tara\config.json` — it's valid JSON with your settings.
- [ ] During a save there must be no leftover `config.json.tmp` (it's renamed over the real file). If you catch a `.tmp`, note it.
- [ ] **Corruption safety:** with Tara closed, hand-edit `config.json` to invalid JSON (delete a brace), then start Tara. It must start with defaults **and** leave a `config.bad.json` beside it holding your edited file — **your favorites/groups/usage must NOT be silently wiped.** This is the H1 fix; verify the `.bad.json` appears.
- [ ] **Migration:** if you have an old config from a pre-widgets build, confirm your single chosen widget/size still shows after upgrade (it migrates into the new list once, not duplicated).

## F. Reduced motion

- [ ] Windows Settings → Accessibility → Visual effects → **Animation effects OFF**, then start Tara: every widget animation is **instant** (no record spin step, no flap roll, no arc glide, no focus-dial knock, no pane fades) — the kit reads one OS flag. Clouds/sky also freeze.
- [ ] Set Motion to **Off** in Look with OS animations ON: same freeze (in-app control).
- [ ] Note the precedence question (logged L2): with OS reduced-motion ON, if you then pick **Calm/Fluid** in Look, motion comes back for the session. Confirm whether that's the behaviour the CEO wants (OS flag as a hard floor vs. an app override).

---

## G. Honesty spot-checks (the product must not overclaim)

- [ ] The resting/"no polling" claim holds (section D proves it).
- [ ] System glance shows battery % and **fixed-disk** free only — no network/removable drives, no CPU/RAM gauges (Tara reads neither).
- [ ] No web/network widget; Now-playing reads the **local** media session only.
- [ ] "Hide titles" in Look blanks the Now-playing track text (shared-screen privacy).

---

### What I compare against the mockups afterwards
For each screenshot the Manager sends: widget proportions and padding vs
`docs/upgrade/design/tara/v3/*.html`, the pane colour per phase vs the Designer's
stops, type scale (Display/Title/Body/Caption), and that the built product's
strings match the mock (no invented copy). I'll file any drift as Low unless it
breaks a claim or a contrast floor.
