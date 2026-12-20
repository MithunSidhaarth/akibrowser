# Reviewer 1 baseline

Recorded 2026-12-20 on `main` @ `544dfbf` (clean tree). Nothing run here changes product code.

## Test baseline (quality-bar section 6, items 1-2)

| Check | Result |
|---|---|
| `node --test "tools/chrome-compat/tests/*.test.mjs"` | 22 tests, 22 pass, 0 fail |
| `node --test "tools/aki/tests/*.test.mjs"` | 50 tests, 50 pass, 0 fail |
| Pref YAML parse (`prefs/**/*.yaml`, PyYAML) | 52 files, all parse |

Any later fail count above 0, or fewer than 72 passing tests, is a regression.

## Tooling

- Node v22.23.2, Python 3.12.10 (also 3.11.9), PyYAML present.
- Playwright 1.66.1 resolves, but its default Chromium build (1260) is not installed.
  The installed build is chromium-1208 (Chrome 145). Launch works only with
  `executablePath: %LOCALAPPDATA%/ms-playwright/chromium-1208/chrome-win64/chrome.exe`.
  Fix if wanted: `npx playwright install chromium` (about 150 MB download).
- Playwright is installed in the session scratchpad, not in the repo (the repo has no `node_modules`).
- Smoke test: `src/aki/newtab/themes/board.html` at 1440x900 loads with 0 console errors and 0 non-file requests.
  Only one theme at one size was checked. The full matrix (36 theme files, 2 viewports, light/dark, reduced motion on/off) is not run yet.

## Static grep baseline (file counts under src/aki, src/zen/chrome-compat, tools/aki, tools/chrome-compat)

Counts are files matching, not triaged. Compare after changes; new hits need a reason.

| Pattern | Files |
|---|---|
| `eval(` | 0 |
| `innerHTML` | 3 |
| `http://` | 113 (not triaged; likely SVG `xmlns`, must confirm no real cleartext fetches) |
| `Access-Control-Allow-Origin: *` | 0 |
| `TODO` | 0 |
| `console.log` | 2 |

## Not available / not run

- No Gecko engine in the repo, so nothing in `src/` can be run as a browser. Everything is **needs a build to verify**.
- Android lint and unit tests not run (Gradle toolchain not checked yet).
- `docs/upgrade/family.md` does not exist, so I could not read it. Only `quality-bar.md` was applied.
- `docs/style-tokens.md`, named in quality-bar section 4, was not checked.

---

# Follow-ups (2026-12-20)

## (a) Static grep triage

### innerHTML (4 lines in 3 files; earlier count was files)
All four assign string literals or a hard-coded icon table. No page, URL, title or user data reaches them. Risk: none today.

| File:line | Input | Trusted? | Verdict |
|---|---|---|---|
| src/aki/newtab/aki-live-widgets.js:69 | `ICON[name]` from a const table (6 fixed SVG paths) | yes | OK. Would become XSS only if `name` came from outside; add a comment. |
| src/aki/newtab/aki-live-widgets.js:161 | literal SVG | yes | OK |
| src/aki/newtab/themes/launchpad.js:154 | literal markup | yes | OK |
| src/aki/newtab/themes/spatial-sheets.js:34 | literal SVG | yes | OK |

Medium (consistency, not a hole): quality-bar section 2 says "no innerHTML with untrusted data". These are safe, but the rule is easier to enforce with zero hits. Prefer `createElementNS` or `<template>`. Only Medium if the plan's CSP work (C-19) forbids it: a strict CSP does not block `innerHTML` of static SVG, so no conflict.

Related hardening to check in the diff: `dev-index.js:22` puts `p.url` from the bridge into `href` for PR rows. It is set via `el.href`, not innerHTML, but nothing checks the scheme is https. A `javascript:` URL from a compromised bridge source would be clickable. Medium. Fix: allow only `https://` before assigning. (Port titles use `textContent`: safe.)

### console.log (2 files, 7 lines)
All in CLI tools: `tools/chrome-compat/check-manifest.mjs:156-158` and `convert-crx.mjs:120-129`. They are the tools' output. Not shipped in the browser. Verdict: OK, exclude `tools/**/*.mjs` CLI entry points from the grep rule. Shipped code (`src/**`) has zero hits.

