# Cue Notch — motion & visual redesign spec

Scope: **motion + visuals only. Every function stays exactly as it is today.** No
view is added, removed or rewired. This spec changes how the notch *opens, closes
and moves between its existing views*, and the look of the glass, shadow and the
Tock character. Content shown in the prototype is illustrative — the real views
and their controls come from the repo unchanged.

Repo: `MithunSidhaarth/cue-notch` (Tauri + Rust + vanilla TS). Prototype +
shots live beside this file: `cue/notch-proto.html` (interactive — Open / Home /
Music / Sing / Cinema / Close + reduced-motion), and `cue/shots/`:
`notch-filmstrip.png` (open sequence), `notch-{home,expanded,music,singing,glow,cinema}.png`.
The prototype carries a live frame-time HUD and `?state=<view>` / `?frame=0..5` /
`?filmstrip=open` static poses for shooting.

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

## 7. Per-state window sizing (locked with Dev 1)

The OS window is **sized per state, once per target change** — never per frame.
Dev 1 hooks the resize onto the island's existing `width.target`/`height.target`
signal, so every state/view gets a correct window automatically. Grow before
open, shrink after close, cancel the shrink if a new open arrives.

**Margin constant: +128 on each dimension** (= 14 px sprite pad + ~50 px blur
tail, both sides). The notch is glued to the screen's top edge (island at y=0),
so the sprite's top tail is clipped by the monitor edge — fine for a
top-mounted notch; the +128 gives the full **bottom** tail room (90 px below the
sprite box vs a ~50 px tail → no clip).

| State | Island rect | Window (rect + 128) |
|---|---|---|
| idle / compact | 320×40 | 448×168 |
| live-activity (max, agent card) | 460×132 | 588×260 |
| Cinema letterbox | 1040×176 | 1168×304 |
| home (tall, max) | 1040×660 | 1168×788 |
| expanded views | 640×(≤312) | fit inside the home window |

## 8. Components — the visual system every view inherits

The restyle is a **system**, not 25 bespoke screens. Every view is built from
these, on the neutral-dark glass:

- **Glass** — `#15171c` @ ~86%, 1 px hairline `rgba(255,255,255,.09)`, 20 px
  backdrop-blur. Radius per state (notch 17 / compact 22 / expanded 28 /
  home 34 / cinema 20).
- **Nav tabs** (home) — pill tabs, active = `rgba(255,255,255,.09)`; trailing
  icon buttons (pin / Yours / Settings) at 30 px.
- **Cards / tiles** — `rgba(255,255,255,.035)` fill, 18 px radius, hairline,
  hover lift. Section label + mint dot + value + muted meta lines.
- **Pills** — 34 px, neutral; active = 16 % mint tint + mint dot.
- **Transport** — round buttons; play = 44 px mint fill on `#06211a`. Progress =
  4 px track, mint fill + knob. Times in muted mono.
- **24-bar equalizer** (`hm-viz`) — mint bars, `align-items:flex-end`, animate
  heights (compositor-cheap; small count).
- **Sliders** (volume / brightness), **SVG ring** (Focus) — mint track on
  neutral, label-centered.
- **Tock** — soft mint blob, two calm eyes; idle blink at ≤30 fps (§5), `pop`
  on arrival.
- **Lyric surfaces** — three, see §10.

Text: `#f4f5f7` / `#a7adb8` / muted. Accent **mint `#6fe3c4`**, used only for
life + active state. One accent, never a fill.

## 9. View → component map

Every real view (from Dev 1's inventory) inherits the system; only the heavy /
signature ones get a bespoke mock. `★` = mocked in the prototype.

| View | Size | Built from |
|---|---|---|
| compact music bar ★ | 320×40 | cover + title/artist + equalizer |
| singing line ★ | 340–640 | one `.sline`, per-word `--p` fill, translateX slide |
| LyricGlow (Media tile) ★ | 3-slot | prev/cur/next slots, `.in` fade |
| Cinema letterbox ★ | 1040×176 | karaoke words + glow sprite + waveform (§10) |
| home / tall ★ | 980×500 / 1040×660 | nav tabs + tiles (Media/Cue/Today/To-do/Focus/Agents/System) |
| question / error / finished / confused | 640×160 | who + text + option/action pills |
| upload / uploading / choose | 640×176 | drop frame + type chips + progress |
| prompt (chat) | 640×240–300 | context chip + log + model picker + input |
| settings | 640×160 | sound switch + slider + segmented auto-close |
| recap | 640×184 | stat chips + meta + Share/OK (drawn once) |
| focus / todo / inbox | 640×160 | ring+dial / check-rows / message rows |
| note / mail / searching / result | 640×160–240 | single line / placeholders |
| live-activity / agent line / card / split | 336–460 | meters / status line / session card |
| greeting | 640×150 | launch canvas (unchanged) |

Legacy `overview / empty / approval` → remapped to home by `cueView()`, **never
shown → skipped.**

## 10. Music & lyrics motion (the heavy surfaces)

Dev 1 confirmed all three are **behaviour-preserving** — functions unchanged.

**Music (Media tile + bar).** Album art static; transport static (hover/press
only); progress updates ~4×/s (not per frame); the 24-bar equalizer animates
heights. No real waveform here. Restyle only.

**Lyrics — three surfaces, each kept functionally identical:**
- **A · compact singing line** — the whole line already slides on
  `transform: translateX` to keep the sung word ~60 % across; new line enters via
  a translateY+blur keyframe. **Keep the mechanism; tune easing + the 100 ms
  line-swap only.** Per-word fill = the existing `--p` background-clip gradient.
- **B · LyricGlow 3-slot** (prev/cur/next) — active line changes by rebuilding
  the current line's word spans, in via `.in` (opacity + translateY 5 px,
  260 ms). This fires **once per line (~seconds), not per frame** → cheap; so
  **keep the rebuild**, restyle + tune the `.in` easing. No translateY rewrite.
