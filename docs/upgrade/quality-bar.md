# Aki quality bar (acceptance criteria)

Owner: Mithun. Written by the Manager, 2026-12-20. A change ships only if it passes every
section that applies. The Reviewer rejects with file:line and the rule broken.

## 1. Severity (Reviewer uses these labels)
- **Blocker**: crash, data loss, security hole, broken build, a claim that is false, an ad shown.
- **High**: visible jank, wrong behaviour, broken state after restart, accessibility failure.
- **Medium**: inconsistent spacing/type/icon, missing empty/error state, leak.
- **Low**: naming, comment, tiny polish.
Exit rule: **zero Blocker and zero High** to proceed to a build. Medium goes back unless the Manager waives it in writing.

## 2. Code
- Reuse what exists before writing new code. No dead code, no commented-out code, no TODO left behind.
- Simple and documented enough for a 2nd-year to maintain. Comments say *why*.
- MPL header on every file that had one; "Based on Zen Browser" credit untouched; no Mozilla trademarks; update URL stays `.invalid`.
- Every Gecko/Android API used is verified against docs or source (cite it in the commit body if non-obvious). "Looks right" is not verification.
- No `eval`, no `innerHTML` with untrusted data, no wildcard CORS, no secrets or tokens in the repo, no cleartext HTTP, no exported Android component without a reason.
- Anything sending page content off-device asks consent first and says where it goes.
- Startup budget: nothing heavy runs synchronously at window load; lazy-load everything non-essential.

## 3. Motion and feel
- Animate only `transform` and `opacity` (compositor). No layout-thrashing properties.
- One motion spec (durations + easings) used everywhere; no one-off curves.
- Every animation respects `prefers-reduced-motion` (desktop) / system animator scale (Android).
- Target 60 fps; no frame drops on tab open/close, space switch, new tab, sidebar toggle.
- Interruptible: a second click mid-animation must never leave a half-state.

## 3b. Performance budgets (CEO: "fully working and efficient, no bugs or lags")
A change that breaks a budget is a **High** fault. Measure where possible; where it cannot be measured locally, the CI smoke test measures it on the build.
- **Startup**: Aki code adds no synchronous work at window load beyond reading prefs; everything else is lazy (first idle, first use). Target: Aki modules add < 50 ms to first paint vs the same build with them disabled.
- **Idle**: zero timers or polling from Aki code when nothing is happening (no 1 s clocks unless a visible timer runs; no background fetches without a user-visible reason).
- **Main thread**: no single Aki task > 50 ms; no layout reads after writes in loops; no synchronous file I/O on the main thread.
- **Frames**: every Aki animation holds 60 fps on a mid-range laptop (compositor-only properties); no infinite animation.
- **Memory**: Aki window modules < 15 MB combined per window; no listener or map that grows without bound (prune on TabClose/unload).
- **New tab**: start page first paint < 100 ms from a warm profile; no third-party request on load.
- **Android**: cold start to first frame not slower than before the change; no disk write per network event; recompose only what changed.

## 4. Visual and copy
- One icon system: same grid, stroke weight, corner style. No emoji as icons. No childish or decorative icons.
- Dawn palette only for brand moments; neutrals do the rest. No generic purple-glow gradients, no glassmorphism for its own sake.
- Light and dark both designed, contrast AA minimum (4.5:1 text).
- Spacing, radii, type from the tokens in `docs/style-tokens.md` (or its approved successor). No magic numbers.
- Copy is plain, specific and correct. One word out of place = reject. No filler, no exclamation marks, no "supercharge/seamless/powerful".
- No fake data anywhere. Empty state says what is missing and how to fill it.

## 5. Ads and privacy (non-negotiable)
- No ads, no sponsored tiles, no affiliate links, no telemetry for profit, in the product or on its start pages.
- Ad blocking on by default, including private windows, on desktop and Android, with a defined filter-list update path.
- YouTube: report honestly what was tested. Never claim "blocks all YouTube ads" without evidence.

## 6. What the Reviewer must run before sign-off
1. `node --test "tools/chrome-compat/tests/*.test.mjs"` and `node --test "tools/aki/tests/*.test.mjs"`: all green.
2. Pref YAML check from CLAUDE.md section 8.
3. Playwright render of every kept start theme at 1440x900 and 390x844 (light and dark, reduced motion on and off): no console errors, no overflow, no layout shift, no network calls to third parties.
4. Static checks: grep for `eval(`, `innerHTML`, `http://`, `Access-Control-Allow-Origin: *`, hard-coded keys, `TODO`, `console.log`.
5. Check every path in `jar.inc.mn` / `moz.build` / manifest exists.
6. Android: lint and unit tests where the toolchain allows; otherwise read manifest/gradle changes line by line and say so.
7. Diff read line by line. Report: files read, faults found (severity, file:line, rule), what could NOT be run locally.

## 7. Honesty
- Written is not working. Mark everything not run in a real build as **needs a build to verify**.
- Reviewer states plainly what it could not test. The Manager passes that on to the owner unedited.

## 8. Loop
Reviewer faults go to the Manager. Manager routes: approach/design fault -> Researcher 1 -> Developer; plain bug -> Developer.
Repeat until the exit rule holds. Only then run the CI builds (Windows installer, Android APK).

## v2 north star (CEO, 2026-12-21): smoothest + cleanest browser

Every v2 change is reviewed against BOTH. A merge that fails either is sent back.

**Smoothest (performance):**
- Every interaction (hover, press, focus, tab open/close, space switch, Rail fold, panel open) is 60 fps, compositor-only (transform/opacity), 80–360 ms, reduced-motion fallback.
- No frame over 16 ms during an interaction; no layout thrash (measure with frame capture).
- First paint < 100 ms; input response < 50 ms; cold start adds nothing measurable.
- ZERO idle timers/polling (events only). Startup adds < 50 ms.
- No animation of width/height/top/left; translate an inner layer instead.

**Cleanest (visual + product):**
- Tokens only; Dawn is an accent, never a fill; one blur max; system fonts.
- No clutter: no dead features, no placeholder/sample data, no count theatre, no dead links.
- No overlap or clipping at 100/125/150% text and 1366–2560 px widths (audit-layout.mjs).
- Every surface has empty/full/error states; every control ≥ 32 px hit target; contrast per tokens.
- Honesty: nothing claims a feature works that isn't built.

Reviewer gate: a v2 PR states, per screen, the frame-capture result and the audit-layout result, or says "needs a build to verify" with what will be checked there.
