# Aki site — immersive redesign (v3) spec

The v2 site was fast but read as a downgrade from the live
[akibrowser.tech](https://akibrowser.tech): it dropped the immersive dawn
atmosphere, the 3D mark, the sun-rise scroll and the motion. This brings the
ambition back **at Awwwards level**, keeps the perf rules, and keeps the copy
honest. Dev 3 builds from this. **Do not go live until the CEO approves the look.**

Mockups beside this file, all built & rendered clean (dark, 1440, reduced-motion):
`hero.html`, `story.html`, `start-pages.html`, `stats.html`. Shots in
`site/immersive/_*.png`. Render:
`node _tools/shoot.mjs site/immersive/<f>.html out.png 1440 dark "dawn=0.2"`.
Static poses: `story.html?scene=0..3&d=0..1&theme=<id>`,
`start-pages.html?active=0..3`, `stats.html` (count-up freezes under reduced-motion).

---

## 1. What the live site does — keep / drop / fix

Captured from the live site (8 canvases, Lenis smooth scroll, no three.js/gsap —
the sky is **custom canvas**, not a heavy WebGL engine). Page by page:

| Live element | Verdict | Why |
|---|---|---|
| Dark immersive dawn atmosphere (deep aubergine → warm horizon) | **KEEP** | this is the feel the CEO wants back |
| 3D glossy dawn "a" mark, floating, mouse-reactive | **KEEP** (as lazy image / CSS) | the signature centrepiece |
| "Move up to raise the sun" — scroll raises sun, dark→light | **KEEP** | the signature interaction |
| Monospace micro-labels (`AKI · 曦 — DAWN`, `ENGINE GECKO · BASED ON ZEN`), section numerals `01` | **KEEP** | the editorial, technical texture |
| Dawn-gradient headline accent ("first light.") | **KEEP** | on-brand, high-contrast on dark |
| Lenis smooth scroll | **KEEP** | off on reduced-motion |
| Scroll-driven device mocks (floating phone, morphing browser) | **KEEP** | the product story |
| 3D "hall / fanned hand" of start-page cards | **KEEP as 3D CSS fan** | iconic — but see fix ↓ |
| Glossy dawn wordmark footer | **KEEP** (lazy image) | strong close |
| "SOUND OFF" ambient-audio toggle | **DROP** | UI sounds were cut in the build; don't imply audio is a product feature. (A silent site is fine.) |
| **"Sixteen ways to begin" / "16 designs"** | **FIX → FOUR** | the build ships **4** start themes (Launchpad, Quiet, Columns, Board). Never claim 16. |
| **"Aki 1.0 preview 1"** | **FIX → "preview"** | no version/tag exists; label "preview", no number |
| 8 always-on canvases | **FIX → 1 lazy canvas max** | perf: see §5. Most of the feel is CSS; canvas is an optional enhancement |
| Any cut-feature claims (Rewind, Page Watch, booster, etc.) | **DROP** | honest-copy rules, §6 |

**Net:** keep every bit of the *feel* (dark dawn, 3D mark, sun-rise, mono
texture, scroll story, card fan, smooth scroll); fix the two false claims
(16→4, 1.0→preview); cut the sound feature and the 8-canvas weight.

---

## 2. Direction

Dark, immersive, dawn. Night-before-dawn deep aubergine (`#0a0710`) warming to a
coral horizon as you scroll. Dawn gradient (`#ff9e7a→#ff7eb0→#8d7bff`) is the one
accent — the mark, the headline word, section numerals, primary buttons. Cyan
`#59d0ff` for technical labels. Monospace micro-type for the editorial texture,
a big tight sans for headlines. **Dawn is light on dark, never a flat fill.**
Mono micro-labels use `--mute #8c82a0` (≈5:1 on the dark glass — AA for small
text); don't drop label colour below that. The brand mark everywhere is the Aki
"a" (bowl + stem), never the retired arc.

---

## 3. Pages

### Hero (built — `hero.html`)
Dark dawn sky (CSS: deep radial base + a rising `.sun` bloom + 3 drifting dawn
blobs `screen`-blended + grain + vignette), a glossy **Aki "a" mark** (brand
bowl+stem from `branding-src/aki-mark.svg`: gradient body + self-shadow +
specular + outer glow, floating, mouse-parallax — *retired "Dawn arc" shape is
gone*), dawn-gradient headline "The web, at **first light.**", mono labels
(`AKI · 曦 — DAWN` / `ENGINE GECKO · BASED ON ZEN · PREVIEW`), honest lead
(rests tabs / blocks trackers / start page), CTAs (Windows · Android),
meta (`INSTALLER ~100 MB · PREVIEW BUILD`), nav dawn-meter, one `↓ SCROLL TO
RAISE THE SUN` cue (scrolling down raises it). Eyebrow kanji removed.
`--dawn` (0 night → 1 risen) drives the sun height + a warm horizon; scroll
raises it. Everything transform/opacity; reduced-motion freezes it.

### Scroll product story (`story.html`)
One pinned **browser mock** that morphs through the real features as you scroll,
while the scene completes the **dark→light** sun-rise:
1. **Sidebar** — the calm dawn sidebar (Dawn dots, spaces, resting tabs).
2. **Spaces** — the space pills slide; the active space colour tints the chrome.
3. **Sleep Saver** — tabs dim to "resting", the "N tabs resting · ~X freed" note.
4. **Start themes** — the start page cross-fades through the **four** real themes.
Numerals `01–04`, mono captions. The morph is cross-faded fixed-layout states
(never scaled/reflowed) + the shared browser frame translating — compositor-only.

### Start pages (`start-pages.html`)
"**Four** ways to begin." A 3D **fanned hand** of the four theme cards (CSS 3D
`rotateY`/`translateZ`, cheap), glide to browse, click to bring one forward
full-size. A **live theme switcher** (Launchpad / Quiet / Columns / Board) swaps
the featured card and recolours the page accent. Themes: Launchpad / Quiet /
Columns / **Workbench**. Honest: four, not sixteen.

### By the numbers (`stats.html`)
Kept and upgraded from the live site's count-up stats + "Try it with your tabs"
slider — but **every number is true and labelled**. A 6-card stat band (count-up
on paint, small live visual behind each) + a full-width **tab calculator**
(slider → estimated memory back, animated dot field). Each stat carries a
**Verified / Built / Estimated** chip + one-line "how we know" note:

| Number | Chip | Basis |
|---|---|---|
| **~100 MB** installer, en-US | **Measured on CI** | latest CI build (release, no debug symbols). *Manager's ruling: 88.3 MB was the old d628691 build; current builds ~100 MB. Swap in the exact latest-artifact size when the Manager sends it.* |
| **4** start-page designs | Built | Launchpad, Quiet, Columns, **Workbench** (live site's "16" is false) |
| **402k** ad & tracker filter rules | Verified | uBlock Origin default lists, on by default (Manager measured ~402k network filters in a real run; Dev 3 re-confirms before launch) |
| **0** sends without asking | Built | AI off by default; nothing leaves the page until opt-in |
| **~100 MB** freed per resting tab | **Estimated** | per-tab memory varies by page — labelled an estimate, not a measurement |
| **2.0** Aki for Android | Built | GeckoView + Compose |

No invented speed or memory numbers. Dropped the live site's stale "macOS and
Linux later". The calculator assumes **about two in three idle tabs rest at
~100 MB each** (18 tabs → ~1.2 GB), states that on screen, prefixes output `~`,
and chips **Estimated · ~2 in 3 rest · ~100 MB each**. The four theme names are
**Launchpad, Quiet, Columns, Workbench** (not "Board").

### Features / Download / About / Privacy
Carry the v2 honest copy into the dark dawn system: alternating feature rows with
the mark numerals, the "what we didn't ship" strip, the preview download cards
(Windows ~90 MB + SmartScreen caveat, Android APK), Based-on-Zen / MPL / Gecko,
the honesty checklist. Headlines keep the live taglines ("Every feature, up
close.", "Made at first light.", "Private by default. Private by design.") —
they're on-brand and true. Download h1 = "Download Aki · preview" (no version).

**Mobile nav (build task):** the full link row + Download CTA don't fit ~390 px;
Dev 3 to add a hamburger/sheet under ~720 px (the mock keeps the desktop row).
The start-page fan already collapses to a centered stacked deck under 760 px.

---

## 4. Motion spec

**Tokens.** ease-out `cubic-bezier(.16,1,.3,1)`; ease-in `cubic-bezier(.7,0,.84,0)`;
spring `cubic-bezier(.34,1.56,.64,1)` (mark/badge pop only). Durations: fast 160,
base 280, slow 460, reveal 680 ms.

| Effect | Tech | Notes |
|---|---|---|
| Dawn sky (sun + blobs + grain) | **CSS** (keyframe transforms, `screen` blobs) | the baseline; GPU-only; **static fallback** on reduced-motion |
| Optional sky enhancement (fine grain / god-rays) | **WebGL/canvas, LAZY** | loads after headline paints, behind first paint, **skippable**; off on reduced-motion / coarse-pointer / low-power / `deviceMemory<4`; CSS sky is the fallback |
| 3D mark | **lazy image** (pre-rendered WebP) or the CSS/SVG stand-in | mouse-parallax = `transform` via CSS var; float = keyframe |
| Sun-rise / dark→light | **CSS var `--dawn`** driven by scroll | drives sun `translate` + horizon opacity + bg lightness; compositor-friendly |
| Smooth scroll | **Lenis** | `lerp ~0.1`; disabled on reduced-motion; never hijacks keyboard/anchor focus |
| Scroll story morph | **CSS** opacity cross-fade of fixed-layout states + `transform` on the frame | content never scaled/reflowed |
| Start-page fan | **CSS 3D** (`rotateY`/`translateZ`/`translateX`) | 4 cards; drag/scroll = transform |
| Page→page | **View Transitions API** where supported | shared-element morph of the mark/headline; plain fade fallback |
| Buttons | **magnetic** (translate toward cursor, small radius) + hover lift | transform only; disabled on touch/reduced-motion |
| Text | **reveal** (`translateY(24px)+opacity→0`, IO threshold ~.15, stagger 80 ms, ≤4/group) | |
| Stat count-up | **CSS/JS** number tween on IO-enter (ease-out cubic, ~900 ms) | reduced-motion shows the final value instantly (no tween) |
| Tab calculator | **JS**, `input` → dot field + readout | transform/opacity only on the dots; output is a pure text swap; works with keyboard |

**Reduced-motion:** no Lenis, no parallax, no sun animation, no fan rotation, no
text reveal, no magnetic — states are shown in their final form, opacity only.
`forced-colors` honoured.

---

## 5. Frame-time & load budget (hard)

- **LCP = the headline** (system font, no image, inline critical CSS). The dawn
  sky, mark image and any canvas load **after** first paint → zero LCP impact.
- **First-load JS ≤ ~60 KB** (Lenis + reveal/parallax + router). The WebGL sky,
  the 3D mark image, and per-page extras are **lazy, code-split, deferred**.
- **One canvas maximum**, lazy and skippable — not the live site's 8 always-on.
  If it can't hold 60 fps or the device is low-power, it never loads; the CSS sky
  stands in.
- **Everything animated is `transform`/`opacity`.** Nothing animates layout
  per frame (the sky blobs, mark, fan, morph, buttons all transform-only).
- **Budget: 60 fps (16.7 ms/frame), 0 dropped frames** on a mid laptop for the
  hero, the sun-rise scroll and the fan. Measure with the same pixel/HUD method
  used on Cue. `content-visibility:auto` on long below-fold sections.
- Images: the mark + wordmark are pre-rendered WebP, `loading="lazy"`, sized;
  no render-blocking webfont (system stack; if a display face is added later,
  one subset `.woff2`, `font-display:swap`, preloaded).

---

## 6. Honest copy (unchanged, hard)

"Only claims what it does." Download stays labelled **preview**, no version/SHA.
**Four** start themes, never sixteen. No **Rewind / Page Watch / Capture studio /
Ghost spaces / speed booster** (only Volume boost ships) / **Rail / AI memory /
start-theme MCP** as live features. Ad + tracker blocking is "built in" with the
limits named (server-inserted & sponsor-read ads, YouTube not verified). AI is
off until asked. No UI-sound feature. Window controls default to Aki's Dawn dots.
"Based on Zen Browser", MPL 2.0 and the Mozilla/Firefox trademark line stay in
the footer. Source: `docs/upgrade/release-notes-v2.0.md` + `docs/aki-features.md`.
