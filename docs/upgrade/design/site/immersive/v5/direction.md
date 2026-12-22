# Aki site — v5 art direction ("first light, 2030")

The v3/v4 site was a competent dark-gradient site with cards. That's 2024. v5 is
an art-direction reset: **editorial, spatial, material, cinematic** — and still
honest and inside the budget. The built proof is `v5/hero.html` (6-frame filmstrip
`_film-hero-1..6.png`, mobile `_hero-mobile.png`). This doc is the system behind it.

**Golden rule unchanged:** LCP = the headline (HTML+CSS, system font, no canvas
blocks it). Everything cinematic is CSS-first; WebGL is a lazy enhancement with a
CSS/static fallback that is itself the baseline. Reduced-motion and mobile turn
the heavy layer off. Honest copy throughout.

---

## 1. The six axes (what "2030" means here)

1. **Spatial depth** — not flat cards on a gradient. Three real planes: a FAR
   plane with **depth-of-field blur** (the dawn field, 32 px blur, slow
   parallax), a MID plane (the glass object, pointer-orbitable), a crisp NEAR
   plane (type + UI). Parallax rates diverge per plane.
2. **Material** — a **refractive glass object**, not a rounded card: frosted
   `backdrop-filter`, real **edge highlights** (bright light-facing inset,
   dark shadow-facing inset), a **chromatic fringe** (cyan/magenta 2 px edge
   offset), an **inner caustic** bloom, a **specular** streak, fine grain. Type
   is luminous (dawn gradient clip) with a subtle chromatic fringe.
3. **Fluid motion** — a dawn **light field** that drifts and reacts to pointer +
   scroll; **volumetric light shafts**; morphing section transitions
   (shared-element + mask); a **scroll-scrubbed camera** move, not stacked
   sections.
4. **Typography** — editorial scale: giant display words (to ~190 px), **tight
   tracking** (−0.055em), **mixed weights in one headline** (200 thin + 800
   black + italic), mono micro-labels placed by coordinate, generous whitespace.
5. **Composition** — asymmetric and cinematic. The headline **bleeds off the
   left**; the glass object sits off-centre and **crops at the edge**; the giant
   word and the glass **overlap on purpose** (depth). One idea, one memorable
   frame per section.
6. **Smoothness** — spring physics everywhere, 120–165 Hz target, **no layout
   animation** (transform/opacity/filter only).

---

## 2. Palette & type

- **Field:** near-black `#07050c`; aubergine `#1a0f2e`; the one warm dawn source
  low-right. Dawn gradient `#ffb38f → #ff7eb0 → #9b7bff` (104°). Cyan `#59d0ff`
  for technical labels, mint `#6fe3c4` for "safe/verified".
- **Display:** system sans, weights **200 / 700 / 800**, tracking **−0.055em**,
  line-height **.82**. Real build adds **one variable font** (e.g. a grotesk)
  with weight animated on scroll/hover — single subset `.woff2`,
  `font-display:swap`, preloaded; until then the system stack holds the layout so
  LCP never waits.
- **Micro:** mono, 11 px, tracking **.2em**, `--mute #8c82a0` (AA on the field).

---

## 3. The glass material (recipe, so it's reproducible)
```
background: linear-gradient(135deg,#ffffff26,#ffffff08 40%,#ffffff03);
backdrop-filter: blur(14px) saturate(1.4) brightness(1.08);
box-shadow:                                   /* edge light + depth */
  inset 1.5px 1.5px 0 #ffffff80, inset 3px 3px 14px #ffffff2e,
  inset -1.5px -1.5px 0 #00000040, inset -10px -16px 40px #1a0f2e66,
  0 50px 120px #000a, 0 0 0 1px #ffffff1f;
::before box-shadow: inset 2px 0 0 #59d0ff30, inset -2px 0 0 #ff5fa530;  /* chromatic fringe */
+ inner .caustic (blurred dawn radial, screen) + .spec (blurred diagonal highlight, screen)
```
Orbit: `perspective(1400px) rotateY(-13deg + mx·12deg) rotateX(6deg + my·-8deg)`,
pointer-lerped. The WebGL version (below) replaces this with true refraction.

