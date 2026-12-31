# Tara — live bug list

Reviewer 1 owns this. Ranked, live. App = Slint build `dev1/tara-foundation`
(read-only, fetched). Site = assembled Almanac in `work\tara-site` (my own copy).
Status: OPEN / FIXED / WONTFIX / NEEDS-BUILD. Last updated 2026-12-31 (v4 hero re-gate).

Severity: **Blocker** (ship-stopper) · **High** (must fix before done) ·
**Medium** (should fix) · **Low/nit**.

> Harness/method: static code read for the app; headless Chromium (the installed
> playwright) + axe for the site, served from my own copy. GUI render of the app
> and Slint theming are **NEEDS-BUILD** — not seen here.

---

## FINAL SITE VERDICT: **WITHDRAWN — FAIL pending wide-viewport fixes**

**My earlier PASS was wrong.** I gated only at 1440 + 390 with axe/console, which
cannot see layout defects, and I never tested ≥1920 px. On the CEO's ~2555 px
screen (screenshot `…/b9d1843a-…/images/7.png`) the site has visible layout
defects (SV-1…SV-7 below, incl. element overlaps). a11y/contrast/honesty findings
still hold, but the site is **NOT ship-ready** until the placement/layout is fixed
and I re-gate. **CEO order: "fix placement of every element"** — full placement
audit (acceptance S15) at 390/768/1280/1440/1920/2560/3440 at every scroll
position, gated against Dev 3's automated overlap/overflow report + my spot checks.

| # | Sev | Defect | Repro | Owner |
|---|-----|--------|-------|-------|
| SV-1 | High | **Empty right strip on wide screens** — the header spans full width but the body content caps at ~1960 px and is left-aligned, leaving ~600 px of dead cream on the right at 2555 px. No centering / max-width handling for wide viewports. | View at ≥1920 px | Dev 3 / Designer |
| SV-2 | High | **Scrollbars inside every widget iframe** — each demo widget shows a vertical scrollbar (iframe content overflows its frame; `overflow:auto`). Looks broken. | Any width; obvious at 2555 | Dev 3 / Designer |
| SV-3 | Medium | **Plate frame overflow** — widget iframes are taller than their frames inside the dark plate panel (the cause of SV-2). | ≥1920 px | Dev 3 / Designer |
| SV-4 | Medium | **Time-of-day mismatch** — the slider reads "12:48 · DAY" while the clock widget shows "06:24 DAWN" in the same view; the control doesn't drive the widgets consistently (or initial states disagree). | Load Features scene | Dev 3 / Designer |
| SV-5 | Medium | **Empty black block under the ticker** — a large dead black band below the marquee at the bottom of the Features scene. | ≥1920 px | Dev 3 / Designer |
| SV-6 | High | **Download "№ 0001 / RELEASE." cream ticket overlaps the Look panel of the desk demo** (CEO shot). Two elements collide. | Download section, wide screens | Dev 3 / Designer |
| SV-7 | Medium | **Look-panel segmented controls: the selected segment fills edge-to-edge and the "Mono" label is clipped.** | Look panel in the desk demo | Dev 3 / Designer |
| SV-8 | Medium (triage) | **Desk code-pane content 2261 px clamped to 1280** (every width) — `main.rs` code window wider than its frame. Designer to say: intended fixed-size art, or is code text cut? | Dev 3 audit | Designer |
| SV-9 | Low-Med | **Hero top-meta row overflows** — content 1498>1440 (at 1440), 1440>1280 (at 1280). The "Almanac № 0.1 · Windows … P.1" row is a hair wider than the viewport → horizontal overflow. | 1280/1440 | Designer |
| SV-10 | Low | **Mobile figure overflows** at 390/768 only: `sp-glass/sp-frost/sp-mono` (~740>719), `qticket` (395>379), `#widDesk` (760>354) overflow their parents. | 390/768 | Designer |

