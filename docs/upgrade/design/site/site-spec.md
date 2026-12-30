# akibrowser.tech: final site spec (new Aki brand)

Written for: Dev 3 (repo `MithunSidhaarth/aki-website`, React 19 + Vite + motion + lenis + three + animejs). Copy files, do not redraw. This replaces the v3 spec (kept as `site-spec.v3-old.md`). Nothing here has been built or checked on the live site; mocks are static pages rendered in Chromium.

## 0. Decisions to know before you start
1. **Visual truth is the v6 set** in `site/immersive/v6/` (the dark, first-light look: giant mixed-weight headline, one glass object, dawn field). Where v6 has no file for a page, `v5` is the base and I list the edits. The old v3 mocks (`site/hero.html` etc., light/dark paper) are superseded.
2. **The logo is a file, never a drawing.** The v5 mocks inline-redrew the mark with slightly different stops (`#ffb38f … #9b7bff`). The brand mark is `aki-mark.svg` (`#FF9E7A → #FF7EB0 → #8D7BFF`). Use the file in the nav and everywhere.
3. **Gradient text rule (changes from v3).** The old "no gradient text" rule was for light paper. On the dark site, dawn-gradient text is allowed for one display phrase per page at 56 px or larger (min contrast of the gradient stops on `#07050c`: coral 9.3, pink 7.3, violet 6.0, all above 4.5). Never for body text, never on a light background.
4. **Stats rule.** The brief asked for several figures I cannot support. See §3: Resolved with the Manager on 2026-12-30: release is "Aki 2.0.1 preview", the 100 MB size is allowed because the release publishes it, "strict" is not used.

## 1. Pages, and the mock for each

| Page | Mock (visual truth) | Edits to the mock |
|---|---|---|
| Home | `immersive/v6/hero.html` + `story.html` scroll chapters from v5 | none for hero. Story: use the four chapters in `features.html` order, no numbers |
| Features | `immersive/v6/features.html` | MB estimate and tracker counts removed (the slider now shows "N tabs are resting") |
| Start pages | `immersive/v6/start-pages.html` | "128 trackers blocked" replaced by "Ad blocking is on" |
| Download | `immersive/v6/download.html` | v6 is final: Aki 2.0.1 preview, Windows only, Android disabled |
| Privacy | `immersive/v6/privacy.html` | copy kept; absolute telemetry and tracker claims softened (see §3) |
| About | `immersive/v6/about.html` | copy kept; "ads and trackers don't load" softened to "fewer load" |
| Footer (all pages) | `immersive/v6/footer.html` | real URLs for source, licence, notices |

All v6 pages: in-page sample data (names, tab titles, "Good morning") is decoration and is labelled sample where it looks like data. Real product screenshots from the smoke harness replace the glass-object art only when they exist and are approved. Until then keep the mocks.

## 2. Brand files (copy these, with exact paths)

Source of truth: `docs/upgrade/design/site/assets/` (copied from `icon/package/`, the same masters the browser uses). Destination in `aki-website`: `public/` (confirm against the repo layout; I have not seen it).

| Use | File | Notes |
|---|---|---|
| Nav mark (and any inline logo) | `site/assets/aki-mark.svg` | 26 px in the nav, gradient built in. Use as `<img>` or inline the file's markup unchanged |
| Wordmark on dark | `site/assets/aki-wordmark-white.svg` | footer and OG only; the nav shows the mark plus the text "aki" as in the mock |
| Favicon (modern) | `site/assets/favicon.svg` | the small plate (pink tile, ink "a"), built to stay legible at 16 px |
| Favicon (legacy) | `site/assets/favicon.ico` | 14-frame ICO from the browser package (it is `firefox.ico` renamed; the name is a build-system leftover, the art is the Aki plate) |
| Apple touch icon | `site/assets/apple-touch-icon.png` | 180 x 180, full-bleed square, no rounded corners (iOS rounds it) |
| PWA / Android icons | `site/assets/icon-192.png`, `icon-512.png` | |
| Open Graph / Twitter card | `site/assets/og-image.png` | 1200 x 630, rendered by `_tools/build-site-assets.mjs` |
| Large product art | `site/assets/icon-256.png` | only if a page wants the plate large |

HTML head:
```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:image" content="https://akibrowser.tech/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#07050c">
```
Alt text for the nav mark: empty (`alt=""`) since "aki" text sits beside it.

## 3. The facts (stats), with sources

Only these may appear. Anything not in this table does not go on the site.

