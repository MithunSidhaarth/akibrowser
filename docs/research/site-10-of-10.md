# Aki site: from 4/10 to 10/10 (research)

Evidence tags: **[F]** seen in fetched page content (the fetch tool returns converted text/markdown, so it **cannot see fonts, CSS, motion, scripts or preload hints**); **[S]** read in the site's source (branch `dev3/site-v2`, read with `git show`, no checkout); **[D]** from Dev 3's own docs (`docs/site-baseline.md`, `docs/site-live-audit.md`); **[G]** general web-design knowledge, not verified on these sites; **[?]** unknown.
Not done: I did not render the deployed site (the fetch returned only its `<title>`, because the page is client-rendered, see gap 1), and I did not run Lighthouse. Awwwards listings give no scores or reasons, so I cannot say why any winner won.

## 1. What the reference sites do (observations, not guesses)

| Site | Hero | Story / sections | Product visual | Proof and trust | Speed clues |
|---|---|---|---|---|---|
| **Raycast** [F] | "Your shortcut to everything", Download for Mac + Homebrew | ~10 sections: extension card grid, simulated AI chat, notes, developer section | Hero is a **keyboard built from DOM text keys** with callouts ("99.8% crash-free") [inferred DOM, not video] | ~25 named testimonials, Slack 37k / X 90k counts | `next/image` with `w`/`q` params; YouTube as thumbnail links, not inline players |
| **Linear** [F] | "Where your teams plan, build, and review software", Get started / Contact sales | Numbered 4-step flow Intake, Plan, Build, Review; then sections per product area | Not visible in text | "50,000 companies", named customer quotes (Coinbase, Ramp...) | Machine-facing note + `/llms.txt` for AI agents |
| **Apple MacBook Air** [F] | Three short lines + Buy / Watch the film | ~20 sections, "Get the highlights" first | HLS film plus **start-frame / end-frame / static PNGs** (frame-driven or video with a fallback, inferred) | Spec comparisons | Hashed assets, PNG/JPG; no WebP/AVIF visible |
| **Cursor** [F] | One-sentence H1, three CTAs (Download, Get started, Request a demo) | Features, testimonial block, **changelog on the home page**, recent posts | Hero is one optimized JPG (`w=3840&q=70`) | Compliance line in footer (SOC 2, ISO) | Next.js image optimiser |
| **Zen** [F] | "Productivity at its best" | ~4 short sections: four named features, sponsors, core values | None extracted | Sponsor logos; open-source link | Astro, fingerprinted assets; WebP; sparse page |
| **Arc** [F] | A thank-you / migration page to Dia | Import guide with screenshots, FAQ | HTML mockups with SVG key caps rather than video | Wall of ~40 team signatures | WebP, SVG |
| **Vercel / Resend** [F] | Returned **markdown mirrors for AI agents**, not the marketing page | n/a | n/a | n/a | Both advertise `.md` / agent access |
| **Awwwards SOTD list** [F] | Names and dates only (Dec 2026: Loopsii, Autopilot, Baseline Studio, Dwell, ...). No descriptions or scores | | | | |

Patterns that hold across the ones we could read: **a real or faithful product visual in the hero; a clear numbered narrative; proof that is specific (named quotes, counts, a changelog); one or two CTAs; images served at the right size; and a machine-readable face** (llms.txt, markdown mirrors). What makes them *feel* premium beyond that (type, motion, easing, load choreography) I could not measure [?]; the gaps below use [G] for that.

## 2. Where our site stands (dev3/site-v2)
- Honest copy and the "What we didn't ship" list are a real strength [S: features page].
- v2 was built fast on purpose: system fonts, tiny JS, Lighthouse 97-99 per Dev 3 [D, not re-run]; but it dropped the live site's signature moments (intro loader, dawn sky, ink page transitions, custom cursor) [D] and the CEO reads it as a downgrade [D].
- `index.html` has an empty `<div id="root">`; everything renders client-side [S].
- Hero visual is a stylised HTML mock window, not the real product [S/shots].
- Dependencies: react, lenis [S]. Assets: two 85 KB launch films, four small WebP start-page thumbs [S].

## 3. The 10 biggest gaps and the fix for each
Constraints respected: no live blur or `backdrop-filter`, honest copy, Lighthouse mobile >= 90.

