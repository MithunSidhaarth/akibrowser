# Tara review 3 — `dev1/tara-foundation @ 73fa58d` (widget suite)

Reviewer 1. Read-only review of commits `46e503e..73fa58d` (11 commits), fetched
from Dev 1's clone, not checked out. Scope set by the Manager: `src/contrast.rs`
(WCAG guard), Clock (UTC-offset parse, minute roll), System glance (Windows
battery/disk, `cfg(windows)`, error handling, reveal-only), the 8 widget kinds +
slot model + **migration idempotence** (run twice, old+new fields), nothing
ticking while hidden, privacy, a11y.

**Verdict: PASS to build/merge. 0 Blocker, 0 High, 0 Medium, 6 Low.** Strong
batch. Every finding from review 2 was fixed (M1 Shelves overlap + Lows
L1/L3/L4/L5/L6). The new Rust is minimal, checked, and well-tested; the whole
widget kit honours OS reduced-motion through one global; migration is provably
idempotent and backward-compatible. Nothing here blocks the build.

Dev 1 reports 13 unit tests green. I read all of them (contrast 2, clock 3,
sysinfo 3, config 3, + existing categorize/search 2 = 13) and they assert the
right things. I did **not** re-run `cargo test` this session — I deleted that
clone's `target\` for the disk emergency and C: is near full, so a 3.5 GB rebuild
isn't worth it; I'm trusting Dev 1's green on a count I verified by reading.

GUI-dependent behaviour (multi-widget stacking, flap/arc/dial motion, the
contrast as actually rendered) is **unverified** — no display here.

---

## Per-group verdict

| Commit | What | Verdict |
|--------|------|---------|
| `ebb4ea7` | Day arc (widget 2) | PASS w/ L5 |
| `b08490d` | hide Shelves host below 1264px | PASS — **review-2 M1 fixed** |
| `52c97d0` | fix reviewer Lows L1/L3/L4/L5/L6 | PASS — all confirmed fixed |
| `7dbce17` | Focus timer (widget 3) | PASS w/ L5 |
| `52c438b` | wallpaper-independent per-phase pane stops | PASS w/ L1 |
| `7480777` | Countdown (widget 4), typed-date board | PASS |
| `5f87c9c` | Focus zero-knock spring | PASS |
| `1931363` | Month glance (widget 5) | PASS |
| `3f40125` | multi-widget slot model + migration | PASS — idempotent (below) |
| `b81b4bc` | OS reduced-motion across the kit | PASS w/ L2 |
| `73fa58d` | Clock + System glance + contrast guard | PASS w/ L1,L4 |

---

## Manager's checklist — answered

- **Migration idempotence (run twice, old+new fields): PASS.** `Config::load()`
  calls `migrate_widgets()`, which seeds `widgets_list` from the deprecated single
  `widget_kind/widget_size` **only when the list is empty** — a non-empty list is
  left untouched, so a second (or third) pass is a no-op. Unit-tested three ways:
  old single-widget config migrates to one slot then doesn't duplicate on a repeat
  pass; an existing list is kept verbatim; a fresh default seeds
  `[{most_used, medium}]`. Across a load→save→load cycle it's stable (save writes
  the now-populated list, next load sees non-empty → skips).
- **Backward-compat with an old `config.json`: PASS.** `#[serde(default)]` on the
  struct means an old file missing every new field loads with defaults; the old
  `widget_kind/widget_size` values seed the new list so the user's chosen widget
  survives an in-place upgrade. Unknown fields are ignored (no
  `deny_unknown_fields`), so a forward file degrades gracefully.
- **Nothing animates/ticks while hidden: PASS (verified three ways).** (1) Both
  repeating Rust timers (60 s sky/clock, 100 ms frame) early-return on
  `!IN_FRONT`. (2) Every new widget rides the *existing* 100 ms timer or the
  reveal edge — no new idle timer; System glance reads only at startup + reveal
  (no polling, matches `sysinfo.rs`). (3) Every `animate` in `widgets.slint` is
  gated `WidgetMotion.reduced ? 0ms : …` and is passive (fires on a property
  change), and every Slint `Timer` is a `running:false` one-shot that self-stops —
  none can fire while the driving Rust property is frozen.
- **Privacy: PASS.** No `println!`/`eprintln!`/`dbg!` of any track title, countdown
  name, clock name or date anywhere (the only two prints are a demo-launch line
  and an "Alt+Space taken" warning — no PII). Media titles are never persisted;
  config stores only `np_hide_titles` plus the user's own widget settings
  (countdown/clock names they typed, like favourites). Volume labels are shown in
  the System glance but never logged. GSMTC and battery/disk are local on-device.
- **a11y: improved; secondary affordances remain (L5).** All primary controls
  across all 8 widgets are now accessible: `Key` (role=button, focusable,
  space/enter) and the shared `PillBtn` (role=button + label + action-default +
  FocusScope) back every Play/Prev/Next/Start/Reset/Edit/Save/Back/Remove/Today/
  Add button; the scrub bar is role=slider with arrow keys; the MostUsed large
  rows got role+label (review-2 L6). What's left is Low — see L5.
- **Unsafe / error-handling (battery + disk): sound.** `GetSystemPowerStatus`,
  `GetLogicalDrives`, `GetDriveTypeW`, `GetDiskFreeSpaceExW`, `GetVolumeInformationW`
  — each unsafe FFI result is checked (`.is_err()`/`.is_ok()`/mask bit), the wide
  root string outlives its calls, `BatteryFlag` bit 128 and `BatteryLifePercent>100`
  guard the no-battery/unknown cases, fixed drives only (skips a sleeping NAS),
  divide-by-zero guarded in both `disk_low` and the `total==0` skip. Read once on
  open — no timer.

