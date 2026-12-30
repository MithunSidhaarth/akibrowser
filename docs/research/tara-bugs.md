# Tara — live bug list

Reviewer 1 owns this. Ranked, live. App = Slint build `dev1/tara-foundation`
(read-only, fetched). Site = assembled Almanac in `work\tara-site` (my own copy).
Status: OPEN / FIXED / WONTFIX / NEEDS-BUILD. Last updated 2026-12-31.

Severity: **Blocker** (ship-stopper) · **High** (must fix before done) ·
**Medium** (should fix) · **Low/nit**.

> Harness/method: static code read for the app; headless Chromium (the installed
> playwright) + axe for the site, served from my own copy. GUI render of the app
> and Slint theming are **NEEDS-BUILD** — not seen here.

---

## OPEN — Site

| # | Sev | Area | Defect | Repro | Owner | Status |
|---|-----|------|--------|-------|-------|--------|
| S-1 | Medium | a11y | **Heading-order skip**: document goes H1 → **H4** (hero "Layout/Icons/Background" are `<h4>` before any `<h2>`), then H2s later. WCAG 1.3.1 / axe `heading-order`. | Load `site/index.html`, dump `h1..h6` order | Dev 3 / Designer | OPEN |
| S-2 | Medium | perf / bytes | **`three-hero.min.js` + `anime.min.js` vendored but UNUSED** (`window.THREE` absent, no 3D canvas; `site.js` header says "No WebGL"). Dead JS payload, and the brief's three.js hero object is unmet. Likely a big chunk of Dev 3's **TBT 2,480 ms**. | `[...document.scripts]` lists neither; grep `THREE`/`webgl` → none wired | Dev 3 / Designer | OPEN — decide: implement the 3D object, or delete the libs + their licence files |
| S-3 | Low | a11y | **No-JS keeps `<html class="is-loading">`** (JS never removes it). Content still shows (nav + h1 visible), so not a hard fail — but confirm the loader CSS never hard-hides content when JS is off/slow. | Load with JS disabled | Dev 3 | OPEN (verify) |
| S-4 | Low→TBD | a11y | **color-contrast**: Dev 3's Lighthouse flagged it open; my axe re-run pending (CSP blocked the first injection — see note). Hero/nav/material colours I computed all pass (≥4.89 widgets, nav ink-on-bone 15.4:1). Need the exact failing nodes. | axe `color-contrast` with `bypassCSP` | Dev 3 | IN PROGRESS |

**Site — verified CLEAN / PASS (not bugs, logged so they're not re-checked):**
0 third-party requests (CSP `connect-src 'none'`, offline reload works); 0 page
console errors (the one seen is my *own* axe injection correctly blocked by the
strict CSP — good); nav visible on first paint and with JS off; reduced-motion
doesn't stick the loader; honesty rules hold (no Download button, "no download
yet · build it yourself", no Win10 claim, no CPU/RAM, "Illustration… Sample
data" labels, fonts OFL, vendor licence files present for GSAP/Lenis/anime/three).
**Hero anti-slop = PASS** (all X1–X7 clear: real product shown + labelled,
asymmetric, concrete copy "Alt+Space, type, Enter", Tara's own icons, print-almanac
texture; restrained warm accent on-brand with the dawn palette).

## OPEN — App (Slint)

_None found in this pass._ Static review of `dev1/tara-foundation @ 47c367c`:

- **Launch is injection-safe** — `ShellExecuteW("open", "shell:AppsFolder\{id}")`
  uses a system-enumerated AppUserModelID as a path arg (no shell string, no flag
  injection); `restart()` spawns `current_exe()` only. No user free-text reaches a
  command line. (Browser-open / typed-URL path is NOT in this build yet — brief
  item C; I'll gate it against the security bar when it lands.)
- **No reachable panic on user input** — countdown date: `let Ok(target) =
  NaiveDate::parse_from_str(&s,"%Y-%m-%d") else { fallback; return }`; clock offset
  returns `Option`; month-grid `.unwrap()`s all operate on a valid `NaiveDate`'s own
  `year()/month()`; config corruption → `config.bad.json` + defaults.
- Already PASS (reviews 1–3): atomic config save, idempotent widget migration,
  `IN_FRONT` rest rule (both timers), privacy (no titles logged/persisted), a11y
  roles, Windows compile-out, `contrast.rs` guard (now incl. light-pane, `02e0ec7`).

Low/theoretical: `month_update` computes `today + Duration::days(month_off)`; an
absurd `month_off` (billions of next/prev clicks) could overflow `NaiveDate` and
panic. Not reachable in practice. **Low, WONTFIX unless the step is unbounded.**

## NEEDS-BUILD (cannot verify without the running app / a Slint build)

- Widget GUI render vs mocks (W1), overlap/clip at S/M/L in Library/Shelves (W2),
  Shelves <1264px hide (W3), CPU-hidden≈0 over 60 s (W5), OS reduced-motion freeze
  (W6) — all on the QA-1 checklist for the CEO's run.
- CEO screenshot bugs from the brief (navy-slab widgets vs frosted folders; Day-arc
  "02 00" no colon + low arc; Most-used empty lower half; moon sprite over the
  Social label; widgets overlapping) — these are what **Dev 1's material drop (A)**
  must fix; re-check on the build screenshots.
- Ember/Terminal/Dawn as rendered in Slint (specs gated on mocks — see gate log).
- csage privacy (drop 4): when built, grep that it opens only a local usage
  cache/store — **no credential/token/keychain path**, no network — per the
  Manager's approved terms.

---

## Gate log (PASS/FAIL per drop, against `tara-acceptance.md`)

| Drop | What | Verdict | Notes |
|------|------|---------|-------|
| Designer 1 | material spec (`v3/material.html`) | **PASS** (mock) | recipe one-material; fg2 .80 worst **4.89:1** (white/dawn), light **7.13:1**, old folder **3.79:1** sub-AA (the thing fixed) — all reproduced in python. Slint render NEEDS-BUILD. |
| Designer 2 | Ember look (`v3/themes.html`) | **PASS** (mock) | text 16.7 / text-2 9.05 / accent 5.32 / on-accent 5.45, edge 2.56 decorative — all exact; no scan/blink confirmed. |
| Designer 3 | Terminal look (same page) | **PASS** (mock) | text 16.0 / text-2 10.7 / accent 15.3, edge 3.03 (AA-large); mono-everywhere, bracketed headers, static scanlines, reduced-motion no-blink, reduce-texture toggle — all confirmed. |
| Designer 4 | Ember v2 + csage/screen-time/favorites (`v3/ember.html`) | **PENDING** | csage build-condition (local cache only, no tokens/creds/network, names hidden default); small-red-text contrast claims to verify. |
| Designer 5 | type system (`v3/type.html`) | **PENDING** | payload 0.57 MB OK (<1.5); **Indic (Kannada/Devanagari/Tamil/Telugu) fallback UNVERIFIED — needs build**; Bricolage reserved-font-name rule unchecked. |
| Dev 3 | site assembly (v4 Almanac) | **PASS w/ fixes** | S-1 (heading-order) + S-2 (dead three/anime) + S-4 (contrast nodes) above. Identity: v4 **is** the v2 Almanac look (bone paper, almanac framing, same type) — not concept A. |

> Theme-mock caveat: `themes.html` Dawn uses `backdrop-filter:blur(20px)` — **mock
> only**; the shipped Dawn must use the baked material from `material.html` (no live
> blur), per the v1 "baked frost" rule. Don't port the blur to Slint.
