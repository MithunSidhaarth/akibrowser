# Aki site — v4 motion & interaction addendum

v3 restored the dawn atmosphere but still reads flatter than the live
[akibrowser.tech](https://akibrowser.tech). The CEO named four things the live
site does that we must **exceed**: the **custom cursor reactions**, the **scroll
transitions**, the **3D effect**, and overall **density**. This addendum specs
those as first-class systems. It sits on top of `spec.md` (direction, honest
copy, the ≤60 KB-first-load / LCP-is-the-headline budget all still hold). Dev 3
builds from here. **No go-live until the CEO approves the look.**

Reference prototypes beside this file: `interactions/cursor-board.html`,
`interactions/scroll-rail.html`, and the enhanced `hero.html`. Filmstrip shots in
`site/immersive/_film-*.png`.

---

## 1. Custom cursor system

A fixed overlay, `pointer-events:none`, drawn above everything. Native cursor is
hidden (`cursor:none`) **only** on a fine pointer with motion allowed; otherwise
the OS cursor stays. Two nodes:

- **dot** — 6 px solid dawn dot, near-instant follow (spring response **0.10**,
  damping **1.0** — no overshoot).
- **ring** — 34 px outline, **spring-trailed** (response **0.28**, damping
  **0.72**) so it lags and catches up elastically. This lag is the whole feel.

One rAF loop integrates both springs; only `transform: translate3d()` moves them.
Hidden until first `pointermove`; hidden again on window blur / pointerleave.

### States (driven by the hovered element — `data-cursor` or tag)
| State | Trigger | Ring | Dot | Extra |
|---|---|---|---|---|
| **default** | page | 34 px, opacity .5 | 6 px | — |
| **link / button** | `a`, `button` | grows to 52 px, opacity .85 | 4 px | ring colour → cyan |
| **card / media** | `[data-cursor=view\|open\|play]` | 46 px, faint fill | hidden | **label bubble** "View" / "Open" / "Play" trailing +18,+18 |
| **text** | `:where(p,h1,h2,input)` text | hidden | morphs to a 2×22 px I-beam | — |
| **drag** | `[data-cursor=drag]` (the fan, carousels) | 40 px | hidden | label "Drag" + ‹ › chevrons |
| **magnetic CTA** | `[data-magnetic]` | **morphs to hug** the button's pill bounds | hidden | button itself pulls toward cursor (see below) |
| **disabled** | `[disabled]`, `[aria-disabled]` | 30 px, opacity .3, a "no" slash | dim | — |

Ring state changes tween over **180 ms** `ease (cubic-bezier(.16,1,.3,1))`
(size/opacity/border-radius). The **label bubble** is an 11 px mono pill that
scales+fades in over **140 ms**.

### Magnetic pull
On `[data-magnetic]` (primary CTAs, fan cards): offset = (cursor − centre) ×
**0.3**, clamped to a **40 px** radius, applied as `translate` to the element;
on leave it springs back (`pop` 0.40 / 0.70). The ring snaps to the element's
rect (morph to its border-radius) while inside.

### Fallbacks (hard)
- **Coarse / touch pointer:** no custom cursor at all — native, no overlay mounted.
- **prefers-reduced-motion:** dot+ring follow **instantly** (no spring trail), no
  magnetic pull, label bubble appears without the scale (opacity only).
- Everything is transform/opacity; no per-frame layout. Cursor overlay never
  intercepts clicks.

---

## 2. Scroll choreography

### Smooth scroll
Lenis, `lerp 0.09`, wheel multiplier 1. Disabled under reduced-motion (native
scroll). Must **not** hijack keyboard scrolling, `#anchor` jumps, or focus.

### Progress rail
Fixed to the right edge: a 2 px full-height track, a **dawn-gradient fill** that
`scaleY`s with document progress (transform-origin top). Section **ticks** along
it; the current section's mono label fades in beside the rail as you enter it.
Reduced-motion: the rail still fills (it's just a transform), no label motion.

### Split-word headline reveal
Each headline word wrapped in a clip mask; words start `translateY(110%)
rotate(3deg)` and settle to `0` — **stagger 60 ms**, **680 ms**
`ease (cubic-bezier(.16,1,.3,1))**`, fired at IO threshold **.35**. Reduced-motion:
opacity fade only (or none). The hero headline also plays this once on load,
**after** the text has painted solid (LCP safe).

### Parallax depth layers (the sky)
4 layers translate at different scroll rates (`transform: translate3d(0, scroll ×
rate, 0)`): far haze **0.05**, sun **0.12** (also rises with `--dawn`), mid blobs
**0.20**, near grain **0.30**. All compositor-only; frozen under reduced-motion.

### Section-to-section dawn wipe
At each major section boundary a **dawn band** (a fixed, `screen`-blended
gradient strip) is scroll-linked: it sweeps across as you cross the seam
(`clip-path`/`translateY` mapped to the handoff range), then clears. It reads as
dawn light washing the next section in. Reduced-motion: no wipe, hard cut.

### Page → page
Cross-document **View Transitions**: the mark + nav are shared elements that
morph; the body does a **320 ms dawn-wipe** (gradient overlay translate). Where
unsupported, normal navigation (zero cost). Honours reduced-motion.

### Scroll ranges (home page, in viewport-heights)
| Range | Section | Scrubbed behaviour |
|---|---|---|
| load | Hero intro mark reveal | 1.2 s, skippable (see §3); not scroll-linked |
| 0 – 100vh | Hero | `--dawn` 0.18 → 1.0 (sun rises, horizon warms); parallax layers; headline reveal on load |
| 100 – 500vh | Story (pinned) | 4 scenes × ~100vh, each cross-faded; `--d` 0 → 1 scrubbed across the whole pin; sidebar→spaces→sleep→themes |
| 500 – 560vh | Dawn wipe → Stats | wipe sweeps; count-up fires on enter (IO) |
| 560 – 720vh | Stats + calculator | sticky band; calculator interactive |
| 720vh+ | Features chapters … | each chapter pins briefly; interactive demo per chapter (§4) |

---

## 3. Signature set pieces (restore or beat)

1. **Dawn sky field** — the CSS baseline (v3) + the lazy WebGL enhancement
   (§5-sky). Parallax layers from §2.
2. **Intro mark reveal** — on the first load only: the dawn "a" draws on
   (stroke-dashoffset on the SVG, 0 → full over ~700 ms), the bowl fills with the
   dawn gradient, one specular sweep passes, the glow blooms. **≤ 1.2 s total,
   skippable** (any key / click / scroll / a "Skip" affordance; and it self-skips
   if the user already scrolled). Sets `sessionStorage` so it plays once per
   session. Reduced-motion: mark appears solid, no draw-on.
3. **3D start-theme fan** — §4 + the 3D system (§5).
4. **Live window mock** — the v3 story mock, now cursor-reactive (the mock's own
   buttons light under the custom cursor) and pointer-parallaxed (±6 px).

---

## 4. Density — every page richer than the live site

- **Features:** each chapter is a full-bleed row over the sky with a **live mini
  demo**, not a static image:
  - *Sidebar* — a working space switch (click a pill, the mock re-tints).
  - *Sleep Saver* — a slider that rests tabs (reuse the stats calculator motion).
  - *Blocking* — a before/after toggle on a sample page (ad slots collapse).
  - *Start pages* — the live 4-theme switcher inline.
  - *AI (off by default)* — a toggle that reveals the opt-in surface; copy stays
    honest (nothing sends until you ask).
  Each demo is lazy (mounts on IO-enter), keyboard-operable, compositor-only.
- **Start pages:** clicking a fan card opens a **lightbox** — the full start-page
  mock on a dawn backdrop, Esc / click-out to close, a **View-Transition morph**
  from the card to the lightbox.
- **Download:** the window mock + platform cards (Windows ~size MB, Android APK),
  install steps, the **SmartScreen caveat**, the honesty checklist.
- **About / Privacy:** full-bleed over the sky, big type, the "what we don't
  collect" list, Based-on-Zen / MPL / Gecko. Keep the live taglines (true).

---

## 5. 3D system (three.js, lazy chunks)

three.js loads in a **dynamically-imported, code-split chunk** after
`requestIdleCallback` + first paint. One shared `WebGLRenderer` (one GL context);
**at most one scene active at a time** (IO pauses off-screen scenes). This chunk
is **not** part of the ≤60 KB first-load budget — it's deferred and skippable.

### Scenes
- **A. Sky field (primary).** A single fullscreen plane, raw `ShaderMaterial`
  (dawn gradient + flowing value-noise + a soft sun disc). **No geometry, no
  lights, no textures.** Cross-fades in over the CSS sky (§5 of spec.md). This is
  the cheapest and the one that always loads when 3D is allowed.
- **B. 3D "a" mark (hero).** An extruded Aki "a" (a torus for the bowl + a
  rounded box for the stem), glossy **matcap/env** in dawn tones + an emissive
  rim — *no PBR, no shadows*. Idle: slow bob + ±0.03 rad yaw. Pointer parallax:
  group `rotateY ±6°`, `rotateX ±4°`, lerped (spring 0.30 / 0.80). Static
  fallback = the v3 CSS/SVG glossy mark.
- **C. Start-theme fan (3D depth).** The 4 theme cards as textured planes in Z;
  camera dollies and the fan spreads on scroll; pointer parallax tilts the group.
  Static fallback = the v3 CSS-3D fan (already shipped).
- **D. Feature "corridor" (optional, heaviest — gate hard).** A receding row of
  translucent panels (spaces/features) the camera flies through on scroll, à la
  the live Hall. Only on desktop + capable GPU; otherwise the CSS feature rows
  (§4) stand in. Ship **after** A–C land.

### Camera, material, motion
- Perspective **35° FOV**; pointer parallax **±0.04** of viewport → group rotate
  (above), lerped. Scroll parallax maps section progress → camera dolly / mark
  spin / fan spread.
- Material: stylised, not realistic — gradient env/matcap (dawn) + **one** key
  directional + soft ambient + emissive dawn rim. Sky uses a raw shader (no
  lights). Keep it flat-pretty, never chrome-shiny-realistic (that's AI-slop).
- Idle motion on every scene (slow sin bob + tiny yaw; noise time for the sky) so
  nothing is dead when the user isn't scrolling.

### Static fallback per scene
A = baked dawn-gradient PNG (the CSS sky). B = CSS/SVG glossy mark WebP.
C = CSS-3D fan. D = CSS feature rows. The page is fully usable and on-brand with
**zero** WebGL.

### Mobile & low-power rule (hard)
**No three.js** when any of: viewport < 760 px, `deviceMemory < 4`, `save-data`,
coarse-pointer-only, or `prefers-reduced-motion`. The static fallbacks render
instead. Detect once on load; never swap mid-session.

### 3D frame-time budget
- **< 6 ms GPU/frame on integrated GPUs** (Iris Xe / Vega class) for scenes A–C;
  D only ships if it holds this on target hardware.
- **DPR cap `min(1.5, devicePixelRatio)`**; sky plane renders at **0.75×**
  internal scale, upscaled.
- Pause (`renderer` stops its loop) when the active scene scrolls off-screen.
- three core chunk target ≲ **140 KB gz**, tree-shaken, no unused loaders; split
  from first-load. If the chunk can't stay lean, scene A (raw shader) can run on
  hand-rolled WebGL with **no** three.js at all — prefer that if three bloats.

---

## 6. Motion tokens (additions to spec.md §4)
| Token | Value | Used for |
|---|---|---|
| `cursor-ring` | spring **0.28 / 0.72** | trailing ring |
| `cursor-dot` | spring **0.10 / 1.0** | dot |
| `cursor-morph` | 180 ms `cubic-bezier(.16,1,.3,1)` | ring state change |
| `bubble-in` | 140 ms `cubic-bezier(.16,1,.3,1)` | cursor label |
| `magnetic-return` | spring **0.40 / 0.70** | magnetic release |
| `word-reveal` | 680 ms ease, stagger 60 ms | split-word headline |
| `dawn-wipe` | 320 ms ease | section / page wipe |
| `parallax` | rates 0.05 / 0.12 / 0.20 / 0.30 | sky depth layers |
| `mark-draw` | ~700 ms (≤1.2 s total) | intro reveal |
| `cam-parallax` | spring **0.30 / 0.80**, ±6°/±4° | 3D pointer parallax |

Springs are iOS `response / dampingFraction` (seconds / ratio); convert with
`ω=2π/response, k=ω², c=2·ζ·ω` (same convention as the Cue spec).

## 7. Budget & honesty (unchanged, hard)
LCP = the headline. First-load JS ≤ 60 KB (cursor + reveal + rail + Lenis + router
only). three.js, the demos, the lightbox, the sky shader are **lazy, code-split,
deferred, skippable**. Everything animated is transform/opacity; reduced-motion
turns **all** of it off (instant cursor, no parallax, no reveal, no wipe, no 3D).
Honest copy per spec.md §6 and `release-notes-v2.0.md`: preview (no version),
**four** themes, no cut features, Based-on-Zen / MPL / Gecko in the footer.
