# Tara review 2 — `dev1/tara-foundation` implementation

Reviewer 1. Read-only review of `dev1/tara-foundation @ 46e503e` (fetched, not
checked out). Scope set by the Manager: unsafe/COM/thread-safety in `src/media.rs`,
privacy (titles), handler teardown/leaks, config migration backward-compat,
widget-host layout reservation math (Library rail / Shelves centre), a11y
(role/slider/focus), anything that animates while hidden, Windows-only compile-out.

**Verdict: PASS to build/merge.** 0 Blocker, 0 High, 1 Medium, 7 Low. The three
open items from review 1 (H1 config data-loss, M2 timers behind windows, M3
LICENSE) are all fixed and verified in the diff. The GSMTC bridge is solid. The
one thing I want fixed-or-accepted before it ships is the Shelves widget overlap
(M1 below) — everything else is Low/nits that can land after.

Built + tested on real Windows earlier this session: `cargo test` clean (exit 0,
2 warnings), 2/2 unit tests pass. The GSMTC media path and all Slint motion are
**unverified in a running GUI** (no display here) — flagged where it matters.

---

## Commit groups & per-group verdict

| Commit | What | Verdict |
|--------|------|---------|
| `621727d` | H1 atomic config save + `config.bad.json` | PASS — H1 fixed |
| `6805124` | M2 `IN_FRONT` gate on Sky timers | PASS — M2 fixed |
| `ee798da` | LICENSE (MIT) | PASS — M3 fixed |
| `21aa78b` | widget host + Most-used (no new data) | PASS w/ M1 |
| `bac777b` | widget sizes + reserved Library rail | PASS — rail math proven (below) |
| `eb75d52` | `docs/widget-host-plan.md` | PASS (doc) |
| `3911021` | Now Playing Slint kit | PASS w/ L4–L6 |
| `6c5c8e0` | condensed title font + digit wrap | PASS w/ L7 |
| `46e503e` | GSMTC media bridge (`src/media.rs`) | PASS w/ L1–L3 |

---

## Fixed since review 1 (confirmed in diff)

- **H1 — config data-loss.** `src/config.rs` `load()` now renames a corrupt file
  to `config.bad.json` and returns defaults (no silent wipe); `save()` writes
  `config.json.tmp` then `fs::rename` (atomic replace). Correct.
- **M2 — Sky timers ran behind windows.** `src/main.rs`: the 60s Sky timer and the
  100ms frame timer both early-return on `!IN_FRONT`; on the reveal edge
  (`was_front` flips) the sky is refreshed once. `Theme.front` mirrors `IN_FRONT`
  for the UI. Correct — no CPU burned while hidden.
