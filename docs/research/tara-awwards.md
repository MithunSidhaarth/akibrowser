# Tara: Awwwards bar, out-of-the-box site ideas, palettes, striking widgets

Written for: the CEO, the Designer and Dev 3 (build). Date: 2026-12-30. Research only, no code. Branch `research/tara-v2`.
Builds on `docs/research/tara-widgets.md` and `tara-site-angle.md` (branch `research/tara`).

Tags: **[V]** = read from a page/repo today (URL given). **[D]** = from my memory, not re-checked. **[I]** = my inference or proposal.

---

## 0. Answer first

1. **Correction to my earlier widget doc:** Slint **does** have backdrop blur: `backdrop-blur` on `Rectangle`, Skia renderer only [V, §5]. Tara already uses Skia on Windows. So "no blur-behind in Slint" was wrong. Whether it is in the **1.19** release Tara pins is **unverified** (merged Oct 2026 per GitHub; docs say "unreleased"). Test before the Designer relies on it.
2. **Awwwards bar, honestly:** I could verify the technique for only **4** product sites and **2** case studies, not 15. The award pages state element names ("Preloader", "WebGL warp transition by scroll"), not code. I list 9 more candidates unopened. No pretending.
3. **Best fits for Tara:** (a) premotio-style scroll storytelling with a footer "reveal the app" ending, (b) CSS Wrapped 2026's native stack (scroll-driven CSS, View Transitions, no GSAP), (c) Horeca's "mostly not animating things" perf rules, (d) a *no-WebGL* faux desktop as the hero, (e) Ethiack-style mouse-reactive hero in a cheap 2D form.
4. **Palettes:** four non-gradient, non-glass palettes below, all contrast-checked; two needed fixes (red-on-cream failed 4.5:1).
5. **Widgets:** 10 object-style ideas; 7 survive Slint cleanly, 2 need care, 1 is out.

---

## 1. The Awwwards bar

### 1.1 What I could verify [V]

All from Awwwards detail pages and two articles read today. Awwwards pages give tags and named elements, **not** libraries per effect. "Stack not stated" means the page doesn't say.

| # | Site | Studio / award | Purpose | What the page says about technique | Source |
|---|---|---|---|---|---|
| 1 | **premotio** https://premotio.com | Emotion Agency; SOTD 7 Dec 2026; Developer Award 8.09 | Motion tool for designers | Tags: GSAP, Three.js, Nuxt. Elements: loading animation, **WebGL paper cards with mouse interaction**, **footer and scroll-to-reveal app**, scroll storytelling, **WebGL warp transition by scroll**, interactive pricing. Lenis/shader code: not stated. | awwwards.com/sites/premotio |
| 2 | **Ethiack** https://ethiack.com | Bürocratik; SOTD 12 Dec 2026; Dev Award 7.42 | Security product | Tags: WebGL, Nuxt, Sanity. Elements: **shaders animation with mouse interaction**, interactive diagram, header interaction with code. | awwwards.com/sites/ethiack |
| 3 | **Autopilot** https://launch.joinautopilot.com | OFF+BRAND; SOTD 21 Dec 2026; Dev Award 7.85 | Investment platform | Tags: Webflow, Three.js, WebGL. Elements: **Preloader**, **scroll sequence**, menu transition, footer, carousel. Details: not stated. | awwwards.com/sites/autopilot |
| 4 | **Anime.js** https://animejs.com | Julian Garnier; SOTD/SOTM May 2025; Dev Award 7.84 | Animation library site | Elements: scroll scrubber, lightweight and modular. Own stack: not stated. (It's the library's own site, so presumably anime.js **[I]**.) | awwwards.com/sites/anime-js |
| 5 | **Horeca (Codrops case study)** | upgreight; Codrops 10 Jun 2026 | Webflow marketing site | GSAP + ScrollTrigger + SplitText + **Lenis desktop only**, "no build step"; text scale pinned with **CSS sticky**, one ScrollTrigger deriving progress; card stack via sticky + GSAP for rotate/scale/fade. Perf lessons: *"don't run Lenis on mobile at all"*; use `gsap.set` not `gsap.to` in per-frame handlers; scrub 0.3 looks like 0.1 and costs less; replace GSAP pin with CSS sticky; in-app browsers broke `backdrop-filter`/`clip-path`, so feature-detect. Summary: *"Performance is mostly about not animating things."* | tympanus.net/codrops/2026/06/10/building-horeca-… |
| 6 | **CSS Wrapped 2026 (Chrome case study)** | Bramus & Barry Pollard, 21 Dec 2026 | Chrome's own showcase | Astro 7, vanilla CSS/JS, **no GSAP/Lenis/three**. Scroll-driven animations (view timelines), scroll-triggered animations, **`document.startViewTransition()` for a circular clip-path theme wipe** (falls back to cross-fade), scroll-state container queries, 4-tier scrollspy ladder, **native dialog nav**, a **2D physics footer** (library not stated), AVIF instead of a >1 MB SVG, AV1 video, lazy video, analytics deferred with `requestIdleCallback`, Lighthouse near 100, **every animation gated on `prefers-reduced-motion`**. | developer.chrome.com/blog/css-wrapped-2026-case-study |

