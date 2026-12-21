# Aki smoothness audit

Motion consistency sweep of `src/aki/**` and `src/zen/aki-v2/**` against the
canonical motion tokens, for the v2 "smoothest browser" goal. Branch:
`dev1/smoothness` (off `release/v2.0-next`).

**Canonical tokens** (`src/aki/newtab/aki-tokens.css`):
- Easing: `--ease-out: cubic-bezier(.16,1,.3,1)` (enter/move/settle),
  `--ease-in: cubic-bezier(.7,0,.84,0)` (exit). One family.
- Duration: `--dur-instant 80ms`, `--dur-fast 140ms`, `--dur-base 220ms`,
  `--dur-slow 360ms`.
- Rule: animate transform/opacity only; zero idle timers.

Two bespoke tokens are legitimate and **not** flagged: the signature spring
`--aki-spring: cubic-bezier(.34,1.56,.64,1)` / `--aki-spring-duration: 380ms`
(design feature 4), and the launch reveal's `cubic-bezier(.6,0,.2,1)` (from the
motion kit).

---

## Fixed in this branch (safe, mechanical)

- **Easing swaps** (`b136eb9`) — two transitions already at the right 360ms and
  already commented `--aki-ease-out`, but carrying `cubic-bezier(.2,.8,.2,1)`.
  Snapped to the token curve. Compositor props only.
  - `src/aki/design/aki-design.css:165` (space-light wash, opacity)
  - `src/aki/sidebar/aki-sidebar.css:96` (space pill, transform)
- **Opacity duration snaps** (`7263e2b`) — near-miss opacity timings to the
  nearest token:
  - `src/aki/design/aki-polish.css:59` 160ms → 140ms
  - `src/aki/window-controls/aki-window-controls.css:195,199` 0.15s → 140ms