**Dev 3's automated layout audit** (`docs/upgrade/design/tara/shots/layout/`,
`layout-check.mjs`, 7 widths × 5 scroll steps) is **accepted as the S15 report
baseline.** Method sound; false-positive filtering (ancestor-clipped marquees,
off-canvas decor, GSAP pin-spacer 16k-px trailing gap) is defensible. It
**confirms SV-2/SV-3** (every widget iframe is **+8 px** content vs box → inner
scrollbar; one fixed chrome/padding offset, not per-widget) and surfaces SV-8–10.
**Auto-report blind spots (honest, noted by Dev 3 + confirmed by me):** the
overlap check is **in-flow only**, so **SV-6/SV-7 (positioned-element overlaps)
are NOT auto-detected** — must be confirmed manually on the fix; and check (e)
page-level `rightGap` reads 0 because the full-width ticker spans the viewport, so
**SV-1's dead strip (inside the plate band) isn't auto-caught** either. My own
spot check of `full-2560.png` confirms SV-1 and **SV-5 is severe** (large dead
black voids below the "Press/Type" and "Wallpaper" sections, not a single band).
**Site still FAILS S15** — this report is the baseline to re-gate against, not a pass.

Previously-logged site items still open: S-3 (no-JS loader, Low), S-5 (mobile LCP
~2.7 s, Low). S-1/S-2 (a11y/perf) remain FIXED — SV-* are separate layout bugs.

**L-1 | Medium (licence consistency / honesty) | OPEN — reconcile before ship.**
The repo `LICENSE` is **MIT** ("MIT License, Copyright (c) 2026 Mithun Sidhaarth
A M") and the installer presents an **MIT licence page** (`tara.iss`
`LicenseFile=..\LICENSE`), but the **site footer and `settings.html` both say
"Licence to be announced before release."** These contradict — you can't ship an
MIT `LICENSE` + MIT installer page while telling users the licence is undecided.
Reconcile: (a) if the own-code licence IS MIT, update the site + settings copy to
say so; and if the choice is kit B (MIT + Slint royalty-free), point the
installer `LicenseFile` at the **combined** `installer-licence-page.txt` (which
includes the Slint royalty-free notice), not bare `LICENSE`, and meet Slint §2
(AboutSlint widget + download badge). (b) if truly undecided, the installer
should not present a definitive MIT page yet. Verified on `dev2/tara-integration
@ 6b46502`. Not a merge blocker; a pre-ship gate. **Owner/plan:** Dev 2 has
escalated the licence choice to the CEO/Manager and will wire the chosen kit AND
reconcile the site/settings copy + `Cargo.toml` `license` field in one pass once
the CEO answers (kits A=GPL-3.0, B=MIT+Slint royalty-free staged on
`feat/tara-installer-spike`). Reviewer caveat: the default `LicenseFile=..\LICENSE`
means the installer **currently presents a fixed MIT page**, so no pre-decision
build should reach a release channel until the kit is wired (or `LicenseFile` is
nulled until decided). **STATUS 2026-12-31: PROVISIONAL kit B** — this is the **Manager's default** for
the public RC1, **NOT the CEO's decision**. The CEO chose a public pre-release but
has **not answered A or B**; he may switch to **A (GPL-3.0)**. So L-1 stays OPEN
as a decision. Wiring under the provisional (acceptance S20): **Dev 2** does the
installer (combined MIT+Slint page), `Cargo.toml` `license`, AND the in-app
`AboutSlint` (Dev 1 is silent); **Dev 3** adds the "Made with Slint" badge on the
download page (`data-slint-badge` on). **Mandatory because RC1 is a PUBLIC
release.** **Release HOLD:** no public release until (1) my RC1 verdict, (2) the
About-Slint screen is in, and (3) the networking-claim wording is in. I re-gate
against S20 on the build.

## Site — issue table