- **M3 — no LICENSE vs MIT `Cargo.toml`.** `LICENSE` added (MIT, "Copyright (c)
  2026 Mithun Sidhaarth A M"). Resolved.

---

## Medium

### M1 — Shelves widget has no width guard; overlaps the columns on a narrow window
`ui/app.slint` (widget host, `shown: root.idle && root.layout == 1`)

The **Library** rail is proven safe (see reservation math below) — the grid is
shrunk by `widget-region-w` so the rail is reserved free space. The **Shelves**
host is not: it is centred on the whole window (`x: (root.width - widget-w) / 2`)
in the gap between the two 400px columns, and **nothing shrinks or offsets the
columns**. It only clears both columns when the window is ~1264px+; the code
comment says so and points to `docs/widget-host-plan.md` for a "fall back to a
one-line pill" on narrow windows — **but that fallback is not implemented.**

Failure scenario: user on Shelves layout, widget on (medium/large = 392px wide),
resizes the window below ~1264px → the widget overlaps the left/right app
columns. Default window is 1366px so the default case is fine, which is why this
is Medium not High, but Tara's window is resizable and there's no lower bound
enforced.

Fix options (pick one before ship): (a) implement the documented pill fallback
when `root.width < 1264px`; (b) hide the Shelves host below that width (
`shown: root.idle && root.layout == 1 && root.width >= 1264px`) — one line, lazy,
honest; or (c) explicitly accept it as a known limitation and pin a minimum
window width. I'd take (b) now, (a) later.

---

## Low / nits

### L1 — unreachable `drop((mgr, _cur, holder))` in the bridge thread
`src/media.rs` (end of the spawned thread fn)

The daemon thread loops forever (`for … in rx`), so the trailing `drop(...)` after
the loop is dead code. Harmless (the process owns these for its lifetime), but it
reads as if teardown happens and it never runs. Drop it or add a one-line comment
that the thread never exits. Nit.

### L2 — `CurrentSessionChanged` token is never unregistered (by design)
`src/media.rs` (`_cur`)

Intentional and documented in the ponytail comment: the top-level session-changed
handler lives for the whole process. Not a leak in practice (single daemon,
single registration). Noting only so a future reader doesn't "fix" it into a
teardown path. No action.

### L3 — `EndTime` used as track duration ignores `StartTime` (live streams)
`src/media.rs` (`push_snapshot`, timeline read)

Duration is taken from `EndTime`; for a live stream or a session that reports a
non-zero `StartTime`, duration should be `EndTime - StartTime`. Cosmetic (progress
bar fraction slightly off on live media). Low.

> Note: `SESSION.lock().unwrap()` cannot actually panic here — `panic = "abort"`
> means a panic never unwinds, so the mutex can never be poisoned. No finding.

### L4 — Now-playing position is stale on reveal until the next GSMTC event
`src/main.rs` (np position advance, gated on `IN_FRONT`)

Position advances 1/sec only while in front; while hidden it freezes, and on
reveal it resumes from the frozen value until the next GSMTC timeline event
corrects it. For real media the drift is bounded by how often the session fires
`TimelinePropertiesChanged`; for the sample track it just resumes wrong. Cheap
fix: on the reveal edge, if `media::active()`, request/push one fresh snapshot.
Low (UX only).

### L5 — OS "reduced motion" still not honoured
`src/main.rs` (spin/position gated on Tara's `motion != Off`)

The record spin is correctly gated on Tara's in-app Motion setting (`!= 2`), which
is the app's own equivalent. But Tara still doesn't read the Windows
`SystemParametersInfo SPI_GETCLIENTAREAANIMATION` / "Show animations" setting —
same pre-existing gap as review 1 (L3 there). Not a regression; the new widget
motion inherits it. Worth a backlog line.

### L6 — MostUsed large-size rows are mouse-only
`ui/app.slint` (`MostUsedWidget`, `size == 2` rows)

The large list rows add a bare `TouchArea` with no `accessible-role`/label, so
they're not keyboard/screen-reader reachable. The NowPlaying controls, by
contrast, did this right (`Key` = `accessible-role: button`, `ProgressSlider` =
`accessible-role: slider`, both with focus rings + key handlers — good work).
This row gap is the same app-wide keyboard story as review 1's H2, not new, so
Low — but since this is fresh code, adding `accessible-role: button` +
`accessible-label: a.name` to the row would've been free.

### L7 — digit wrap-snap assumes ≤1s update cadence
`ui/widgets.slint` (`Digit`, `wrap-snap` 440ms timer)

Documented in the ponytail comment: the 440ms snap-after-roll can clip if digits
update faster than ~1s (not hit at the 1s playback cadence; a manual scrub can
roll backward, which is accepted). No action; the comment is honest.

---

## Reservation math — Library rail (verified, no overlap)

Checked algebraically because "reserved rail" claims are easy to get wrong:

- `widget-region-w = widgets-on ? widget-w + 48px : 0` (0 when off → clean install
  layout unchanged ✓).
- Grid: `lib-w = min(1080, width - 200 - region)`, centred in the space left of the
  rail: `lib-x = ((width - region) - lib-w) / 2`.
- Rail widget: left edge `= width - widget-w - 24`.

No-overlap requires grid-right ≤ widget-left:
`(width - region + lib-w)/2 ≤ width - widget-w - 24`. Substituting
`region = widget-w + 48` reduces to **`lib-w ≤ width - widget-w`**, and
`lib-w ≤ width - 200 - widget-w < width - widget-w`. Holds with 200px to spare for
all sizes. Caveat 2 from the plan is genuinely fixed for Library. (Shelves is M1.)

## Animate-while-hidden (verified clean)

All widget motion is driven by Rust-updated properties (`Theme.spin`, `np-pos`,
`playing`) that freeze when `!IN_FRONT`. The Slint `animate` blocks (slider
width/x, key press-spring, record slide, digit roll) are passive — they fire only
on a property *change*, and no property changes while hidden. There is no looping/
self-driving Slint animation. Nothing burns frames behind windows. ✓

## Windows-only compile-out (verified)

`src/media.rs` is `#[cfg(windows)] mod imp` with `#[cfg(not(windows))]` inert
stubs for all six public fns; `Cargo.toml` puts `Foundation` + `Media_Control`
features under `[target.'cfg(windows)'.dependencies]`. Non-Windows builds compile
to no-ops. `ui/*.slint` is platform-neutral. ✓

## Privacy (verified)

Track titles/artist are in-memory only — never written to disk, never logged, not
included in any panic/error string; only the `np_hide_titles` boolean is persisted
to config. "Hide titles" blanks the UI text for a shared screen. GSMTC is a local
on-device API, no network. Matches the README's "no browser engine, no background
polling, no web results" posture. ✓