### http:// (113 files)
- Almost all of the 113 files match only on the MPL header URL (`http://mozilla.org/MPL/2.0/`). Required by the licence, never change.
- W3C namespace URLs (`www.w3.org/2000/svg` etc.) are filtered out as asked; they are not fetches.
- 6 other hits (6 files), all localhost or a scheme guess, none a fetch of a remote host over cleartext:
  - `aki-live.js:73`, `themes/launchpad.js:54`: user typed `localhost...` gets `http://`, everything else `https://`. OK.
  - `aki-newtab-bridge.js:129`: SQL LIKE pattern `http://%` for history. Not a request.
  - `aki-newtab-bridge.js:406`: `fetch("http://localhost:<port>/")` probe for the Dev themes (ports 3000, 3001, 4200, 5000, 5173, 8000, 8080, 8888), 800 ms abort, `credentials: omit`. Loopback only. Privacy note: it reads the first 20 KB of whatever answers and shows its `<title>`. Runs only when the theme starts with `dev-`. The Dev themes are on the plan's cut list, so this goes away with them.
  - `themes/dev-index.js:19`, `themes/dev-prompt.js:30`: links to localhost. OK.
  - `tools/aki/launch-preview.html:7`: a comment.
- Verdict: no cleartext-HTTP fault.

## (b) Theme matrix (18 themes = 36 files, 2 viewports x light/dark x reduced motion on/off = 144 loads)
Chromium 161 (Playwright 1.66.1 default build, installed with `npx playwright install chromium`), standalone `file://`, 1.2 s settle after load.
Console errors: **0 in every theme.** Third-party requests: **0.** Failed requests: **0.**

| Theme | Overflow | Slowest load | Max layout shift (CLS) |
|---|---|---|---|
| board | none | 102 ms | 0.007 |
| cards | none | 110 ms | 0.099 |
| columns | none | 122 ms | 0.206 |
| deck | none | 88 ms | **0.810** |
| dev-index | none | 55 ms | 0 |
| dev-prompt | none | 51 ms | 0.009 |
| future-orb | none | 44 ms | 0 |
| future-spatial | none | 66 ms | 0 |
| ice | none | 109 ms | 0.224 |
| launchpad | **390 px viewport: scrollWidth 422** | 96 ms | **0.345** |
| quiet | none | 61 ms | 0.035 |
| ring | none | 105 ms | 0.030 |
| shard | **390 px viewport: scrollWidth 492** | 98 ms | **0.555** |
| spatial-carousel | none | 58 ms | 0 |
| spatial-exploded | none | 66 ms | 0 |
| spatial-night | none | 64 ms | 0.003 |
| spatial-orb | none | 46 ms | 0.002 |
| spatial-sheets | none | 61 ms | 0 |

Against the quality bar (section 6 item 3, "no overflow, no layout shift"; CLS above 0.1 is "needs improvement" in Core Web Vitals, 0.25 is "poor"):
- **launchpad** (a KEPT theme): horizontal overflow at 390 px in all 4 phone combinations, and CLS 0.345. High (visible wrong behaviour). Needs the fix the plan already lists in D section 3.
- **quiet** (KEPT): clean. CLS 0.035.
- **columns** (KEPT, becomes Spaces): CLS 0.206, above the 0.1 line. Medium.
- **board** (KEPT as light variant): clean.
- deck, shard, ice, cards: failing, but all on the cut list, so no action beyond deletion.
- Load times are tiny because the page is local with no data bridge. They say nothing about a real build.
- CLS here includes the entrance animation reflow with motion on. The max is across all 8 combinations, so it does not show which combination caused it. The sim harness (tools/aki/sim) will report it per combination.

Not covered by this run: contrast ratios, empty vs sample states, whether key hints have handlers. Those go into the sim harness.

## (c) docs/style-tokens.md
Exists (72 lines) but it is **Zen's** token-pipeline doc ("Zen design tokens"): JSON tokens managed in Tokens Studio, generated into `src/zen/common/styles/zen-tokens.css` by `npm run tokens`. It defines no Aki values itself. Findings:
- Aki's own CSS does not use a token file: 53 distinct `var(--aki-*)` variables across `src/aki`, defined ad hoc. 8 files reference `var(--zen-*)`.
- So quality-bar section 4 ("spacing, radii, type from the tokens in docs/style-tokens.md") cannot be checked as written. There is no Aki spacing/radius/type scale to check against.
- Ask for the Manager: either name the "approved successor" (the plan mentions reconciling the palette to `docs/brand.md` and defining it once as CSS variables) or I check against `docs/brand.md` plus a short Aki scale that Dev 1 defines. Until then I will flag magic numbers only where the same value is written differently in sibling files.