| # | Sev | Area | Defect | Repro | Owner | Status |
|---|-----|------|--------|-------|-------|--------|
| S-1 | Medium | a11y | **Heading-order violation** — `#fdesk` Look-panel `<h4>` stayed in the heading tree because `scenes.js` mounted it bypassing the `desk.js:43` `role="presentation"` neutralizer. | — | Designer | **FIXED & VERIFIED.** Designer added the `role="presentation"` neutralizer to the `#fdesk` mount in `scenes.js` (after the `tabIndex=-1` line). My independent axe re-run (bypassCSP, full-scroll so both desks mount) = **0 violations at 1440 AND 390**. Dev 3 confirms Lighthouse a11y = 100, heading-order + label-content-name-mismatch both gone. |
| S-2 | Medium | perf / bytes | **`three-hero.min.js` + `anime.min.js` were loaded in static `<script>` tags but UNUSED.** CEO wants both kept, so lazy-load, don't delete. | — | Dev 3 / Designer | **FIXED** (v4). Static tags gone (v4 `index.html` line 108 loads only gsap/ScrollTrigger/lenis + site scripts). anime loads async from `hero.js`; three loads after `load`, **only when WebGL present and not reduced-motion**; PNG fallback stays. Dev 3 verified on the assembled site: **TBT 450 ms (was 2,480)**, perf 84 (nogl 87), best-practices 100. I confirmed 0 failed requests + three.js only inits when the hero is visible. |
| S-3 | Low | a11y | **No-JS keeps `<html class="is-loading">`** (JS never removes it). Content still shows (nav + h1 visible), so not a hard fail — but confirm the loader CSS never hard-hides content when JS is off/slow. | Load with JS disabled | Dev 3 | OPEN (verify) |
| S-5 | Low | perf | **Mobile LCP 2.9 s** (Dev 3 Lighthouse; nogl 1.6 s). Acceptable for a hero-heavy marketing page, but watch it — the hero image/3D is the LCP element. | Lighthouse mobile | Dev 3 | OPEN (watch) — not a blocker |

**S-4 (color-contrast) = PASS.** Independent axe run with `bypassCSP` at 1440 and
390: **0 color-contrast violations** (and 0 for image-alt, link-name, button-name,
label, landmark). Dev 3's earlier "open contrast" does not reproduce on the
assembled site. The only axe violation left is S-1.

**Researcher site-claims ledger cross-check** (`tara-site-claims-ledger.md`,
`research/tara-release`; Researcher flagged 4 honesty conflicts — I checked each
against v4 `index.html` + the assembled site):
- **#17 "small" (One small native program)** — **RESOLVED.** Both v4 and the
  assembled site now read "Tara is a native program, written in Rust" — no "small",
  no unmeasured size claim. Not a bug.
