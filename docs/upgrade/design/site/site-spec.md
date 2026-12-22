# Aki website — design spec

Written for: the site devs (repo `MithunSidhaarth/aki-website`, React 19 + Vite +
motion + lenis + three + animejs). Mockups are the visual truth — port them, don't
reinterpret. Same bar as the sidebar: no UX mistakes, measure everything.

**Mockups (this folder):** `site/hero.html`, `site/features.html`, `site/download.html`,
shared tokens in `site/site.css`. Render: `node _tools/shoot.mjs site/<page>.html shots/x.png 1440 <light|dark>`.
Shots: `shots/site-hero-{light,dark,mobile}.png`, `shots/site-features-{light,dark}.png`,
`shots/site-download-{light,dark}.png`.

---

## 1. Honesty is the brand — copy rules (hard)

The site's angle IS honesty ("Only claims what it does"). Copy comes **only** from
`docs/upgrade/release-notes-v2.0.md` (on `docs/upgrade-notes`) and
`docs/aki-features.md`. If it isn't in those, it doesn't go on the site.

**Never claim** (cut or not built — the Manager's list + the release notes):
- "Zero ads" / "blocks all ads" → say "ad and tracker blocking built in"; name the
  limits (server-inserted & sponsor-read ads, YouTube **not verified**).
- **Rewind, Page Watch, Capture studio, Ghost spaces** — not implemented.
- A **speed booster** — only **Volume boost** ships.
- The **Rail**, **AI memory (Recall)**, **start-theme MCP** — off by default; don't
  present as live features.
- The **Chrome Web Store "Add to Aki" flow**, the **Aki cursor**, **Compare tabs**,
  **"Now playing"** — all cut; keep off the site.
- **"16 themes"** — only **4** ship (launchpad / quiet / columns / board). Say four.
- **Window controls** are optional and the default is **Aki's Dawn dots** — don't claim
  mac traffic lights "on every system."
- No **"macOS / Linux later"** promise and no dated competitor line (e.g. "Arc closes…").
- Don't imply auto-update works (it's a dead placeholder) or that the build is
  code-signed (add the SmartScreen caveat) unless the Manager confirms otherwise.
- The launch animation is **~1.2 s** and skippable — don't oversell it.
- **No version number or SHA on the site.** The download is labelled **"preview"**; don't
  design around a specific version — no tag exists yet.

**Lead with:** ad/tracker blocking (uBlock + strict ETP), calm dawn-as-accent design,
AI off until asked, the Appearance picker, light/fast (~100 MB, Gecko), Android tab
restore. All ship in this build per the notes; the whole thing is still a preview, so the
download page says so plainly.

## 2. Brand

- Mark: dawn squircle + a rising "dawn line" (sunrise). Wordmark: mark + `aki`, bold,
  -0.02em. Keep the "Based on Zen Browser" credit and the Mozilla/Firefox trademark line
  in the footer.
- Dawn gradient `linear-gradient(100deg,#ff9e7a,#ff7eb0 50%,#8d7bff)`; cool accent
  `#59d0ff`. **Dawn is an accent** — the mark, primary buttons, one keyword underline,
  section numerals, soft page glow. Never a full-bleed background fill, never body text.

## 3. Pages

| Page | Role | Mockup |
|---|---|---|
| index (hero) | the pitch + product window + trust strip | `hero.html` ✓ |
| features | scroll story, 6 honest features + "what we didn't ship" | `features.html` ✓ |
| download | platform cards + preview honesty | `download.html` ✓ |
| start-pages | the 4 shipping themes (launchpad/quiet/columns/board) | reuse `src/aki/newtab/thumbs/` |
| about | Based-on-Zen story, team, honesty ethos | — |
| privacy | plain-language privacy page (on-device AI, no telemetry claims only if true) | — |

## 4. Type & layout

System fonts only (no webfont round-trip — protects LCP). Fluid scale via `clamp()`:
hero `clamp(42,7.2vw,96)`, h2 `clamp(28,4.4vw,56)`, lead `clamp(17,1.5vw,22)`, body 17.
Tracking: display -0.03em, head -0.02em. Max content 1200px, gutter `clamp(20,5vw,72)`.
If a display face is wanted later, self-host ONE subset `.woff2`, `font-display:swap`,
preload it — never a render-blocking font.

## 5. Motion tokens (transform/opacity only)

- Easing: enter/settle `cubic-bezier(.16,1,.3,1)`; exit `cubic-bezier(.7,0,.84,0)`;
  spring (mark/badge pop only) `cubic-bezier(.34,1.56,.64,1)`.
- Durations: fast 140, base 260, slow 420, scroll-reveal 640ms.
- **Lenis**: smooth scroll, `lerp ~0.1`, `duration ~1.1`; **disable on
  `prefers-reduced-motion`** and don't hijack keyboard/anchor focus.
- Reveals: `translateY(22px)+opacity` → none on enter (IntersectionObserver, threshold
  ~0.12, stagger 80ms, max ~4 per group). Mockups use this; port to motion/animejs.
- Hero window: a single `rotateY(-9deg) rotateX(3deg)` tilt, flat under 960px. Optional
  parallax on the glow only — compositor-only, tiny amplitude.
- **three.js**: at most a *deferred, behind-first-paint* dawn-gradient backdrop, with a
  static CSS-gradient fallback, **off on reduced-motion / coarse-pointer / low-power**.
  Don't block LCP or the main thread for a decorative mesh. When in doubt, skip it — the
  CSS `--glow` already carries the dawn feel.

## 6. Contrast (measured, WCAG 2.x — all pass)

| Pair | Ratio | Needs |
|---|---|---|
| Light body `#17131f` / bg `#f4f2ee` | 16.34 | 4.5 |
| Light secondary `#524d5a` / bg | 7.31 | 4.5 |
| Light accent/link `#5b46e0` / bg | 5.53 | 4.5 |
| Light meta `#6b6673` / bg | 4.98 | 4.5 |
| Dark body `#f3f0f7` / bg `#0b0a0f` | 17.49 | 4.5 |
| Dark secondary `#b4aec1` / bg | 9.17 | 4.5 |
| Dark accent `#b4a9ff` / bg | 9.45 | 4.5 |
| Dark meta `#8e889c` / bg | 5.78 | 4.5 |
| Button ink `#17131f` on dawn coral `#ff9e7a` | 9.07 | 4.5 |
| Button ink on dawn pink `#ff7eb0` | 7.71 | 4.5 |
| Button ink on dawn violet `#8d7bff` (worst) | 5.58 | 4.5 |

Rule that keeps this true: **dawn-gradient text is banned** (coral fails on paper). The
gradient is a fill under ink labels, or a graphic (mark, underline, numerals). Headlines
are solid `--text`.

## 7. Performance (LCP < 2s) & a11y

- LCP = the headline (system font, no image) → fast by construction. No hero `<img>`;
  the product window is CSS/markup. Inline critical CSS, defer the rest.
- Lazy-load below-fold visuals; `content-visibility:auto` on long feature sections.
- Motion is compositor-only; nothing animates layout.
- `:focus-visible` ring on every interactive; targets ≥ 44px on the site (touch).
- Full `prefers-reduced-motion` and `forced-colors` fallbacks are in `site.css`.
- Dark + light both ship; respect `prefers-color-scheme`, with a manual toggle.

## 8. Not in these mockups (build-side / later)

start-pages, about and privacy pages; real download links + SHA-256; the optional three
backdrop; i18n. The hero's "scroll story" in the mockup uses reveals; the real build adds
Lenis + optional section-pinning per §5.
