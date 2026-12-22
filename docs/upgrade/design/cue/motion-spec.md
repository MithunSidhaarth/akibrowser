# Cue Notch — motion & visual redesign spec

Scope: **motion + visuals only. Every function stays exactly as it is today.** No
view is added, removed or rewired. This spec changes how the notch *opens, closes
and moves between its existing views*, and the look of the glass, shadow and the
Tock character. Content shown in the prototype is illustrative — the real views
and their controls come from the repo unchanged.

Repo: `MithunSidhaarth/cue-notch` (Tauri + Rust + vanilla TS). Prototype +
filmstrip live beside this file: `cue/notch-proto.html`,
`cue/shots/notch-open-*.png`.

Grounded in Dev 1's profiling (authoritative): the lag is **not** layout —
headless is 16.67 ms avg, 0 dropped frames, 0.43 ms layout/frame for the
734-node island. The real cost is the always-on-top **transparent** window
animating **width/height + box-shadow**, which forces a per-frame dirty-rect
repaint and a DWM per-pixel-alpha recomposite over the live desktop, and
re-blurs the shadow every frame.

---

## 1. The mechanism (locked with Dev 1)

Three layers, back to front. The two expensive layers are strictly
**transform/opacity**; only one isolated node changes size.

1. **Shadow** — a single *pre-blurred* sprite sized once to the island's **max
   bounds**. It never re-blurs and never resizes. It only **fades** (opacity).
   This removes the per-frame `box-shadow` re-blur, which was half the DWM cost.
   The resizing element carries **no `box-shadow`**, ever.

2. **Glass** — the rounded panel (fill + 1 px hairline + backdrop-blur). This is
   the one node that changes size, driven by the existing JS spring. It animates
   **width/height**, not `transform: scale()` — see §4 for why, and why that is
   safe here.

3. **Content views** — each view at its **own fixed layout**, absolutely
   positioned, cross-faded with the `.on` opacity class already in the codebase.
   Content is **never scaled or resized**, so the 734-node subtree never
   reflows mid-animation and never distorts across the 184 → 1040 px range.
   This is the layer where "compositor-only" matters most, and it is honored
   strictly.

Also (standing win, independent of animation): **trim the transparent window to
the island's max bounds**, not 1080×700. A smaller always-on-top alpha surface
is cheaper for DWM to recomposite even at idle. Dev 1 owns this; the shadow
sprite must not clip, so pad the window to the sprite's full extent:

> **Shadow sprite extent (for window padding).** Sprite box = `(maxW + 28) ×
> (maxH + 28)`, centred, at `top: 10px`. With a `blur(34px)` filter the soft
> edge reaches ~50px beyond the box on every side. So pad the window to
> **sprite box + ~50px per side**. For the real max (~1040 × ~700): sprite
> ≈ 1068 × 728 → window content ≈ **1168 × ~790** (plus the top offset). Use the
> formula, not the prototype's scaled numbers.

**Confirmed on real WebView2 (Dev 1, tauri dev / CDP, 120 Hz):** open/close resize
= **0 dropped frames over 554**, worst frame **18.3 ms**, forced layout of the
762-node island **0.76 ms**, *with the old box-shadow-on-resize still in place*.
The resizing-glass path does not choke DWM even today → **Plan B (counter-radius
scale) is dropped.** Removing the per-frame shadow re-blur is pure headroom on
top, larger on slower hardware than that 120 Hz box.

---

## 2. Motion tokens

| Token | Value | Used for |
|---|---|---|
| `spring-open` | response **0.30**, damping **0.84** | notch → expanded; the signature reveal (slight overshoot, settles) |
| `spring-resize` | response **0.36**, damping **0.90** | expanded ↔ home (resize in place; calmer, no visible bounce) |
| `ease-close` | `cubic-bezier(.45,0,.2,1)`, **240 ms** | any state → notch (snappy, controlled, no overshoot) |
| `ease-enter` | `cubic-bezier(.16,1,.3,1)` | content fade/slide **in** |
| `ease-exit` | `cubic-bezier(.7,0,.84,0)` | content fade/slide **out** |
| `pop` | spring response **0.40**, damping **0.70** | Tock arrival + press feedback |

Content durations: enter **200 ms**, exit **130 ms**, shadow-fade **180 ms**,
hover **140 ms**, press **110 ms**.

Keep Dev 1's current numbers where they already feel right: **open = spring
0.30 / 0.84**, **close = 240 ms `cubic-bezier(.45,0,.2,1)`**. This spec keeps
those and adds the resize + content choreography around them.

---

## 3. Choreography

### Open — notch → expanded
1. **0 ms** — shadow begins fading in (180 ms, `ease-enter`).
2. **0 ms** — glass springs 184×34 → 640×176 (`spring-open`). The slight
   overshoot reads as the panel "arriving," not bouncing.
3. **+80 ms** — incoming view fades in (opacity 0→1, 200 ms `ease-enter`) with a
   small `translateY(6px)→0`. Delayed so it lands as the panel is ~70% open,
   never on an empty box.