- **C · Cinema karaoke** — the heaviest surface. Keep word-by-word karaoke +
  the waveform, but **three render changes** (Dev 1 to wire; all preserve
  behaviour):
  1. active word grows via **`transform: scale`**, not `font-size` 64→92 px
     (font-size reflows + re-blurs every frame; scale is GPU-only).
  2. active-word glow = a **static pre-blurred radial sprite** behind the word
     (opacity + scale), **not** `drop-shadow(0 0 26px)` recomputed per frame.
  3. **decouple the SVG waveform** to its own ≤30 fps loop, 1.5–2 px stroke, no
     filter — reads identical, off the karaoke hot path.
  Keep: neighbour distance classes `d1/d2/d3` (static blur), and the `--p`
  background-clip fill on the single active word. Two layout/contrast rules the
  mock locks: the **waveform sits in its own band below the lyrics** (never
  through the text — it must not read as strikethrough), and the **active word is
  the highest-contrast element** — near-white base (`--txt`) with the mint
  sung-fill; neighbours are clearly dimmer. Measured from the render (pixel
  sample vs the glass `#121519`): active word `#f4f5f7` = **16.8:1** at 0–50 %
  progress, `#6fe3c4` (fully sung mint) = **11.7:1** at 100 % — so the first
  frame of every word is ≥ 4.5:1. Glow side lines measure 2.0:1.

  **Neighbour ladder — asymmetric (matches the code's `.cin-past` / `.cin-next`
  split) with a ≥ 2:1 floor.** Distance (d1>d2>d3) carries the recede via **size
  + blur**; side (past>next) carries anticipation via **opacity**. Full per-class
  spec on `--txt3` over glass `#121519` — all three properties matter, because
  **blur lowers the brightest glyph pixel**, so an opacity-only estimate
  overshoots (e.g. `.62` at 1.9 px blur measured only 1.74:1, not ~2.0):

  | class | size | blur | opacity | measured |
  |---|---|---|---|---|
  | `.past .d1` | 27px | 0.8 | .85 | **2.90:1** |
  | `.past .d2` | 25px | 1.1 | .76 | **2.67:1** |
  | `.past .d3` | 23px | 1.4 | .72 | **2.30:1** |
  | `.next .d1` | 27px | 0.8 | .74 | **2.53:1** |
  | `.next .d2` | 25px | 1.1 | .68 | **2.37:1** |
  | `.next .d3` | 23px | 1.4 | .64 | **2.22:1** |

  past > next at every distance; d1 > d2 > d3 within each; faintest 2.22:1 ≥ the
  2:1 floor; active word 16.78:1 stays dominant. Match the **whole row** (not just
  opacity) or the floor won't hold at the code's blur.
  (Caveat fixed here: the Cinema span is `.w.now`, not `.word.now`, so its fill
  rule must live on `.cin-words .w.now` — otherwise it falls through to the dim
  `--txt3` base, which is the mid-grey defect to avoid.) Net: Cinema moves from
  per-frame reflow + 26 px filter re-blur + full-rate 1040 px waveform to
  transform/opacity + one capped stroke — the biggest budget win on the board.
  Dev 1 will measure before/after when wiring.

## 11. Status — all resolved with Dev 1

1. ~~View inventory~~ — **received**; mapped in §9. Mocks cover the heavy/signature
   views; the rest inherit the §8 system.
2. ~~Real WebView2 frame times~~ — **0 dropped / worst 18.3 ms**, Plan B dropped
   (§1, §4).
3. ~~Neutral mint direction~~ — **confirmed** neutral dark; dawn stays out of Cue.
4. ~~Per-state window dims~~ — **locked**, +128 constant (§7).

Remaining for the build (Dev 1 owns): wire the three Cinema render changes (§10)
and measure before/after; apply the §8 system across the non-mocked views; cap
Tock idle redraw to ~30 fps (§5).