- **#18 "Nothing is blurred while Tara runs"** — **RESOLVED.** Replaced with "The
  wallpaper is read once, at start-up." The honest "a tiny blurred copy is kept"
  line is retained (accurate: the glass IS baked frost). Not a bug. (Nit: "at
  start-up" now appears twice in one sentence — cosmetic, Designer's call.)
- **#21 footer font list (Bricolage / Instrument Serif / Geist Mono)** — **NOT a
  violation.** The site `@font-face`-loads exactly those three (v4 lines 190–193);
  the footer credits exactly what ships. The Researcher compared against the **app**
  trio (Geist / Bricolage Condensed / Geist Mono) — different artifact. **Anton is
  NOT loaded by the site, so it must NOT be credited.** Footer is correct as-is.
- **#22 Slint badge / licence** — **PENDING, correctly disclosed.** Footer says
  "Licence: to be announced before release" (honest placeholder). Slint's
  royalty-free attribution ("Made with Slint") is an **app-distribution**
  requirement tied to the pending CEO licence decision — not a current *site*
  honesty violation. **PRE-SHIP gate:** if the app ships under Slint royalty-free,
  the built app's About/credits must carry the Slint attribution. Tracked, not open.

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

## OPEN — App (Slint), from the af9a8fc build render pass

Static review was clean; the first real-build shots (Dev 3 `work\tara-site\qa\real\`,
Designer `real-vs-mock.md`, Dawn only, 2560×1600) surface these **render** bugs.
Owner: Dev 1. Numeric fixes from the Designer.

| # | Sev | Widget | Defect | Fix |
|---|-----|--------|--------|-----|
| A-1 | Medium | Most used (S) | **Bottom icon row overflowed the pane** — 52 px icons in a 132 px pane spilled over the rim. | **FIXED (code-verified, `c1fdde2`/`59e7ee2`):** icons 44→36 px, `clip:true` on the container, `x:18+col*42` / `y:38+row*42` → 6 px gaps, bottom row ends 116 ≤ 118 inner. Visual pending Dev 3's new shots. |
| A-2 | Medium | Now playing / Countdown | **Elapsed time had no colon + a stray `:` glyph on the rim** ("00 00"). | **FIXED (code-verified, `c1fdde2`):** `TimeRoll` is now a single `Text "{mm}:{ss}"` in Geist Mono (zero-padded, `max(0,sec)` clamp kept); applies to both Now playing and Countdown. Visual pending shots. |
| A-3 | Low-Med | Day arc (M) | **"05" start label hung outside the pane's left; "21" pushed off the right.** | **FIXED (code-verified, `149766e`):** `for a[i]` → `i==0` pins x:0, `i==4` pins `width−self.width`, middle ticks keep arc-fraction. Visual pending shots. |
| F-1 | Medium | fonts (licence) | Geist + Geist Mono shipped without their OFL in `ui/fonts`. | Dev 2 | **FIXED & VERIFIED (`a987b5d`):** `ui/fonts` now has `OFL-Geist.txt`, `OFL-GeistMono.txt`, `OFL-bricolagegrotesque.txt` — one per shipped family (Geist 400/500/600, GeistMono-600, Bricolage Condensed), canonical headers, all named `OFL-*.txt` so the installer `..\ui\fonts\OFL-*.txt` copy catches all three. |

**`dev2/tara-bugfix-a @ a987b5d` = MERGE-READY** on code + licence: A-1/A-2/A-3
fixes code-verified, Outfit→Geist clean, no new panics/`unsafe`, F-1 resolved.
Caveat: **visual before/after of A-1/A-2/A-3 still rides on Dev 3's next real-build
shots** (I can't render the GUI here) — a verify item, not a merge-block.
| A-4 | Low | S widgets | Focus/Countdown/Most-used (132 px) are **centred** in the 392 column, so left edges don't align. | Left-pack: x = column left; two S widgets fit side by side (132+12+132=276). |
| A-5 | Low | Folders | Icon grid **left-aligned** → 1/3-icon folders look lopsided (Creative, Games, Utilities). | Centre the icon block in the folder. |

A-6 (frost "little life") is **WONTFIX** — the Designer confirms the recipe is
working as specified (0.5 patch + .56 scrim is what holds AA on a white wallpaper);
the only safe lever if the CEO wants more sky is top-light .10→.14, not the scrim.

**Not yet shot (open):** Light mode, Ember, Terminal, 125%/150% scale, the TARA
picker, hotkey + chooser screens, Indic names.

## App — static review (still holds)

Static review of `dev1/tara-foundation @ 47c367c`:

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

**E2E — first real build run (af9a8fc, debug `tara.exe`, 2026-12-31):** launched
with a scratch `TARA_CONFIG_DIR`; **runs the full window session with no panic / no
crash** (exit was my 8 s kill, not a Rust panic). stderr showed **graceful
degradation**: "Tara: Alt+Space is taken by another app; hotkey disabled." (clean
hotkey-taken handling — also settles the settings.html "taken vs other failure"
question: it detects taken and disables with a clear message). Observation (not a
bug): no `config.json` on an idle launch — consistent with the reviewed
write-on-change design; config round-trip to be confirmed by driving a setting
change. Positive real-source note: `platform/mod.rs` `BAD_EXT`/`BAD_WORDS` filter
keeps `.url`/`.html`/uninstaller entries out of the launcher list. **No browser /
URL-open code exists in af9a8fc source** (grep): the only `ShellExecuteW`/`spawn`
are the app launcher (injection-safe) and `restart()`.

**P-1 | Medium (privacy, design-contract) | RESOLVED → option (a) (mock verified).**
Manager chose (a); Designer applied it to `v3/ember.html` + `v3/terminal.html`. I
re-checked the wording and the sample data: toggle is "Hide my labels" (default
ON → "account N"; Off → a user-typed label from Tara's config); the sample `accs`
are neutral labels + plan tags only (`['Work','pro',…]`, `['Personal','pro',…]`) —
**no email or organizationUuid anywhere**; table copy and "csage not found" state
both say Tara never shows an email. (a) exposes no PII, so it needs no CEO
sign-off; CEO may still confirm. **Build-time rule still stands** (see csage
build-condition): `email`/`organizationUuid` must never reach render/log/config,
even with hide=off. Original gap below for the record:

The csage
mock's "hide account names → Off shows real names" promises a behavior the data
**cannot honor safely**: `usage.json` stores no display name — the only identity
fields are `email` and `organizationUuid` (both PII, both on my never-show list).
So "Off" would expose the **raw email** unless a name comes from a csage file Dev 1
must not open. **Security verdict:** the toggle must never surface the email.
Options for the CEO (my ranking): **(a) "Off" shows a user-typed label stored in
Tara's own config, never the email — RECOMMENDED** (Researcher concurs; zero PII,
no credential-adjacent reads); (b) show the email's local part — **reject unless
the CEO explicitly OKs**, it's a PII downgrade; (c) drop the toggle, slot number
only — safe fallback. Gating note: whatever is chosen, `email`/`organizationUuid`
must never reach render/log/config even with hide=off. Researcher is raising this
with the Manager.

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
- csage privacy (drop 4): when Dev 1 builds the csage widget, review against the
  Researcher's store notes (`tara-csage-store.md`). Grep Tara's source to confirm:
  1. Opens **only** `<cache_dir>/usage.json`, **read-only** — no write, never takes
     `.usage.lock`, never spawns/calls csage.
  2. **No** path to `credentials.py`/`oauth.py`/token/keychain files; **no HTTP
     client** (reqwest/hyper/ureq/curl/isahc/…); no `std::net`.
  3. `email` and `organizationUuid` are **never shown, logged or saved** — slot
     number only. Do not read `authDeadStrikes`/`struckFingerprint`/
     `rejectedFingerprint`/`claimId` (credential-related).
  4. `schemaVersion != 2` → empty calm state; bad JSON / bad UTF-8 / `Infinity`
     literal / wrong types → empty, **no panic**; cap file size (~1 MB) and row
     count; accept `int`/`float` only.
  5. Every number is shown **with its age** (dim past 300 s; "unknown" past
     3600 s, or 7200 s when `lastError`=`http-429`). Never show a figure as current
     without its age.
  (`cache_dir` location + exact `lastGood` shape are open questions for the CEO/
  Dev 1 — not a review blocker.)
- **B-1 | browser chooser security (NEEDS-BUILD).** The first-use browser chooser
  in `settings.html` is **spec only — no browser/URL code exists in af9a8fc
  source.** When Dev 1 builds it, grep the Rust to confirm: (a) scheme allowlist
  opens only `http`/`https` and rejects `file:`/`javascript:`/UNC/bare paths; (b)
  the address is passed to a URL-open API as **one argument**, never built into a
  shell command string; (c) typed text is **never persisted or logged**; (d) no
  self-preference for Aki (listed only if installed; only the system default
  pre-ticked). The mock documents all of this correctly and demos refusing
  `cmd.exe` — but it's design intent until built and run.
  **Compare Dev 1's code against `tara-handoff-api-notes.md`** (Researcher's tested
  baseline). Concrete review checklist when the hand-off lands:
  - `std::process::Command` with an **absolute, canonicalized, verified `.exe`**
    (`is_file()` + `.exe`), **one `.arg()` per argument**. NO bare name (PATH
    search), NO `.bat`/`.cmd` (CVE-2024-24576), NO `.raw_arg()`.
  - `ShellExecuteW` only for the OS-default browser, params + dir null, **only
    after** the scheme check (else it runs `file:`/`ms-msdt:`/`.exe` handlers).
  - NO `cmd`/`start`/`powershell`/`sh`; NO `format!` building a command line.
  - Scheme check runs **before** both `Command` and `ShellExecuteW`, and the **same
    check guards bookmarks on add AND on open**.
  - URL: `http`/`https` only, must have a host, no `user:pass@`, length cap (~2048),
    pass `url.as_str()` (not raw input); a `-search` term must not start with `-`
    (prefer building an `https://` search URL and sending `-new-tab <url>`).
  - Typed text never logged/persisted.
  - Run the 22 hostile cases (`tara-aki-handoff-tests.md`) against the real **Aki**
    exe — cases 3, 4, 5, 21 matter most (Gecko parses the command line itself).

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
| Designer v4 hero | hero fixes (`v4/index.html`, `hero.js`, `desk.js`, `scenes.js`, `site.css`, `scenes.css`) | **PASS w/ 1 open** | **S-2 FIXED** (static three/anime tags gone; lazy + visible-only + reduced-motion PNG fallback; TBT 450 ms). Copy honesty fixes landed (#17 "small" dropped, #18 blur line replaced, licence TBA, pre-release mentions trimmed) — all re-verified. **S-1 still OPEN**: `#fdesk` h4 via `scenes.js:70` (one-line fix above); `aria-level=2` insufficient. Icons overlap: Designer measured clear by 36 px at 1280/1366/1440/1920 (not < 720 px height — low risk, not gating). 0 failed requests, 0 real console errors (only headless-GPU ReadPixels perf warnings — harness artifact, not a site defect). |
| Designer Terminal | `v3/terminal.html` + Terminal widget variants (csage S/M/L/XL + not-found, screen-time, favorites) | **PASS** (mock) | Contrast recomputed independently on worst glass stop #0d1c12: text #c8f5cf **14.61**, text-2 #8fcf9d **9.72**, dim #7bb88a **7.61**, accent #7dff9a **13.96**, pill on-accent #050b07 on #7dff9a **15.74**, table header **15.37** — all ≥AA. Only `--off` #4f8a5f **4.31** (other-month/inactive days — WCAG-exempt, ≥3). csage hide-names default ON confirmed in code; source terms match approved line; names masked to "account N"; "csage not found" calm state present. Clipping guarded (nowrap+ellipsis, fixed boxes); pixel render NEEDS-BUILD. |
| Dev 2 release v2 | `dev2/tara-release @ cf6b4dd` (Inno pin, networking guard, sha256 gate) | **PASS w/ note** | Inno pinned 6.7.3 ✓. SHA256 gate verifies every published binary (tara.exe + TaraSetup.exe) via `sha256sum -c` before `gh release create` ✓. Actions SHA-pinned, least-privilege perms, tag-gated prerelease, github.token, honest notes ✓. **Honest caveat:** the networking guard is a denylist tripwire, **not bypass-proof** — misses `std::net` (stdlib) and unlisted HTTP crates (curl/isahc/attohttpc/surf/…); Cargo.toml WinSock grep is root-only. Real guarantee = code review + `panic=abort`. Low: `sha256sum -c` doesn't flag an extra unlisted file in `out/` (only producer is hashed `dist/`, low risk). |
| Dev 2 release v3 | `dev2/tara-release @ efbac58` (hardened) | **PASS** | Both my caveats fixed: banned list + curl/isahc/attohttpc/surf/async-std/smol; Cargo.toml feature check recurses every workspace member; **new source grep rejects `TcpStream`/`UdpSocket`/`std::net::`**; publish job rejects any file in `out/` not in the manifest. Strong tripwire now. Optional: add `TcpListener` to the socket pattern; raw ws2_32 FFI stays a code-review matter. |
| Dev 2 installer | `feat/tara-installer-spike @ d252949` (licence kits A/B, not wired) | **PASS** | Texts canonical (GPL-3.0, Slint Royalty-free 2.0/SixtyFPS, SIL OFL). Kit B attribution legally correct and well-owned: Slint §2(a) via `AboutSlint{}` → Dev 1; §2(b) badge → Dev 3; MIT for Tara's own code, no misrepresentation. Resolves #22/P-1. Honest "not wired." Pre-ship: obligations bind only if Dev 1 places the widget AND Dev 3 adds the badge. Type pre-ship still OPEN: Geist Mono + Bricolage-Condensed TTF binaries not in this branch's `ui/fonts` (only Geist sans + the OFL texts) — confirm on the build. |
| Designer claims re-audit #2 | v4 site copy + ember/terminal vs `tara-claims-reaudit-2.md` | **PASS** | Every "still open" site claim fixed: hero "Your apps. Under your windows."; ticker "Finds your Start menu apps"; icons "from your Start menu"; widgets "These are page demos"; Sky dial labelled a page demo (dropped unverifiable sun/moon/stars); no csage/screen-time claims on the site. Nit: Rust para says "at start-up" twice. Mock csage/screen-time "nothing recorded" lines stay **U** — must not reach README/site until built + run (they don't). |
| Dev 2 integration | `dev2/tara-integration @ 6b46502` (merge + built artifacts) | **PASS w/ L-1** | **Hashes verified** by recompute: `tara.exe` 4aa8e257…4d88 (25,383,936 B), `TaraSetup.exe` 55aa35e2…ad31 (10,691,926 B) — match Dev 2's claim + sidecars. Merge clean: hardened `release.yml` (TcpListener + out/ manifest check) + `installer/tara.iss` both present; kits staged, APPLY not run. OFL + THIRD-PARTY install to `{app}\licenses`. Non-reproducible build (hash pins THIS artifact only). **Finding L-1:** repo LICENSE/installer say MIT while site/settings say "to be announced" — reconcile before ship. |
| Designer audience | `v5-audience/first-screen.html` + `first-run.html` (S16) | **PASS w/ minor notes** | 5-s test ✓ both directions (A "Your apps, right on your desktop" + plain "press the Alt key and the Space bar together, type a few letters, press Enter"; B "A calmer Windows desktop" + 3 benefit chips). **No jargon** (scan clean). Honesty ✓: **no "Windows 11"** (dropped as instructed), no `[HOLD]`, "not ready to download yet"/"pre-release, no download yet", picture labelled. **Notes (non-blocking):** (1) the image is `v4/real/lib-dawn.webp` — a REAL capture — but alt says "A drawing of how Tara looks"; relabel accurately ("a preview"), and if a real shot is used on the hero it must come from a build with **A-1/A-2/A-3 fixed** (af9a8fc has those bugs). (2) "Terminal" look-name is mild jargon but OK as a proper noun. Both directions pass; A is slightly clearer on what-it-is for a first-timer. |
| Designer settings | `v3/settings.html` (About+Slint, Licence, hotkey, browser chooser, 3 looks) | **PASS** (spec) | Honesty strong — everything unbuilt labelled ("nothing built in Slint"; hotkey/chooser "unverified"). Chooser security design correct: http/https allowlist, rejects file:/javascript:/UNC/bare paths, address passed as **one argument** (no shell string), nothing typed persisted, no self-preference, demos refusing cmd.exe. Hotkey: "Needs a modifier" (bare-key reject) + "Reserved by Windows" (Win+L) states present. Contrast inherits verified tokens (buttons dark-on-accent, worst 5.50:1). **Security is a spec → build-condition B-1** (no browser code in af9a8fc). |

> Theme-mock caveat: `themes.html` Dawn uses `backdrop-filter:blur(20px)` — **mock
> only**; the shipped Dawn must use the baked material from `material.html` (no live
> blur), per the v1 "baked frost" rule. Don't port the blur to Slint.