### 1.2 Candidates I did **not** open (product status and stack unknown)

VONDER (vonder.ai, SOTD 28 Dec 2026), Griflan Labs (labs.griflan.com, SOTD 9 Dec 2026), Fine Acts (fineacts.co, SOTD 13 Dec 2026), Monument (monument.tv, SOTD 10 Dec 2026), Oryzo AI (oryzo.ai, Lusion, SOTM Apr 2026), MindMarket (mindmarket.com, SOTM Dec 2025), Floema (floema.com, Bürocratik, SOTM May 2026), Terminal Industries (terminal-industries.com, SOTM Sep 2025), Navigate (nvg8.io, Resn, SOTM Apr 2025). Dates and awards are from Awwwards listing pages as relayed by a fetch agent **[V, second-hand]**. Month attributions on some were inconsistent in search results; verify on the site before quoting. **Next step if the CEO wants the full 15:** open each and read its network tab/source; I'd budget 2-3 hours, not minutes.

FWA and Locomotive-type showcases: **not researched** this sprint (no verified data).

### 1.3 Pattern table (what these sites share) [I, built from 1.1]

| Pattern | Where seen | Cheap or heavy | Tara fit |
|---|---|---|---|
| Preloader that is part of the brand, 1-2 s | premotio, Autopilot | Cheap (CSS/SVG) if no assets to wait for | Good: a "boot" that draws the Tara mark then the desktop |
| Scroll storytelling with pinned sections | premotio, Horeca | Cheap with **CSS sticky** + one timeline; heavier with GSAP pin | Good, use sticky |
| Mouse-reactive hero | Ethiack, premotio | Heavy in WebGL, cheap in 2D (transform parallax) | Do the 2D version |
| **Scroll-to-reveal the product at the footer** | premotio | Medium | Excellent: the "footer reveals the real drawer" ending |
| Circular clip-path theme/section wipe via View Transitions | CSS Wrapped | Cheap, native | Great for the Day/Night sky toggle |
| Physics footer | CSS Wrapped | Medium (library) | Optional: icons tumble into the dock |
| Smooth scroll (Lenis) | Horeca | Cheap, but hurts a11y and mobile | **Skip** (see §1.5) |
| WebGL shader hero | Ethiack, Autopilot | Heavy | **Skip** for Tara's "light" brand |

### 1.4 Five best fits for Tara, ranked