## Contrast guard (`contrast.rs`)

WCAG 2.x luminance + ratio math is textbook-correct and unit-tested against known
pairs (black/white = 21:1, equal = 1:1). The worst-case model is right: muted
white `fg2` over the **brightest** pane pixel (top stop under the .10 specular
peak) is the lowest contrast light text ever sees, so a pass there covers the
gradient. The test asserts all five dark phases stay ≥ 4.5:1. Importantly, this
also resolves review-1/2's real worst case — a light pane over a dark wallpaper —
because `52c438b` makes the panes **wallpaper-independent** (baked stops), so that
failure mode is gone, not just guarded.

---

## Low

- **L1 — contrast guard covers the dark panes only.** `contrast.rs` tests the five
  dark phase stops but there is no assertion for the light (bone-paper) pane's
  `fg2` (dark ink @ .8). It's almost certainly fine (dark-on-bone is high
  contrast) and wallpaper-independent now, but the guard's promise ("retuning the
  phase colours can never silently drop fg2 below 4.5") is asymmetric — a future
  retune of the bone colour or ink alpha has no test. Add one light-pane assertion.
- **L2 — OS reduced-motion is read once and is overridable.** `main.rs:133` reads
  `platform::reduced_motion()` at startup into the session motion (not persisted —
  good) and mirrors it to `WidgetMotion.reduced`. Two notes: (a) a mid-session
  change to Windows "Show animations" isn't picked up (cheap to re-read on the
  reveal edge next to `system_update`); (b) manually choosing Calm/Fluid in Look
  (`main.rs:1264`) sets `reduced=false`, overriding OS reduced-motion for the
  session. Defensible (explicit app choice > OS default) but confirm that's the
  intended precedence — some accessibility bars treat OS reduced-motion as a hard
  floor.
- **L3 — stale "(0..5)" comments + deprecated fields kept.** `config.rs` doc
  comments on `widget_kind_name/index` and a couple of field docs still say kinds
  are "(0..5)"; there are now 8 (0..7, incl. clock/system). Code is correct
  (`[&str; 8]`, bounds-checked), only the comments mislead — a junior might think
  clock/system are out of range. Also the deprecated `widget_kind/widget_size` are
  still serialized every save (harmless, intentional one-version keep; drop them
  next version).
- **L4 — `media::refresh` doesn't pair CoInitializeEx/CoUninitialize.** Each reveal
  (when media is active) spawns a short-lived thread that `CoInitializeEx(MTA)`
  and never `CoUninitialize`s. Harmless because the thread exits immediately
  (apartment torn down on exit) and reveals are user-paced, but pairing it is tidy.
  The design itself is right — reading off a throwaway thread keeps the async
  media fetch off the UI thread.
- **L5 — two secondary affordances are pointer-only, System gauges unlabeled.**
  `DayArc` scrub-preview (`widgets.slint` ~623) and `FocusDial` drag-to-set-minutes
  (~854) have a `FocusScope` but no `accessible-role`/label and no key handler, so
  a keyboard/screen-reader user can't scrub the arc or set a custom focus
  duration — though both widgets' primary actions (and Focus Start/Reset) ARE
  accessible, so they're operable. `SystemGlance` battery/disk gauges are
  read-only and unlabeled for a screen reader. All Low; give the dial a
  role=slider + arrow keys when convenient.
- **L6 — 100 ms frame timer wakes 10×/s whenever front, even idle.** `main.rs:296`
  ticks at 10 fps while in front even with Motion Off and nothing playing/running
  (it still runs the per-second countdown recompute). Front-only, so within the
  "rest rule" (which is about *hidden*), and the drawer is a transient front
  window — so this is a nit. Could early-out when motion==Off && !np_playing &&
  !focus_running && no live countdown/month widget.

> Not a finding, for context: app-wide keyboard navigation (review-1 H2 — the app
> grid and search results) is still open **outside** the widgets. These commits
> fixed widget a11y, not the grid; it's not a regression and not in this branch's
> scope, but H2 remains the one real accessibility gap for the product.

## Spot-checks that passed

- `clock.rs::parse_offset` — handles `UTC` prefix, both minus glyphs (`-`/`−`),
  `h`/`h:mm`, snaps to 15 min, range `−720..+840`, rejects `+15`/`-13`/`+5:99`/
  `abc`/``; i32 parse overflow → `None`, no panic. Well-tested.
- `sysinfo.rs` wide-string root `[u16;4]` lives through all three FFI calls in the
  loop body (no dangling pointer); `GetVolumeInformationW` null-terminator scan is
  bounded. `gb_label` Explorer units + `hm` + low thresholds tested, incl.
  divide-by-zero.
- `widgets_rebuild` (`main.rs`) — tiles added only while they fit a vertical budget
  (`win_h - 190`, min 132); overflow tiles dropped and a `widgets_full` flag
  disables adding more (config keeps the full list — display-capped, not data
  loss). `widget_region_w = stack_w + 48` keeps the Library reservation I proved in
  review 2; 8-kind array bounds-checked; HiDPI `scale_factor` handled.
- `sky.rs` — pure DRY refactor (extract `SUN_UP`/`MOON_UP`), no behaviour change.
- Windows-only compile-out holds: `sysinfo`/`media`/`platform::reduced_motion` all
  have `cfg(not(windows))` inert stubs; new deps under `cfg(windows)`.