| Fact | Allowed wording | Source | Status |
|---|---|---|---|
| Release | "Aki 2.0.1 preview" (tag `v2.0.1`) | Manager decision, 2026-12-30; asset `Aki-Setup-2.0.1-win64.exe` | OK. Show it on the Download page and in the page title. Hero keeps "Preview build" |
| Platform | "Windows 10 and 11, 64-bit" | Manager confirmation | OK |
| Installer size | "100 MB" | the release publishes `Aki-Setup-2.0.1-win64.exe` at 99,992,578 bytes (99.99 MB decimal, shown as 100 MB) | OK **because the release publishes it**. Use the same number on Download and in the hero facts; if the file is rebuilt, update both from the release page. No other MB figures anywhere |
| Start themes | "Four start pages" (Quiet, Launchpad, Columns, Workbench) | CLAUDE.md §4 | OK |
| Default spaces | "Three spaces: Job, Work, Home" | CLAUDE.md §4 | OK |
| Tracking protection | "Tracking protection is on" | prefs | **"strict" dropped**: `prefs/zen/aki-features.yaml` says not to advertise strict until a build confirms the category is locked |
| Ad blocking | "uBlock Origin is bundled and on by default, including private windows" | `policies.json` plan decision G | Written, needs a build; state YouTube is not verified on the Privacy page |
| Idle tabs | "Idle tabs rest when memory runs low" | Sleep Saver | counts tabs only; never MB |
| AI | "Off until you switch it on" | W6 | OK |
| Updates | "Aki does not update itself yet" | dead update URL | keep until update infra exists |
| Signing | "The installer is not code-signed" | Manager | keep with the SmartScreen steps |
| Telemetry | "Telemetry and data reporting are off by default" | `configs/common/mozconfig` (`MOZ_TELEMETRY_REPORTING` empty) | OK. The mocks also said "nothing is sent back" and "nothing is phoning home"; both are removed from the v6 copies, because a browser still contacts update, safe-browsing and extension services |

Never: "zero ads", "ad-free", "blocks all ads", tracker counts, MB figures other than the published installer size, Mac or Linux promises, Android download links (Android is "not yet"), the Rail, Recall as a headline feature, anything cut in RC1.

## 4. Rules (unchanged and enforced)
- **Baked frost only.** No `backdrop-filter` or blur on any layer that moves, rotates or scrolls. The glass object is gradients and inset shadows, as in the mock.
- **Compositor-only motion**: transform and opacity. No animated layout.
- **Reduced motion**: no pointer orbit, no scroll camera, no parallax, no Lenis; static composition.
- **three.js hero stays lazy**: load after first paint via dynamic `import()`, only when motion is allowed, pointer is fine and no low-power signal. CSS hero is the baseline and the LCP; the headline is HTML and system font. Static CSS fallback must look finished.
- **Contrast AA**: muted text `#8c82a0` on `#07050c` 5.61; dim `#c3b8d4` 10.74; button ink `#1a1020` on coral 9.15 and on violet 5.86; amber `#ffc879` on card 11.79. Text over the pink bloom must be checked at its brightest point.
- **Focus**: 2 px `#59d0ff` ring, offset 3 px, on every link and button; targets at least 44 px on touch.
- **Keep on the Download page**: unsigned-installer note with SmartScreen steps, SHA-256 block with Copy and the `Get-FileHash` line, and "Aki does not update itself yet." The size line appears only when a real size is published.
- **Footer**: "Based on Zen Browser", the independence and Firefox trademark line, MPL 2.0.

## 5. Layout and type (from the mocks, so you do not guess)
System fonts. Display: weights 200 / 800, tracking -0.055em, line-height .82-.86, size `clamp(44px, 9vw, 138px)` thin, `clamp(60px, 13vw, 188px)` black. Mono labels 11 px, tracking .2em. Body 17. Spacing scale 4, 8, 12, 16, 24, 32, 48, 64. Mobile breakpoint 860 px: nav collapses to logo, Download pill and menu; hero stacks (headline, glass object, lead, buttons, facts).

## 6. Acceptance checklist
1. Every logo, favicon and OG file comes from `site/assets/`; no redrawn mark anywhere (search the code for `stop-color="#ffb38f"`; it must be zero hits).
2. No string in §3's "never" list appears; search for `GB`, `strict`; `MB` only as the installer size,, `trackers blocked`, `Android` (only as "not yet").
3. 1440 and 390 px screenshots of all six pages: no overlap, no horizontal scroll.
4. Lighthouse mobile: LCP under 2.5 s on throttled 4G with the three.js chunk blocked.
5. Reduced-motion pass and keyboard-only pass.

## 7. What I could not check
The live repo structure and current copy; real-device performance; whether the Privacy and About telemetry lines should say more or less; whether the SHA-256 value is final (take it from the release page, never type it by hand).