4. **+120 ms** — Tock **pops** in (`pop` spring on `scale` 0.6→1). One beat of
   life, not a mascot animation loop.

### Close — any state → notch
1. **0 ms** — current view fades out first (130 ms, `ease-exit`), slight
   `translateY(0→-4px)`.
2. **0 ms** — glass tweens to 184×34 (`ease-close`, 240 ms). No overshoot on
   close; a notch should *retract*, not spring.
3. **trailing** — shadow fades out over the last ~160 ms, a hair behind the glass
   so the panel never looks like it detached from its shadow.

### View change — expanded ↔ home (stays open)
1. Glass springs to the new target size (`spring-resize` — calmer, so a resize
   in place doesn't bounce the whole panel).
2. Outgoing view fades out (opacity→0, 140 ms `ease-exit`) + `translateY` a few
   px toward the change direction.
3. Incoming view fades in (opacity 0→1, 200 ms `ease-enter`, **+60 ms** delay) +
   `translateY(8px)→0`. The overlap keeps the panel occupied throughout — never
   a blank frame.

### States & feedback
- **Hover (closed notch):** glass brightens + a 2 px lift (140 ms). Invites the
  click; no size change.
- **Hover (a control):** background tint fades in (120 ms).
- **Press:** `scale(0.96)` with `pop` spring-back. Compositor-only.
- **Focus:** a `:focus-visible` hairline ring on every interactive target.

---

## 4. Why the glass animates width/height (the one layout exception)

The purest compositor path is `transform: scale()`, and the Manager's rule is
transform/opacity. We honor it on the two layers that carry cost (content +
shadow). The glass is the deliberate, measured exception:

- **Scaling distorts the corners.** A rounded rect scaled by (sx, sy) renders its
  radius as `r·sx` × `r·sy` — elliptical, and different per axis. Across
  184 → 1040 px (sx ≈ 5.6×) the corners balloon into ovals. Unacceptable for a
  premium notch. The prototype shows this side-by-side (`?compare=scale`).
- **The layout cost is not the bottleneck.** Dev 1 measured 0.43 ms/frame for the
  *whole 734-node island*. The glass alone is **one isolated node** — its layout
  is microseconds. Resizing it does not reflow the content (content is
  absolutely positioned at fixed size).
- **So the exception buys crisp corners at ~zero cost.** `transform:scale` would
  save a sub-millisecond layout we don't spend, in exchange for distortion we
  can't accept.

The prototype has a **live frame-time HUD** (avg ms, worst ms, dropped frames)
proving this holds in the browser. Dev 1 confirmed the same on real WebView2 (0
dropped frames, worst 18.3 ms — see §1). **Plan B is dropped** — the numbers
clear the resizing-glass path outright.

---

## 5. Visual redesign (Cue's own identity — not Aki's dawn brand)

Cue is a separate product. Neutral, dark, calm — no dawn gradient.

- **Backdrop/glass:** near-black desktop; glass `#15171c` at ~82% + 20 px
  backdrop-blur, 1 px hairline `rgba(255,255,255,.08)`. Corners: notch 17,
  expanded 28, home 34.
- **Accent:** a single cool **mint** (`#6fe3c4`) for Tock's life and active
  states. Used sparingly — a dot, a ring, one active pill. Everything else is
  neutral text on glass.
- **Tock:** a soft rounded blob with two calm eyes. Alive at rest (a slow blink
  on a long timer), expressive on arrival (the `pop`). Never busy. Tock is the
  warmth; the chrome stays quiet.
  - **Idle redraw cap (Dev 1's finding):** today Tock's canvas repaints every
    frame (~85–120 fps, ~6–8% main thread) the *whole time the notch is
    visible* — it never idles. Dev 1 is capping that to a dirty-checked ~30 fps.
    So the rest animation must **tolerate a ~30 fps idle cap**: the blink and any
    breathing are slow, low-frequency moves that look right at 30 fps — never
    design Tock's resting state assuming a free 120 fps canvas. The `pop` on
    arrival is a one-shot and can run at full rate.
- **Text:** system UI font. Primary `#f4f5f7`, secondary `#a7adb8`, muted
  `#71778233`. All measured ≥ 4.5:1 on the glass (see prototype contrast note).

---

## 6. Accessibility & perf guardrails

- `prefers-reduced-motion`: no spring, no slide, no Tock pop — views switch
  instantly, opacity only; size snaps. Prototype honors this.
- Nothing animates layout **per frame except the single glass node**; content and
  shadow are transform/opacity only.
- Target ≥ the platform min; `:focus-visible` ring on all controls.
- The frame-time HUD stays in the prototype as the acceptance check: **worst
  frame < 16.7 ms, 0 dropped frames** on the open and resize runs.

---

## 7. Open questions for Dev 1

1. The **exact view inventory** (what each state contains) so the visual redesign
   maps onto real controls, not placeholders. Prototype content is illustrative.
2. ~~Real WebView2 frame times~~ — **answered:** 0 dropped / worst 18.3 ms,
   Plan B dropped (§1, §4).
3. ~~Neutral mint direction~~ — **confirmed** neutral dark, dawn stays out of Cue.