1. **The page is invisible without JavaScript.** Empty `#root`; our own fetch saw only the title; link previews, crawlers, AI agents and Lighthouse FCP depend on JS. *Fix:* prerender every page to static HTML at build (render-to-string in the Vite build, then hydrate); add `/llms.txt` and `.md` mirrors like Linear/Vercel/Resend. *Gain:* faster LCP, SEO, agent-readable. *Measure:* `curl` shows the H1; Lighthouse LCP.
2. **Hero shows a mock, not Aki.** Raycast, Cursor and Apple lead with the real product. *Fix:* real screenshots from a build (the QA smoke harness already takes them) in one device frame, AVIF/WebP with `width`/`height`, preloaded as the LCP image; after load, swap in the existing 85 KB launch film (poster first, `preload="none"`). Label it "preview build". *Risk:* needs a working build; until then keep the mock and say so.
3. **No signature moment.** The live site had an intro and dawn sky; v2 has flat backgrounds. *Fix:* a baked dawn gradient (static layered gradients plus one CSS-animated position shift, **no blur filter, no WebGL**) and a one-time 600 ms CSS reveal of the "a" mark, skipped on repeat visits and for reduced motion; the headline must paint first. *Measure:* LCP element is still the H1; INP/TBT unchanged.
4. **Type is generic (system fonts only).** *Fix:* one self-hosted variable font, latin subset woff2 (about 30-50 KB, budget), `font-display: swap`, metric-matched fallback (`size-adjust`) so CLS stays 0, preload that single file. Tight display tracking for headlines. *Measure:* CLS 0, LCP delta under 100 ms.
5. **Scroll storytelling is just alternating text and picture.** Linear uses a numbered flow; Apple pairs start/end frames. *Fix:** a sticky four-step "a day with Aki" (open, block, rest tabs, tune) using CSS scroll-driven animations (`animation-timeline: view()`) behind `@supports`, plain stacked layout otherwise; drop `lenis` smooth-scroll (it adds main-thread cost [G]). *Check:* scroll-driven animation support in the browsers we target; Firefox support may lag [?].
6. **Demos are pictures, not toys.** Raycast simulates a chat. *Fix:* two tiny interactive demos that are true to the product: (a) **accent picker that recolours the whole page** (Aki's real picker; a few lines of CSS variables), (b) tab-rest toggle with the real "N tabs resting" note. Lazy-load with IntersectionObserver, code-split. Never show a number the product doesn't produce.
7. **Proof is missing, and we must not fake it.** Linear and Raycast use named quotes and counts; we are a pre-release. *Fix (honest substitutes):* a verifiable-facts band (installer size, MPL 2.0, "Based on Zen Browser", SHA-256 of the installer, signing status), an on-page **changelog** (as Cursor does), GitHub link and star count fetched at build time (no runtime third-party call), and promote "What we didn't ship" as the differentiator. No invented testimonials.
8. **Download page doesn't remove doubt.** Unsigned installers trigger SmartScreen (see `docs/research/code-signing.md` in the cue-notch branch). *Fix:* detect OS, show size and checksum, a plain "what SmartScreen will say and why" box until signing lands, an Android QR code, and the install steps in four lines.
9. **Footer and finish are thin.** Raycast/Cursor footers carry product links, compliance, newsletter. *Fix:* real footer columns (Product, Open source, Privacy, Changelog, Code signing policy, Based on Zen credit, licence), per-page OG images, a 404 page, and a consistent light/dark toggle that remembers its choice without a flash.
10. **No performance guardrails, so beauty will cost the score.** The old site scored 38 (three.js 533 KB eager, TBT about 7 s) [D]. *Fix:* put budgets in CI with Lighthouse CI: mobile Performance >= 90 on every page, home JS <= about 100 KB gzip, LCP <= 2.5 s, CLS <= 0.02, TBT <= 200 ms; `content-visibility: auto` on below-fold sections; images with dimensions and lazy loading; heavy effects only after first paint; honour `prefers-reduced-motion`; cache headers already immutable [S: vercel.json].

## 4. Suggested order
Cheap and high impact first: 1 (prerender), 10 (budgets), 4 (font), 9 (footer/OG/404). Then 3 (signature moment), 2 (real screenshots, once a build exists), 5-6 (story and demos), 7-8 (proof and download) as content allows.

## 5. What I could not confirm
Deployed-site rendering and current Lighthouse numbers; the reference sites' fonts, animation libraries and load choreography; why Awwwards winners won; whether CSS scroll-driven animations are safe for our audience. Run Lighthouse and a screen capture on the deployed URL before committing to a plan.