---

## 4. Motion spec (v5 additions; springs are iOS response/damping)
| Token | Value | For |
|---|---|---|
| `cam-scroll` | `--p` 0→1 scrubbed, lerp 0.08 | camera push: object scale 1→1.06, bloom rise, shafts sweep |
| `orbit` | spring **0.30 / 0.80**, ±12°/±8° | pointer orbit of the glass object |
| `parallax-planes` | far 0.05 · bloom 0.12 · object 0.20 · type 0.30 | per-plane scroll rate |
| `field-drift` | 24–42 s loops (CSS) / shader `time` (WebGL) | dawn field flow |
| `shaft-sweep` | rotate + opacity on `--p` | volumetric light shafts |
| `word-reveal` | 680 ms ease, stagger 60, clip-mask rise | split display words |
| `weight-shift` | variable-font `wght` 200↔640 on scroll/hover, spring 0.4/0.8 | kinetic type |
| `section-morph` | 460 ms mask-morph + shared element | section → section |
| `page-wipe` | View Transitions, 320 ms dawn wipe | page → page |

All transform/opacity/filter. `content-visibility:auto` on long sections. Spring
convert: `ω=2π/response, k=ω², c=2ζω` (same as the Cue spec).

---

## 5. Honest WebGL / CSS / fallback matrix

| Effect | CSS baseline (ships, LCP-safe) | WebGL enhancement (lazy, skippable) | Fallback when 3D off |
|---|---|---|---|
| **Dawn field + bloom** | layered radial-gradients + blur (built) | one fullscreen **shader plane** (flowing noise + sun disc) cross-fading in | the CSS field |
| **Light shafts** | blurred gradient strips, `screen` (built) | god-rays in the shader | the CSS shafts |
| **Glass object** | `backdrop-filter` glass + caustic + spec (built) | true **refraction / DOF / chromatic** on a 3D slab (`transmission` material) | the CSS glass |
| **Depth-of-field** | `filter:blur()` on the far plane (built) | real camera DOF | the CSS blur |
| **Camera move** | `--p` transforms on scroll (built) | camera dolly on the scene | the CSS transforms |
| **Type** | gradient-clip + chromatic text-shadow (built) | — (always CSS) | same |

**What is honestly only WebGL:** true refraction through the glass (background
bends), real depth-of-field bokeh, and volumetric god-rays with density. The CSS
versions *evoke* these; the shader *is* them. Dev 3 builds the shader in a lazy
`three.js` (or hand-rolled GL for the sky) chunk — **not** in first-load JS.

**Hard gates (no WebGL):** viewport < 760 px, `deviceMemory < 4`, `save-data`,
coarse-pointer-only, or `prefers-reduced-motion`. Then the whole page runs on the
CSS baseline above — which is already the built hero, so the floor is high.

**Budget:** first-load JS ≤ 60 KB (scroll `--p`, orbit lerp, reveal, cursor,
router). three chunk ≲ 140 KB gz, deferred after idle + first paint. 3D render
**< 6 ms on integrated GPUs**; DPR cap `min(1.5, dpr)`; sky plane at 0.75×; one
shared renderer; one active scene; pause off-screen. 120–165 Hz: spring the
pointer/scroll inputs, never animate layout.

---

## 6. Rollout
1. `hero.html` — **built** (this doc's proof).
2. `story.html` — the scroll-scrubbed camera move through sidebar → spaces →
   sleep → themes, as one continuous dolly (not stacked sections). *next*
3. One inner page (features) in the v5 system — asymmetric chapters, the glass
   object recurring as the "device". *next*
4. Re-skin start-pages / download / about / privacy onto v5 once the CEO signs
   off on the direction.

Honest copy per `spec.md §6` and `release-notes-v2.0.md`: preview (no version),
**four** themes, no cut features, Based-on-Zen / MPL / Gecko footer. No go-live
until the CEO approves the look.