1. **premotio's "scroll to reveal the app" ending.** Fits because Tara's whole story is "the app is *under* your windows". Cheap version: a sticky desktop; windows slide off as you scroll; the drawer remains. [I]
2. **CSS Wrapped's native stack** (scroll-driven animations + View Transitions + `prefers-reduced-motion`, no JS library). Fits Tara's "tiny, native" claim and gets Lighthouse near 100 per the article. Caveat: scroll-driven CSS and View Transitions are Chromium/Safari-strong, Firefox partial **[D]**; build a plain fallback.
3. **Horeca's performance discipline:** CSS sticky over pin, transform-only motion, disable smooth scroll on mobile, feature-detect `backdrop-filter`. Cheap and directly applicable.
4. **Ethiack-style hero reactivity, in 2D:** cursor parallax on the wallpaper/clouds layers (transforms only). [I]
5. **Autopilot/premotio preloader choreography:** a 1.2 s mark draw into the desktop, skippable. (Aki's launch animation already did this brief: `docs/aki-features.md` §11; reuse the thinking.)

### 1.5 Perf and a11y budget (premium without the weight) [I, targets not measurements]

| Metric | Budget | How |
|---|---|---|
| LCP | under 2.0 s on a mid Android over 4G **[D: Google's "good" is under 2.5 s]** | The hero is HTML/CSS (no big video above the fold); poster as AVIF/WebP, preloaded |
| JS | under 60 KB gzip total, no framework | Vanilla JS or Astro islands; CSS does scroll motion |
| Page weight first load | under 500 KB, excluding lazy video | Fonts subsetted WOFF2, 2 families max |
| Third-party requests | 0 | Self-host fonts; no analytics or a cookieless one disclosed |
| CLS | 0.0x | Reserve space; no late-loading fonts shifting layout (`font-display: swap` + size-adjust) |
| Reduced motion | **Everything** gated on `prefers-reduced-motion` (CSS Wrapped does this) | Static faux desktop with a "press Alt+Space" button replaces scroll choreography |
| Low-power | `prefers-reduced-data` / `Save-Data` and "battery saver" heuristics: serve poster not video; pause animation off-screen with `IntersectionObserver` | Matches Tara's own idle ethos |
| Smooth-scroll library | none | Native scroll; premium comes from composition, not scroll hijack |
| Keyboard | Alt+Space demo must also work with a visible button; focus rings kept | Never trap focus in the faux desktop |
| Fallback | No JS: static screenshots, all content visible | Progressive enhancement |

---

## 2. Out-of-the-box concepts that make Tara tangible

Ten, ranked by (idea strength x cheapness). All 2D HTML/CSS/JS unless noted. All must carry the label **"Interactive illustration, not the app"** [V rule from `tara-site-angle.md`].

1. **The window you can throw.** Hero is a Windows-style desktop. A big window sits on top. Drag it (or scroll) and the drawer is revealed behind it. *Why:* the wallpaper-layer metaphor in one gesture. CSS transform + pointer events. Cheap.
2. **Peel, not minimise.** Windows peel off like stickers (clip-path corner curl, `clip-path` + gradient). Cheap-medium.
3. **Alt+Space, for real.** Page listens for Alt+Space (preventDefault); the drawer rises through windows; type `vsc`, get ranked results; Enter "launches" with the bloom. Cheap. (Alt+Space may be captured by the browser/OS menu on some systems **[D]**: always offer a button.)
4. **Wallpaper time-travel.** A scrubber along the taskbar moves the Sky through dawn, day, sunset and night; the whole page re-themes via View Transitions. Cheap. The sky is clock-based in the app [V `sky.rs`].
5. **Four layouts as four rooms.** One icon set, four arrangements; icons physically glide between Library, Shelves, Monolith, Ribbon (FLIP animation). Cheap-medium.
6. **Icon style as lighting.** A lamp/cursor light that flips Glass / Frost / Mono per icon as it passes over. Cheap with CSS variables.
7. **"Everything under here" cutaway.** Scroll down and the page cross-sections the desktop: layer 0 wallpaper, layer 1 Tara, layer 2 your windows, labelled like an exploded-view diagram. Cheap (stacked divs with perspective). Strong explainer.
8. **The 8-second honesty meter.** A fake Task Manager row "tara.exe" that sits at a flat line; clicking opens a modal saying "numbers pending real measurements". **Only** with a real measurement behind it; otherwise skip. Brave and on-brand if we have numbers.
9. **Your apps, as a typewritten ticket.** Visitor types five app names; page prints them as a boarding-pass/ticket "Library: Development / Study…" using the real categorise rules (port `categorize.rs` keyword table). Medium. Makes auto-grouping tangible. [I: needs the rules ported; `categorize.rs` is 135 lines [V]].
10. **Build-it-yourself terminal.** CRT-style terminal that types `cargo run --release`, then the drawer boots. Cheap. Doubles as the honest download story until a release exists.

### 2.1 Five unusual final-scene transitions

1. **The reveal:** the last section's page background *is* the desktop; the footer content slides off like a window and the drawer is left on the wallpaper with a single "Get Tara" tile. (premotio-style, cheap.)
2. **Circular sky wipe** (View Transitions `clip-path`, as in CSS Wrapped): the page goes from day to night as you hit the download button; fallback cross-fade.
3. **Windows close one by one:** 5 faux windows stack at the end; the CTA closes them ("x") with satisfying staggered motion until only the wallpaper and drawer remain.
4. **Boot sequence out:** screen "powers off" CRT-style (scanline collapse to a dot) and a start-up chime-free fade into the download card. Suits the CRT palette.
5. **Ticket tear:** the download card is a perforated ticket; scrolling past tears it off, revealing the SHA-256 on the stub. Suits the stationery palette; cheap with clip-path and a mask.

---

## 3. Palettes and type (no purple/pink/teal gradient glass)

**Read of the CEO's board** (screenshot `images/3.png`) [V, I looked at it]: beige pixel-art/ticket stationery with dot-matrix eye; CRT televisions and a red-lit monitor; typewriter "you're invited" envelope on cream; bold condensed all-caps ("WHAT'S INSIDE"); retro blue poster with chunky type; halftone monochrome, calligraphic script on black; "DANGER / DO NOT ENTER" tape; heavy-metal type. Common thread: **flat colour, printed texture, mono/condensed type, one hot accent**, no glass gradients.

Fonts: only open-licence, self-hostable. Licences from memory **[D]**; check each repo's OFL file before shipping.

| | **A. Bone & Ink** (editorial/brutalist) | **B. Phosphor** (CRT) | **C. Chrome Cobalt** (Y2K) | **D. Ticket Stationery** |
|---|---|---|---|---|
| Ground | `#EDE6D6` bone | `#0C0A07` near-black | `#D9DEE5` cool grey | `#F2E9D0` cream |
| Ink | `#161412` | `#E8DCC0` | `#0B1B3A` navy | `#2B2A33` |
| Accent | `#B52A18` signal red | `#FFB000` amber | `#1A44E0` cobalt | `#C23B20` stamp red |
| Muted | `#6B6458` | `#8A7A52` | `#525B69` | `#675F4E` |
| Second accent | none (red only) | none | silver-white highlight | `#1E6B52` ticket green |
| Texture | paper grain, halftone | scanlines, bloom | brushed-chrome bevels (SVG) | perforation, rubber-stamp |
| Display font | **Anton** or **Bebas Neue** (condensed, brutalist) | **VT323** or **Departure Mono** (pixel/mono) | **Unbounded** or **Syne** (wide, Y2K) | **Special Elite** (typewriter) |
| Body font | **Instrument Serif** (large) + **Archivo** (small) | **JetBrains Mono** | **Archivo** or **Inter** | **Courier Prime** + **Archivo** |
| Vibe | newspaper meets danger tape | terminal at 2 a.m. | 2001 iPod ad | a ticket to your desktop |
| Fit to Tara | Strong: honest, light, loud type | Best for "build it yourself" + Sky night | Best for glass-adjacent without slop | Best for the "Get it" / hash stub |

### Contrast (WCAG 2.x ratios, computed today with the standard luminance formula) [V]

| Pair | Ratio | Use |
|---|---|---|
| A ink on bone | 14.78 | body |
| A red `#B52A18` on bone | 5.10 | text ok. (The first pick `#C8321E` was **4.30, fails**; changed.) |
| A muted on bone | 4.71 | small text ok |
| A red `#E5462F` on ink | 4.59 | ok on dark |
| B amber on black | 10.79 | all text |
| B ink on black | 14.53 | body |
| B muted on black | 4.69 | small ok |
| C navy on grey | 12.60 | body |
| C cobalt `#1A44E0` on grey | 5.27 | text ok (first pick `#1F4FFF` was **4.29, failed**) |
| C muted `#525B69` on grey | 5.08 | ok (first pick 4.37 failed) |
| C white on cobalt | 5.80 | buttons |
| D ink on cream | 11.70 | body |
| D stamp red `#C23B20` on cream | **4.40** | **large text/graphics only** (below 4.5); my first pick 3.53 was worse |
| D green on cream | 5.29 | ok |
| D muted `#675F4E` on cream | 5.22 | ok |
| D coral `#FF6A4D` on ink | 5.01 | ok on dark |

Not tested: colour-blind simulation, dark-mode variants, real screens. Red-and-green in D must never carry meaning alone.

**Recommendation:** lead with **A (Bone & Ink)** for the main site; use **B (Phosphor)** inside the "build it yourself" terminal and the night-sky scene; use **D's ticket** as the download card. They coexist because all are flat, textured and mono-friendly. **C** is the riskiest for "AI slop" if it drifts to gradients; keep it flat. [I]

---

## 4. Ten striking, functional widget aesthetics, and Slint's limits

### 4.1 What Slint can do [V: official docs, fetched today; "latest" docs describe an unreleased next version, crate page shows 1.19.1]

| Capability | Finding | Source |
|---|---|---|
| **Backdrop blur** | `backdrop-blur` (length) on `Rectangle`: "Use `backdrop-blur` to blur what's drawn underneath a rectangle". **Skia renderer only**; others draw without blur. Tara uses Skia on Windows [V Cargo.toml]. PR #13821 "Add backdrop-blur to Rectangle, supported by the Skia renderer" merged 9 Oct 2026; femtovg PR #14013 merged 28 Oct 2026 (conflicts with docs). | docs.slint.dev/latest/docs/slint/reference/elements/rectangle/ ; github.com/slint-ui/slint/issues?q=backdrop+blur |
| **Is it in the version Tara uses?** | Tara pins `slint = "1.19"` [V Cargo.toml]. Merge dates (Oct 2026) vs 1.19.x release date: **unverified**. Check `cargo doc` / try the property in a 5-line test. | n/a |
| Drop shadows | `drop-shadow-blur/color/offset-x/offset-y/spread` on Rectangle; "The Vello GPU renderer blurs shadows of opaque backgrounds only." | same Rectangle page |
| Animation | Animatable: `int, float, length, physical-length, color, brush, angle`. `animate` has delay, duration, iteration-count, easing, direction. **`spring` easing exists**: `spring(0.4)`, "Springs maintain velocity on retarget." Two `animate` blocks on one property is a compile error. OS reduced-motion honoured on Windows/winit. | docs.slint.dev/latest/docs/slint/reference/language/animations/ |
| Custom shaders / Canvas | **No shader or Canvas element found.** Low-level: `set_rendering_notifier`, `GraphicsAPI`, `BorrowedOpenGLTextureBuilder` (make a `slint::Image` from an OpenGL texture), unstable `wgpu_*` modules. So custom GPU drawing = Rust code rendering to a texture, shown as an `Image`. Heavy; avoid for widgets. | docs.slint.dev/latest/docs/rust/slint/ |
| **Path** | `fill`, `stroke`, `stroke-width`, `stroke-line-cap`, `stroke-line-join`, `stroke-dash-array`, `stroke-dash-offset`; fill/stroke are `brush` (gradients allowed). **No trim property found.** `point-at(t)`/`angle-at(t)` exist, so a progress ring can use `stroke-dash-offset` instead (my inference). | docs.slint.dev/latest/docs/slint/reference/elements/path/ |
| Gradients | `@linear-gradient`, `@radial-gradient`, **`@conic-gradient`** (dials, sweeps). Negative angles not allowed directly in conic. | docs.slint.dev/latest/docs/slint/reference/property-types/colors-and-brushes/ |
| Transforms | `transform-rotation`, `transform-scale(-x/-y)`, `transform-origin`. Not available for the **software** renderer (Tara uses Skia, fine). | docs.slint.dev/latest/docs/slint/reference/common/ |
| `cache-rendering-hint` | Exists; "Not all rendering backends support this." Use on static widget faces. | same common page |
| Text | `letter-spacing`, `font-weight` 100-900, `font-italic`, `stroke` on Text. **No `font-features`, no variable-font axes found.** Tabular figures can't be forced: mono fonts (Geist Mono, JetBrains Mono) for numeric displays. | docs.slint.dev/latest/docs/slint/reference/elements/text/ |
| `colorize` on Image | image as alpha mask in a colour. Good for mono icons, dot-matrix cut-outs. | elements/image/ |

### 4.2 The ten, with what survives

Data rules from `tara-widgets.md` still apply: offline, no accounts, no polling (update on event or on reveal).

| # | Widget (reference) | What it does (functional) | Slint recipe | Survives? | Effort |
|---|---|---|---|---|---|
| 1 | **Split-flap clock/countdown** (Solari boards, Fliqlo) | Time or "days to exam"; digits flip | Two clipped `Text` halves per digit, `transform-scale-y` animate 0→1 on change with `spring`; only animates when a digit changes (once a minute) | **Yes.** Idle cost zero between flips. | M |
| 2 | **Dials** (Braun/Dieter Rams, Rams T3 radio) | Battery, volume, focus time as needle dials | Circle `Rectangle`, tick marks via `Path` dashes, needle with `transform-rotation`, `spring` easing for a physical overshoot. Dieter Rams look = flat, one orange accent, matte, no gloss | **Yes**, best fit for "Rams" | M |
| 3 | **Record player / now playing** | Spinning platter with album art label; tonearm lifts on pause | Round `Image` clipped by `border-radius`, `transform-rotation` animated **only while playing**, tonearm as rotated `Rectangle`/`Path` | **Yes, with care:** continuous rotation keeps the GPU awake; stop when drawer is behind. | M |
| 4 | **Teenage Engineering OLED** (EP-133/OP-1 style) | Tiny pixel display showing mode, BPM-like numbers, battery | Black rounded rect, **pixel font** (Departure Mono / Silkscreen **[D]** open licences), orange accent, 1-px `Path` lines | **Yes.** Cheapest and most distinctive. | S |
| 5 | **Nothing OS dot matrix** | Clock/day progress/battery as dots | Grid of small circles; opacity from a model (~300 elements OK). `colorize` for cut-out glyphs. Don't use Nothing's own font or marks (licence/trademark) | **Yes.** | S |
| 6 | **Ticket / boarding pass** | Countdown or "next class" as a torn ticket with perforation, stub that tears when done | Rounded rect + perforation as dotted `Path` stroke (`stroke-dash-array`), stub clipped; tear = `transform-rotation` + opacity | **Yes.** Pairs with palette D. | S |
| 7 | **Nixie / VFD digits** | Warm amber glowing digits | Amber `Text` on black with `drop-shadow-blur` glow; pre-rendered glow is cheaper than live blur | **Yes** (palette B). Glow = shadow, not shader. | S |
| 8 | **Analog desk clock / station clock** | Swiss-railway style, smooth sweep second hand | `Path`/`Rectangle` hands with `transform-rotation` | **Partly:** a *sweeping* second hand redraws 60 fps and breaks the idle promise. Tick once per second or hide the second hand. | S |
| 9 | **Polaroid / photo stack** | Pin 3 favourite photos from a local folder; slight rotation, white border | `Image` + border + `transform-rotation` ±3°, drop shadow | **Yes** but local-folder access is a privacy decision; opt-in | M |
| 10 | **Live sound visualiser / reactive oscilloscope** (Rainmeter classic) | Audio-reactive bars | Needs continuous audio sampling and per-frame redraw | **Out:** breaks no-polling/idle; also needs custom GPU/Canvas that Slint lacks | n/a |

**Rainmeter masterpieces** (Enigma, Mond, Gnometer): the lesson is hairline strokes and generous empty space, not live data **[D]**. Apply to dials and rings.

**Glass vs object:** if the CEO says "no AI-slop glass", skeuomorphic/flat object widgets (1-7) are a clean answer. Frost is optional. `backdrop-blur` can be used sparingly, or not at all.

**Priority:** 4 (OLED) and 5 (dot matrix) first (S, distinctive), then 2 (dials), 1 (split-flap), 3 (record player).

---

## 5. Corrections to earlier docs

- `tara-widgets.md` §1/§4 said Slint has no blur-behind. **Wrong**; fixed above. Branch `research/tara-v2` carries a note in that file.
- That doc also said widget animation should avoid "large animated paths" (from memory, **[D]**); not re-verified.

## 6. What I did not verify

- Whether `backdrop-blur` ships in Slint 1.19.x (Cargo.toml pins `1.19`).
- Source/network-tab details of any Awwwards site (only Awwwards page text and two articles).
- FWA, Codrops-other, Locomotive showcases.
- Any LCP/JS-KB numbers on real sites; the budget is a target, not a measurement.
- Font licences, browser support of scroll-driven CSS/View Transitions **[D]**.
- Whether Tara's own build runs these widgets; Tara has not been built by me.

## 7. Sources

- Awwwards: https://www.awwwards.com/websites/sites_of_the_month/ , /websites/developer/ , /websites/product/ , /sites/premotio , /sites/ethiack , /sites/autopilot , /sites/anime-js
- Codrops: https://tympanus.net/codrops/2026/06/10/building-horeca-advanced-motion-design-in-webflow-without-the-performance-trade-offs/
- Chrome: https://developer.chrome.com/blog/css-wrapped-2026-case-study
- Slint: https://docs.slint.dev/latest/docs/slint/reference/elements/rectangle/ , .../elements/path/ , .../language/animations/ , .../property-types/colors-and-brushes/ , .../common/ , .../elements/text/ , .../elements/image/ , https://docs.slint.dev/latest/docs/rust/slint/ , https://github.com/slint-ui/slint/issues?q=backdrop+blur
- CEO board screenshot (local): `images/3.png` in the session temp folder.
