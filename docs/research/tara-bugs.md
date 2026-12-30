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
| S-1 | Medium | a11y | **Heading-order violation** (axe `heading-order`, moderate — the ONLY axe a11y violation). Precisely: the `<h4>` "Layout/Icons/Background" labels inside the mock **Look panel** (`.lookpanel[role=dialog]`) in `#heroDesk` and `#fdesk` appear with no preceding h2/h3 in their subtree. | axe at 1440 + 390; nodes: `#heroDesk .lookpanel > h4`, `#fdesk .lookpanel > h4` | Dev 3 / Designer | OPEN — those are control labels, not document headings: use a non-heading element (span / `role=presentation`) or `aria-label`, not `<h4>` |
| S-2 | Medium | perf / bytes | **`three-hero.min.js` + `anime.min.js` loaded but UNUSED** (`window.THREE` absent, no 3D canvas; `site.js` says "No WebGL"). Dead JS payload → a chunk of Dev 3's **TBT 2,480 ms**. **CEO wants both kept** (one three.js hero object + anime.js interactions), so NOT delete. | `[...document.scripts]`; `usesThree=false` | Dev 3 (then Designer) | OPEN — **Manager-approved fix**: Dev 3 drops the `<script>` tags until the Designer's hero wires them, then lazy-load three only for the hero with the PNG static fallback (reduced-motion / no-WebGL). I gate that change. |
| S-3 | Low | a11y | **No-JS keeps `<html class="is-loading">`** (JS never removes it). Content still shows (nav + h1 visible), so not a hard fail — but confirm the loader CSS never hard-hides content when JS is off/slow. | Load with JS disabled | Dev 3 | OPEN (verify) |

**S-4 (color-contrast) = PASS.** Independent axe run with `bypassCSP` at 1440 and
390: **0 color-contrast violations** (and 0 for image-alt, link-name, button-name,
label, landmark). Dev 3's earlier "open contrast" does not reproduce on the
assembled site. The only axe violation left is S-1.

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
| Designer 4 | Ember v2 + csage/screen-time/favorites (`v3/ember.html`) | **PASS** (mock) | contrast all exact on lightest glass #47160f: text 13.24 / text-2 7.83 / dim 5.25 / accent-graphics #ff4a2e 4.51 (≥3) / accent-small #ff6a4d 5.34 / on-accent #1a0706 5.50 on #ff3d12; rejected pairs (3.10 light-on-red, 4.51 small #ff4a2e) confirmed. Privacy "hide account names" default ON, "csage not found" calm state, sample data + placeholder-icon label all present. **BUILD-CONDITION (Dev 1):** csage reads only its local usage cache/store — grep that NO credential/OAuth-token/keychain path is opened, no network. |
| Designer 5 | type system (`v3/type.html`) | **PASS** (spec) | trio Geist / Bricolage Condensed ExtraBold (52.9 KB) / Geist Mono; fixed-digit-cell rule for changing numbers is sound; Anton is explicitly "not chosen, fallback only, not shipped" (OK, disclosed); payload <1.5 MB. **PRE-SHIP:** (1) add the **Geist Mono TTF** to the build fonts — only `v2/fonts/geistmono.woff2` exists, and Slint needs TTF; (2) Indic (Kannada/Devanagari/Tamil/Telugu) fallback UNVERIFIED — NEEDS-BUILD tofu test (Nirmala UI → Noto Sans Indic); (3) Bricolage reserved-font-name licence check before release. |
| Dev 3 | site assembly (v4 Almanac) | **PASS w/ fixes** | Open: S-1 (heading-order, Look-panel h4s) + S-2 (drop unused three/anime script tags, lazy-load later) + S-3 (no-JS loader verify). Contrast S-4 = PASS (0 axe violations). Honesty/CSP/external/console all clean. Identity: v4 **is** the v2 Almanac look (bone paper, almanac framing, same type) — not concept A. Hero anti-slop = PASS. |

> Theme-mock caveat: `themes.html` Dawn uses `backdrop-filter:blur(20px)` — **mock
> only**; the shipped Dawn must use the baked material from `material.html` (no live
> blur), per the v1 "baked frost" rule. Don't port the blur to Slint.
