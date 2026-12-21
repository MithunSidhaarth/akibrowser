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

Everything below is left for the Designer / a follow-up: it changes feel, is
part of an alternate token scale, or is a non-trivial property swap. **No
redesign was done.**

---

## 1. Alternate duration scale (systemic — decide first)

`src/aki/v2/aki-looks.css:13-15` defines a second duration scale
`--aki-dur-1/2/3 = 120/180/250ms`, divergent from the canonical
`80/140/220/360`. It is consumed elsewhere, so every consumer inherits
off-token timing:
- `src/aki/v2/aki-looks.css:35` — `background-image var(--aki-dur-3)` (250ms)
- `src/aki/v2/aki-v2.css:186` — `opacity/transform var(--aki-dur-2,180ms)`

**Suggested fix:** map the three tiers onto the canonical ones
(`dur-1→140`, `dur-2→220`, `dur-3→360`) and delete the local scale, or alias
them to the tokens. One decision fixes every consumer. Designer's call — this
is a token-system change, not a mechanical snap.

## 2. Non-compositor property animations (paint)

Flagged props: `box-shadow`, `filter`, `background-image`. Each repaints per
frame; none can be a pure transform/opacity swap, so none is auto-fixed.

- `src/aki/design/aki-design.css:41` — the spring block transitions
  **box-shadow** on the workspaces button. *Suggested:* drop box-shadow from the
  transition, or move the shadow to a pseudo-element and cross-fade its opacity.
- `src/aki/design/aki-polish.css:40-41` — transitions **background-color 180ms**
  + **filter 260ms !important** (behind `aki.design.polish`). *Suggested:* if the
  filter is a brightness/saturate tweak, cross-fade an overlay via opacity
  instead of animating `filter`.
- `src/aki/v2/aki-looks.css:35` — transitions **background-image**, which is not
  interpolable (effectively instant in Gecko). *Suggested:* if a cross-fade is
  wanted, layer two backgrounds and animate opacity; otherwise drop the
  `transition`.

> Note: `background-color`/`color` transitions are allowed by the quality bar
> and sim, so pure-colour fades (e.g. `aki-ai.css:35`,
> `aki-window-controls.css:145`) are **not** findings — they're tracked in the
> sim baseline and were deliberately left untouched.

## 3. Layout property animations

- `src/aki/newtab/aki-live-widgets.css:92` — `transition: width 1s linear` on a
  meter fill. *Suggested:* `transform: scaleX()` with `transform-origin:left`
  (the fill element is empty, so scaling is visually identical and runs on the
  compositor). **The one worthwhile layout→transform swap** — left out of the
  auto-fix only because it's a content-page widget, not chrome.
- `src/aki/media/aki-media.css:50-58` — `@keyframes aki-wave-bounce` animates
  **height** (4-bar audio equalizer, 0.8s infinite). *Suggested:* `scaleY()` with
  `transform-origin:bottom` *if* the bar caps don't distort; low priority
  (tiny, decorative).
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
80/140/220/360 except the **documented 600ms load-line draw** (intentional
progress curve); no layout-property transitions (Dev 3 owns width via
`aki-rail-columns.css`); no idle timers.