- **Live-widget meter → compositor** (`6cec48e`) — the media progress fill went
  from `transition: width 1s` to `transform: scaleX()` (origin left; the fill is
  empty so it's pixel-identical). Section 3 below. The one fully-compositor swap,
  so it stays green on its own.
- **Token-lint** (`5cc3f12`) — `tools/aki/sim/token-lint.mjs` guards these
  tokens going forward (`--strict` for CI once the items below are resolved).

**Designer verdicts (2026-12-21):** the Designer blessed every item below —
map the alternate scale to 140/220/360, and swap all five non-compositor
animations. Status is tracked per item. Two notes on why some are not yet in
this branch:
- **Baseline friction:** removing `box-shadow`/`filter` from a transition that
  *keeps* `background-color` (Designer: keep the colour fade) leaves the line a
  non-compositor hit with *changed text*, which un-grandfathers it from the
  sim's `baseline.json`. A swap only stays green when the result is fully
  compositor (like the scaleX one). So §2's box-shadow/filter swaps need the
  Reviewer to re-run `--update-baseline` — now applied on
  `dev1/compositor-swaps` (`043b9fa`) for the Reviewer to re-baseline and merge.
- **File ownership:** `aki-looks.css` is Dev 3's and has an in-flight branch, so
  the alternate-scale (§1) and the `background-image` swap (§2) went to Dev 3 —
  now landed on `dev3/space-default-fill` (`8f190f6`).

---

## 1. Alternate duration scale (systemic — decide first)

`src/aki/v2/aki-looks.css:13-15` defines a second duration scale
`--aki-dur-1/2/3 = 120/180/250ms`, divergent from the canonical
`80/140/220/360`. It is consumed elsewhere, so every consumer inherits
off-token timing:
- `src/aki/v2/aki-looks.css:35` — `background-image var(--aki-dur-3)` (250ms)
- `src/aki/v2/aki-v2.css:186` — `opacity/transform var(--aki-dur-2,180ms)`

**Fix (Designer-blessed):** `dur-1→140`, `dur-2→220`, `dur-3→360`. Note the
canonical `--dur-*` tokens live only in the newtab content stylesheet, so in
chrome the mapping sets the literal values on `--aki-dur-1/2/3` (not
`var(--dur-*)`, which would resolve to empty). **Status: LANDED** on
`dev3/space-default-fill` (`8f190f6`) — `--aki-dur-1/2/3` = 140/220/360 literal
with a "mirrors canonical" comment; the `aki-v2.css:186` fallback rode with it.

## 2. Non-compositor property animations (paint)

Flagged props: `box-shadow`, `filter`, `background-image`. Each repaints per
frame; none can be a pure transform/opacity swap, so none is auto-fixed.

- `src/aki/design/aki-design.css:41` — the spring block transitions
  **box-shadow** on the workspaces button. **Designer: SWAP** — drop box-shadow
  from the transition (keep background-color + transform); a lift, if wanted,
  goes on a `::after` cross-faded by opacity. **Status: APPLIED** on
  `dev1/compositor-swaps` (`043b9fa`) — box-shadow dropped; the switcher edge is
  now a static `::before` from P1, so the animation was dead. Keeps
  background-color + transform. Pending Reviewer `--update-baseline` (the
  background-color line is unchanged, so no new ratchet fault from this file).
- `src/aki/design/aki-polish.css:40-41` — transitions **background-color 180ms**
  + **filter 260ms !important** (behind `aki.design.polish`). **Designer: SWAP** —
  remove `filter 260ms` from the transition; keep the background-color fade and
  the static drop-shadow on `[visuallyselected]` (selection is discrete, so the
  260ms fade is imperceptible). **Status: APPLIED** on `dev1/compositor-swaps`
  (`043b9fa`) — filter removed; the collapse changed the background-color line's
  text, so the sim ratchet shows **1 new fault** (that line), strict total
  unchanged at 2. Pending Reviewer `--update-baseline`.
- `src/aki/v2/aki-looks.css:35` — transitions **background-image**, not
  interpolable (instant in Gecko). **Designer: SWAP** — move the tint to a
  `::before` on `#navigator-toolbox` carrying the gradient and cross-fade its
  opacity over `--dur-base`, or drop the transition. **Status: LANDED** on
  `dev3/space-default-fill` (`8f190f6`) — the no-op `background-image` transition
  was dropped (the site-tint wash is default-OFF now, so a cross-fade was moot).

> Note: `background-color`/`color` transitions are allowed by the quality bar
> and sim, so pure-colour fades (e.g. `aki-ai.css:35`,
> `aki-window-controls.css:145`) are **not** findings — they're tracked in the
> sim baseline and were deliberately left untouched.

## 3. Layout property animations

- `src/aki/newtab/aki-live-widgets.css:92` — was `transition: width 1s linear`
  on a meter fill. **DONE** (`6cec48e`): `transform: scaleX()`, origin left;
  pixel-identical, compositor-only. Designer: keep the ~1s ease (it's a data
  fill, not chrome motion, so it needn't snap to a token).
- `src/aki/media/aki-media.css:50-58` — `@keyframes aki-wave-bounce` animates
  **height** (4-bar audio equalizer, 0.8s). **Designer: SWAP, lowest priority** —
  fix each bar's height at its `--aki-wave-max`, `transform-origin:bottom`, and
  animate `scaleY()` from `(3/max)` to 1 over the same 0.8s (the 2px cap squashes
  a hair at 3px — accept it). Not an idle timer: gated on
  `[aki-media-playing]:not([muted])`. **Status: skipped for now** — doing it
  right needs a per-bar ratio variable (`3/max` differs per bar); the Designer
  flagged it least-important, so it waits.
- `src/aki/newtab/aki-live-widgets.css:100` — `stroke-dashoffset 1s` on an SVG
  ring gauge. **Accepted:** the only way to animate an arc; content, not chrome.
- `src/aki/media/aki-media.css:100` — `transform 1s linear` position bar.
  **Accepted:** already a transform; reflects playback.

## 4. Off-token durations in bespoke/decorative motion (feel calls)

Not mechanical — each is a designed feel. Listed for the Designer to confirm or
snap:
- `src/aki/ai/aki-ai.css:334` — screenshot flash `420ms ease-out` (opacity).
  *Suggested:* 360ms + `--ease-out`.
- `src/aki/ai/aki-ai.css:366` — panel in `opacity 180ms / transform 260ms`.
  *Suggested:* 220ms both, or `--aki-spring-duration` on the transform.
- `src/aki/newtab/aki-live.css:21,33,62,80` — live-edit animations
  (`.18s/.25s/.2s+.3s/.28s`). Content page; *suggested:* 220/220/360/— (the
  `.28s` wobble is an infinite decorative loop, leave it).

## 5. Timers — reviewed, **zero idle-timer violations**

Every `setInterval`/`setTimeout` in `src/aki/**` and `src/zen/aki-v2/**` was
checked:
- `src/aki/media/AkiMedia.mjs:321` — the only `setInterval` (1s progress ticker).
  **Compliant:** gated by `anyPlaying` and cleared when nothing plays, so it
  never runs idle. *Optional:* drive off the content's `timeupdate` event to
  drop the interval entirely.
- `src/aki/design/AkiDesign.mjs:120` — re-arms a one-shot at each dawn phase
  boundary (≈4×/day), not a poll. Fine.
- All others are one-shots, input debounces, `Promise.race` timeouts, or
  explicitly bounded single retries (e.g. `aki-privacy.mjs:94`). Fine.

## Rail (audited separately)

`src/aki/v2/aki-rail.{css,mjs}` are on `dev1/v2-rail`, not this branch. Audited
there: all easings on-token (OPEN `--ease-out`, CLOSE `--ease-in`); durations
80/140/220/360 (the load-line draw was snapped from 600ms to 360ms in RAIL-02,
`dev1/rail-polish`); no layout-property transitions (Dev 3 owns width via
`aki-rail-columns.css`); no idle timers. The rail-polish pass also named the
load-line dawn colours (RAIL-03), AA-clamped the space edge (RAIL-04), and made
the fold per-window (F2).
