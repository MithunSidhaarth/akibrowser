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
nulled until decided). **STATUS 2026-12-31: kit B — CEO-confirmed (relayed via Manager).** The Manager
relays that the **CEO confirmed licence option B directly** (MIT for Tara's own code
+ Slint Royalty-free with the AboutSlint screen + "Made with Slint" credit); the
site/settings "to be announced" copy is replaced with that; Dev 2 wires it and
removes the stale `THIRD-PARTY-LICENSES` "CEO DECISION" banner (audit #9).
**Provenance note (honesty):** this confirmation reached me through the Manager
relay, not in the CEO's own channel to this session; recorded as the decision of
record, with the chain noted. Supersedes the earlier "Manager-directed /
may switch to A" status — B is now decided. Wiring under kit B (acceptance S20): **Dev 2** does the
installer (combined MIT+Slint page, `LicenseFile` off bare `LICENSE`), `Cargo.toml`
`license`, AND the in-app `AboutSlint` (Dev 1 silent); **Dev 3** adds the "Made with
Slint" badge on the download page (`data-slint-badge` on). **Mandatory because RC1
is a PUBLIC release.** **Release HOLD:** no public release until (1) my RC1 verdict
[DONE — PASS], (2) the AboutSlint screen + badge + combined licence page are wired
and I re-gate them against S20, and (3) the networking-claim wording is in. **Pre-
release networking wording (Manager-directed):** only "Tara has no networking code"
— backed by the CI source denylist (`std::net`/`TcpStream`/`UdpSocket`/net crates
rejected) + my code review + the idle socket watch; the used+blocked run claim is
NOT made until the CEO's hand-run is done. Honest, with the standing caveat that the
denylist is a tripwire (raw ws2_32 FFI stays a code-review matter), not a formal
audit.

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
- **B-1 | browser hand-off security — RESOLVED (code-verified PASS @ `dev2/tara-features
  1c2aca3`).** The typed-URL/search hand-off now exists in Rust (`src/handoff.rs`,
  362 lines, 13 unit tests). Gated against this checklist + `tara-handoff-api-notes.md`
  — every item met:
  - (a) scheme allowlist ✓ — `safe_http_url()` opens only `http`/`https`; `decide()`
    refuses every other URI (`javascript:`/`data:`/`file:`/`about:`/`chrome:`/`ms-*`/
    `view-source:`/`vbscript:`), drive paths, UNC paths, and bare `*.exe`/`.bat`/`.lnk`.
  - (b) one argument, no shell ✓ — `Command::new(exe).arg("-new-tab").arg(url)` /
    `.arg("-search").arg(term)`; no `cmd`/`start`/`powershell`, no `format!` command
    line, no `raw_arg`.
  - (c) nothing typed persisted/logged ✓ — `config.rs` stores only `browser:
    Option<String>` (the chosen `.exe` path); `main.rs on_handoff` passes the query
    straight to `perform()` and clears the box; no log/store anywhere.
  - (d) verified exe ✓ — `verified_exe()` `canonicalize()`s, requires `is_file()` +
    `.exe` (case-insensitive), so `.bat`/`.cmd`/`.lnk` can never launch (CVE-2024-24576).
  - flag-injection ✓ — URL kept unchanged so it still starts with `h`; `-search` term
    has leading `-` stripped (`trim_start_matches('-')`), so no argv can begin with `-`.
    Tests prove `-new-window https://…` → `Search("new-window …")`, embedded
    `" -new-window "` → `Refuse`, `user:pass@`/`host@evil` → `Refuse`, oversize/control/
    NUL/CRLF → `Refuse`.
  - fallback ✓ — `platform::open_url_default` (`ShellExecuteW "open"`, null params/cwd)
    is reached only with an already-validated https URL or the always-https DuckDuckGo
    `search_url()`; its doc contract states the caller must pre-validate.
  **Residual (not a blocker, needs a build):** the 22 hostile cases
  (`tara-aki-handoff-tests.md`) against a **real `aki.exe`** — can't run headless here.
  The 13 Rust tests prove Tara never *emits* a flaggable or second-URL argv (the part
  within Tara's control); the live run confirms Gecko's own parser agrees. Carry to the
  RC1/CEO manual-run follow-up. Original spec-stage checklist kept below for reference.

  (Original NEEDS-BUILD checklist:) When Dev 1 builds it, grep the Rust to confirm: (a) scheme allowlist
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
| main-audit items 1-8 (Researcher) | `tara-main-audit.md` — stale `main` README vs RC2 | **CHECKLIST CONFIRMED — all 8 valid, fixed by merging RC2 README (8d16117)** | 1 tagline "always on display" (Med, true — it hides) → RC2 "app drawer… behind your windows", **confirm final tagline**; 2 "no network access"/"nothing runs" (High — false once handoff ships + contradicts clouds/clock) → RC2 "no networking code of its own" + "Little runs while idle"; 3 "one small native program" (Low, unmeasured) → "small" dropped; 4 "a few MB" (Med, unmeasured) → removed; 5 "zero idle" (Med, unmeasured) → "Slint only redraws when something changes"; 6 group names "Study…" (Low) → **confirm RC2 names match the build's categorize output**; 7 no Privacy/Licence/Slint section (High) → RC2 README has both; 8 "shortcut in shell:startup" (Low) → RC2 in-app setting. **One action — replace `main`'s README with the RC2 README — resolves 1-5,7,8** (verify tagline #1 + group names #6 against the actual build). **Also High, include in the same merge (outside 1-8):** #9 stale "CEO DECISION BEFORE DISTRIBUTING / [CONFIRM] pending" banner in `THIRD-PARTY-LICENSES.txt` (public readers see an internal TODO; kit B is decided — replace with "Slint used under Slint Royalty-free 2.0; MIT for Tara", keep licence texts), and #12 (= my M-1, two startup mechanisms / uninstall leaves the app's Run entry). Secrets scan clean (only the owner's own name in LICENSE/Cargo.toml/tara.iss; no email/keys). |
| RC2 public text (Researcher) | `research/tara-release` — tara-rc2-public-text.md / -faq.md / -hand-run-packet.md | **PASS (honest) + 1 Low wording + 1 tie to M-1** | No out-of-scope feature **claims** (the only "look/hotkey/widget" hits are the author's own "Not in RC2"/"Keep out" guardrails + a "sample data" label). Every claim checks against the code: desktop-behind-windows, Alt+Space, Start-menu list + wallpaper-once + UserAssist(HKCU) counts in config.json, "no networking code / makes no connections itself", hand-off opens the browser with the text, "only http and https opened", unsigned/SmartScreen/Smart App Control, startup off by default, per-user. Honesty is strong: FAQ "Is it safe? We can't promise that", "don't type anything private into the search box", no "free/safe/never/no network calls", no speed/memory figures, Windows 10 not claimed. Networking wording correctly "no networking code" (not "no network calls"); used+blocked run deferred to the CEO/Reviewer on the RC2 exe. **Low (DuckDuckGo wording undersells):** copy says DDG is used only "with no browser Tara can use"; per `handoff.rs` DDG is also the search for **non-Firefox-family** browsers (Chrome/Edge/Brave → DDG URL; only Firefox-family uses `-search`/own engine). Suggested wording: "A search opens on DuckDuckGo, unless you use a Firefox-family browser, which runs it through its own engine." **Tie to M-1:** the FAQ's own `[CONFIRM: does the uninstaller remove the start-up entry?]` is exactly M-1 — uninstaller does NOT remove the in-app HKCU Run value today; the FAQ can't claim clean uninstall until M-1 lands. **Researcher's `[CONFIRM]` list is correct**; binary-pending items (clear on the RC2 exe): About+AboutSlint in the tagged build, per-user install, used/blocked runs, hash=release hash, uninstall cleanup (after M-1), and the "main screen only on a second monitor" limitation. |
| CI/installer pre-gate | `release.yml` + `tara.iss` (on rc1/release branches) + `build.yml` (features) | **release.yml PASS; tara.iss PASS w/ 1 Med + 2 Low; structural flag** | **release.yml — PASS (strong):** all actions SHA-pinned (checkout/rust-toolchain/rust-cache/upload+download-artifact); least-privilege (`contents: read`, write only on publish job); networking guard (banned crates + Cargo.toml Networking/WinSock + `TcpStream/TcpListener/UdpSocket/std::net::`); `--prerelease` only (never Latest); SHA256SUMS built on Windows runner + `sha256sum -c` verified + **rejects unlisted files**; no signing step (unsigned disclosed); secrets = `github.token` only, none echoed; no tag-injection risk. **tara.iss — PASS (per-user ✓ no-admin ✓ startup OFF by default ✓ graceful Restart-Manager close ✓ OFL+THIRD-PARTY → {app}\licenses ✓) with findings:** **M-1 (startup mechanism mismatch / uninstall cleanup):** installer autostart = Startup-folder `{userstartup}\Tara.lnk`; the in-app S19 toggle = **HKCU Run value "Tara"**. Different stores. **Uninstall removes only the .lnk, NOT the HKCU Run value** → if the user enabled autostart in-app then uninstalls, an orphaned Run entry points at a deleted tara.exe (fires every logon); both mechanisms can also double-autostart. **Fix:** unify the installer on the HKCU Run value (`[Registry] … ValueName:"Tara"; ValueData:"""{app}\tara.exe"""; Tasks: startup; Flags: uninsdeletevalue`) and drop the `.lnk`, OR add an uninstall-time delete of the HKCU Run "Tara" value. **L (installer version):** `release.yml` runs ISCC without `/DAppVersion`, so TaraSetup.exe is hardcoded `0.1.0` regardless of the tag — pass `/DAppVersion=${ver}`. **L (kit B licence text):** `LicenseFile=..\LICENSE` is bare MIT; confirm the **Slint royalty-free licence text ships** (in THIRD-PARTY-LICENSES.txt or {app}\licenses) — in-app AboutSlint covers §2(a) but the text must travel with the product. **build.yml (everyday CI on features): actions NOT SHA-pinned** (@v4/@stable/@v2) — minor (artifact-only), pin for parity. **STRUCTURAL:** release.yml + tara.iss are on rc1/release, **NOT on dev2/tara-features** — must merge into the RC2 branch before the RC2 tag run. |
| **RC2 GATE** | `dev2/tara-rc2 @ fc225cf` + staged binaries (tara.exe `6ac08bdb…2413` 25,547,264 B; TaraSetup.exe `261dfb12…d78f` 10,740,841 B) | **PASS pending socket-watch** | **Phase 1 hashes:** recompute = claim = sidecars, both ✓. **Source gate (fc225cf):** handoff.rs + startup.rs + tara.iss + release.yml all PRESENT (structural merge done). **#9 RESOLVED:** THIRD-PARTY-LICENSES = "OPTION B (MIT + Slint Royalty-free 2.0)", no "CEO DECISION/pending" banner (the GPL mentions correctly explain Tara takes the royalty-free option, not GPL). **S20 About PASS (real Slint, not mock):** `app.slint` imports AND instantiates `AboutSlint {}` (native Made-with-Slint badge + slint.dev = §2a/§2b), version from `CARGO_PKG_VERSION`, privacy text accurate to handoff.rs (no networking code; UserAssist+config counts don't leave PC; DuckDuckGo handoff disclosed; browser does networking), licences = MIT + Slint royalty-free + fonts OFL. **M-1 FIXED (source-verified per CEO's source-only choice):** tara.iss now ONE mechanism — `[Registry]` HKCU Run "Tara" (quoted `{app}\tara.exe`, `Tasks: startup`, `uninsdeletevalue`), legacy `.lnk` cleanup via `[InstallDelete]`, and `[Code]` `usUninstall` → unconditional `RegDeleteValue` of the Run value; Dev 2's recorded throwaway test confirms install writes it / uninstall removes it. **Fonts:** 3 OFL (Geist/GeistMono/bricolagegrotesque), no Outfit. **Doc-scope sweep (README):** clean of OUT features (no hotkey setting / looks picker / 10 looks / deferred widgets / "always on display" / "no network calls" / "free"); tagline fixed (#1 "Your apps, right on your desktop"); group names match `categorize.rs` (#6 ok; the hero shot showed only the CEO's non-empty groups). **Phase 2 installer live test: SKIPPED per CEO (source-only) + Dev 2's throwaway test** (fixed-AppId risk; CEO's ARP key was broken then restored by Dev 2). **Phase 3 socket watch + E2E: PASS** — no external TCP/UDP sockets owned by tara.exe in ~60s idle; ran the full 60s (no panic = startup E2E ok); no config.json on idle launch (write-on-change, isolated config untouched). **HOLD — new finding P-2 (media-session disclosure, Researcher):** Tara reads the Windows media session (`src/media.rs`, `GlobalSystemMediaTransportControlsSession` → Title/Artist for the Now-playing widget) and this is NOT disclosed in About or README Privacy. **Code pre-verified clean (I read media.rs):** in-memory only — NO disk write / log / network / serialize (grep clean, only comments); cover art is a title-hashed palette, not the real thumbnail; nothing logged/stored/sent; only stored pref is the `np_hide_titles` bool; "Hide titles" toggle blanks it on a shared screen. So it is a **disclosure gap, not a data-handling bug.** Dev 2 is adding a line to About + README → **new RC2 exe/hashes expected; final RC2 verdict HELD** until that build: re-hash, confirm the new disclosure matches media.rs (reads media session for Now-playing; in-memory only; hide-titles option; nothing stored but the toggle; nothing sent). **Everything above (hashes, source, #9, About, M-1, fonts, doc-scope, socket watch) PASSES on fc225cf; only P-2 disclosure + the new build remain.** **Pending for ship:** P-2 disclosure, used+blocked network run on the RC2 exe (CEO hand-run), Win11 installer QA, release-page hash = SHA256SUMS. |
| **RC2 GATE — cd9b274 (media + system disclosure)** | `dev2/tara-rc2 @ cd9b274` (PR #3, unmerged); build in progress → hashes land in `work\tara-artifacts\cd9b274\` | **SOURCE PASS; binary items HELD for the build** | **Diff fc225cf..cd9b274 is disclosure-only, NO code change:** README +7, `ui/app.slint` +1/-1 (About Privacy text), plus 2 new honest docs (CHANGELOG.md, CONTRIBUTING.md). `media.rs` and `sysinfo.rs` **unchanged** since fc225cf. **P-2 (media) now disclosed** — README "What's playing" bullet + About line match `media.rs`: title/artist from the Windows media session, in-memory only, not saved/sent, Hide-titles option, Now-playing off until turned on. ✓ **New read surface audited — `sysinfo.rs` (System widget) is privacy-clean:** reads battery (`GetSystemPowerStatus`) + **fixed** drives only (letter, volume label, free/total via `GetLogicalDrives`/`GetDriveTypeW`/`GetDiskFreeSpaceExW`/`GetVolumeInformationW`), **once on open, no polling/timers**, returned as an in-memory `SysInfo` struct — **no disk write / log / network / serialize** in the file; deliberately skips network/removable drives. README "System details" wording matches exactly (battery, fixed drives letters+labels+free/total, once, in-memory). **Wallpaper read audited (pre-existing, now disclosed):** `wallpaper_path()` = `SPI_GETDESKWALLPAPER` path; `backdrop.rs` decodes in-memory for the frost — grep shows **no write/net/serialize**; README (lines 129-131/170) + About both say "read once at start-up… nothing leaves". **Installed-app list read** = the launcher's core Start-menu scan, disclosed in README (11/17) + About. **README ↔ About agree** on all four reads (media, system, wallpaper, app-list). **Widgets OFF by default** — `config.rs:75-76` "widget host… Off by default — a clean install shows no widgets until the user turns them on"; so Now-playing + System are off on a clean install (disclosure's "both off until you turn them on" is accurate, in fact the whole host is). **About wording improvement:** drops the overreaching "no network calls"/"never" and keeps the honest "no networking code of its own" + "your browser does the networking, not Tara". **New docs honest:** CHANGELOG "pre-release, unsigned", "Windows 10 untested", "has no networking code", "Check the SHA-256"; CONTRIBUTING enforces the no-networking CI gate, the honest-wording rule (no safe/free/fast/never unless proven), the `handoff.rs` typed-data/http-https rule, and "never push to main / never force-push". **HONESTY NOTE — my fc225cf PASS missed `sysinfo.rs` + wallpaper as undisclosed reads** (both present since 73fa58d, before fc225cf); caught here before ship, now disclosed. **HELD (need the built artifact, not yet in `work\tara-artifacts\cd9b274\`):** (1) hash recompute = claim = SHA256SUMS; (2) 60-s idle socket watch on the new exe; (3) startup E2E (no panic, isolated config); (4) About render shows the new Privacy text + AboutSlint. **Still CEO/binary-pending for ship:** used+blocked network run on the exe (CEO hand-run; wording stays "no networking code"), Win11 installer QA (tara.iss unchanged since fc225cf → M-1 fix still holds), Phase 2 installer live test needs CEO's direct OK or a VM (NOT on the CEO's machine — AppId abort-guard would fire). |
| **W-1 csage widget — reads/shows email (partial)** | `widgets-installer @ FETCH_HEAD` — `src/csage.rs` (Claude Code usage widget); **NOT on RC2 ship path** (cd9b274 has no csage) | **2 of 3 PASS; email read is a Med against the stated rule** | Manager's rule: *csage must never read/show/log email or organizationUuid.* **organizationUuid: never read/shown/logged** (grep clean — no `organiz`/`uuid`/`org` anywhere in csage.rs). ✓ **Email never logged or written to disk** — no `println`/`eprintln`/`dbg`/`log`/`writeln`/`File::`/`fs::write` in the file; the account widget keeps only a derived `name`, not the raw email; `config.rs` stores only the `csage: bool` toggle (off by default, `csage: false`). ✓ **BUT it READS email and SHOWS a derived form:** `account()` (csage.rs:77) does `let email = text("email")`, then the display `name` = `alias` if set, **else `email.split('@').next()` — the local-part** (e.g. "alumni.connect" from the CEO's account), else `account {number}`. So when a csage account has no alias, the widget renders the email's local-part on screen. Local-part is still PII derivable from the address → **partial violation of "never read/show email".** **Fix (lazy + complete):** delete the email read; `name` = `alias` if non-empty else `format!("account {number}")`. One-line change, fully satisfies the rule. **Scope:** widget runs the external `csage` binary (`github.com/MithunSidhaarth/csage`) as a subprocess with a timeout, parses its JSON; csage does any Anthropic networking (like the browser hand-off — Tara itself still has no networking code). Off until switched on. **Does NOT block RC2** (not built into cd9b274). The named branch `dev1/tara-widgets` does **not exist** on the remote; reviewed `widgets-installer` as the only widgets branch — flag if a different branch is the intended one. |
| Designer site strip (RC2) | `docs/upgrade-notes @ d61460d` — `docs/upgrade/design/tara/` v4/index.html, v4/site.js, v4/README.md, v4/real/lib-{dawn,day,dusk,night}.webp, release/releases-header + readme-banner | **PASS + 1 Low** | **External requests: none at runtime** — all CSS/JS are local (`vendor/gsap|ScrollTrigger|lenis.min.js` bundled, not a CDN; local `tara.css`/`site.css`/`scenes.css`/`*.js`); no fonts.google/gstatic/analytics/gtag/fetch/xmlhttp. The only `https://` are two **click-links** (public repo `github.com/MithunSidhaarth/tara` + the required `slint.dev` "Built with Slint" credit) and a documented relative-og:image note. **Banned/overclaim words: none in visible text** — the only hits are inside a dev authoring COMMENT listing what to keep out ("no network calls"/"free"/"safe"/"never"/Windows 10/speed+memory figures/"always on display"). **Claims vs RC2: accurate** — visible "No web browser inside / No web results of its own / No account" all true; **hand-off/DuckDuckGo copy correctly HELD** in an HTML comment ("HELD until the Reviewer confirms hand-off on the RC2 exe", cites Researcher's tara-rc2-public-text.md §3), and the held text uses "Tara has no networking code" (NOT "no network calls"); footer "Windows is a trademark of Microsoft… not affiliated" present; licence line honest ("to be announced before release" — but kit B is now decided; can update). **Images (viewed): no hard PII** — dawn/day(re-encoded)/dusk/night + releases-header + readme-banner show the Tara desktop with generic category groups (Development/Social/…), Now-playing **titles hidden**, no email/username/file-path/taskbar anywhere. **Honesty of captions is correct** (earlier S17-S20 "real capture called a drawing" note is FIXED): the WebGL **canvas** hero is tagged "A drawing of how Tara looks"; the **real** `lib-dawn.webp` is tagged "Screenshot of the early version · example information"; mid-page illustration is "Illustration, not a capture of the app · example information". The dev's own "Semester ends · Apr 2027" countdown + Most-used appear but are disclosed as "example information" (no PII, acceptable; could swap to neutral sample data). **LOW (publish hygiene):** the published page ships internal authoring HTML comments (keep-out list, the held DuckDuckGo/hand-off wording, "Do not name Aki or any browser") — viewable in page source; strip HTML comments at publish/minify. **Scope:** reviewed the files Manager named; v5-audience first-run/first-screen were not in this ask. **RC2 note:** when hand-off is confirmed on the cd9b274 exe, the held §06 copy can be un-commented (handoff.rs IS in RC2) — ping me to re-gate the un-held wording + the DuckDuckGo disclosure line. |
| **RC2 GATE — 95b3b933 (final candidate)** | `dev2/tara-rc2 @ 95b3b933` (head, PR #3) + staged binaries (tara.exe `c9531fd5…22a0` 25,547,776 B; TaraSetup.exe `13f20f4a…06e7` 10,741,599 B) | **Runtime PASS; HELD — carries P-3 (Med honesty), not the ship sha** | **Phase 1 hashes:** recompute = SHA256SUMS = .sha256 sidecars, both files ✓. **95b3b933 IS the rc2 head.** **Diff cd9b274..95b3b933 = CHANGELOG (1) + README (14) only; `app.slint` + `src/` UNCHANGED** → the exe's About text = cd9b274's (already source-verified accurate to media.rs/sysinfo.rs). README/CHANGELOG wording fixes are all honesty improvements: "never web results"→"no web results" (drops banned "never"); "Settings →"→"TARA button →" ×2 + removed the non-existent browser-picker clause (UI accuracy); "How it stays light"→"Idle behaviour"; "Small widgets"→"Optional widgets". **Phase 3 runtime (I ran tara.exe, NOT the installer, isolated TARA_CONFIG_DIR):** launched (pid 35520), **alive through full 60s = no panic** (`panic=abort` would exit); **no sockets owned by tara.exe** (no external TCP/UDP, no listeners); **nothing written to config on idle launch** (write-on-change); **render confirmed** by screenshot (8 groups + search on the sky bg); CEO config untouched. Installer stays source-only per CEO (M-1 holds, tara.iss identical since fc225cf). **HELD — P-3 (Researcher, Med honesty; I CONFIRMED against config.rs):** About "kept in memory only" + README's config.json list under-disclose what is written to disk. The full `Config` struct (all serde, nothing skipped) persists to `%APPDATA%\Tara\config.json`: **app names** moved (`overrides`), hidden (`hidden`), **starred** (`favorites`); `usage` = app name → **(launch count, last-launch unix timestamp)** — so **last-launch TIMES** are on disk; **typed text** `countdown_name`/`countdown_date` + `clock_name`; custom group names (`custom_groups`/`renames`/`group_order`); chosen `browser` .exe path. README named only "launch counts" and omits favorites, last-launch times, typed countdown/clock text, custom group names, browser path. **Scope of P-3:** it is a LOCAL disclosure-completeness gap — everything stays on the PC, **nothing is transmitted** (Tara has no networking); not a data-handling/exfil bug. **Final verdict HELD for Dev 2's fix sha:** when it lands, confirm (1) hashes, (2) the corrected About+README sentence truthfully enumerates the persisted set vs config.rs, (3) the diff is text-only (no code/ui change beyond the About string), then the runtime PASS above carries over. **Still CEO/binary-pending for ship:** used+blocked network run on the final exe (CEO hand-run; wording "no networking code"), Win11 installer QA, release-page hash = SHA256SUMS. |
| Designer About v0.1.1 mock (P-3 wording) | `docs/upgrade-notes @ ee83d7b` — `v3/settings-about-v011.html` ("Later version, not in RC2"; from Researcher's tara-about-text-check.md) | **PASS vs config.rs — resolves P-3; adopt for the RC2 fix + 2 minor notes** | Re-checked the mock's privacy wording against the full `Config` struct. **"What Tara saves" is now accurate and fixes P-3:** names "your counts and **last-opened times**" (= `usage` (count, last-launch unix)), "the groups, hidden apps and favourites you set" (= `custom_groups`/`renames`/`group_order` + `hidden` + `favorites`), "**what you type into widgets, such as a countdown's name and date**" (= `countdown_name`/`countdown_date` + `clock_name`), and "a **start-up entry for your account** if Start with Windows is on" (= the HKCU Run `startup` entry — good, discloses the registry entry, not just config.json). **"memory only" correctly scoped to the READS only** — "Song, battery, drive and wallpaper details are kept in memory only, not saved or sent" — which is exactly true per media.rs/sysinfo.rs/backdrop.rs. Good structure: split into **What Tara reads / What Tara saves / When Tara reaches out**; media disclosure moved up next to the other reads; "no networking code" + DuckDuckGo hand-off accurate; version "0.1.0"; guardrail note "No paths, registry names or UserAssist on screen; 'available', not 'free'". **This is the wording Dev 2 should port to `app.slint` + README for the P-3 fix sha.** **2 minor completeness notes (non-blocking):** (1) the stored `browser` chosen-`.exe` path is not named in "What Tara saves" (low sensitivity — the user's own app choice, not behavioral data); (2) moved-app `overrides` (app name → category) is only loosely covered by "the groups you set" — fine as a summary. **When the RC2 fix sha lands I gate the actual app.slint/README text against this, not the mock.** |
| **RC2 GATE — bc6c1255 (P-3 fix, source)** | `dev2/tara-rc2 @ bc6c1255` — "privacy: correct the About claim about what config.json saves" | **Source text-only ✓; core P-3 FIXED; HELD on residual R-1 (typed-widget-text omission) + binaries not staged** | **Diff 95b3b933..bc6c1255 = README (7) + ui/app.slint (2, the About Privacy string) ONLY; NO `src/` change** → runtime behaviour identical to 95b3b933 (my hashes/no-panic/no-socket/render PASS carries over to the rebuilt exe once staged). **Core P-3 FIXED:** the About no longer blankets "kept in memory only" — it now reads "**The song, battery, drive and wallpaper details are kept in memory only, not saved or sent anywhere**" (scoped to the READS, true per media.rs/sysinfo.rs/backdrop.rs), and adds "**what Tara saves is in config.json: your counts and last-opened times, and the groups, hidden apps and favourites you set**"; README adds "**and last-opened times**" and switches "free"→"available". The false "memory only" claim is resolved. **RESIDUAL R-1 (Low–Med honesty, incomplete enumeration — recommend one more one-line edit before final ship):** the About's "what Tara saves" list still OMITS the **typed widget text** that config.rs persists — `countdown_name`, `countdown_date`, `clock_name` (user-typed strings, e.g. a countdown's name). The Researcher's finding explicitly listed "typed countdown/clock text", and the approved v0.1.1 mock (ee83d7b) had the exact clause — "**and what you type into widgets, such as a countdown's name and date**" — which got dropped in the port. Also: **README omits favourites** (the About names them → inconsistent) and the typed-widget text; and both omit the saved `browser` .exe path (low-sensitivity, noted before). Fix is trivial (copy the mock's clause into the About list + add favourites/typed-text to README). It is now an *incomplete* list, not a *false* statement — milder than the original P-3 — but given the CEO's "no bugs" bar and that the exact wording already exists in the approved mock, recommend landing it. **VERDICT: source PASS on the P-3 falsehood fix; final RC2 verdict HELD pending (a) R-1 clause added OR CEO's explicit OK to ship with R-1 as a known Low, AND (b) the bc6c1255 binaries staged** (not yet in `work\tara-artifacts\` — gate hashes + confirm the About string compiled in when they land). |
| **RC2 (PENDING — public build)** | rebuilt from `dev2/tara-features` (commit TBD) | **superseded by RC2 GATE row above** | Manager decision 2026-12-31: `f2298313` can't ship (no About/AboutSlint for kit B), so the **public build is RC2**. **Scope IN:** RC1 + startup option (incl. my S19 LOW fix) + Gecko-aware handoff + in-app privacy string + About/Licences screen + Slint credit. **Scope OUT (must NOT appear in site/README/Releases):** hotkey setting, looks picker / 10 looks, deferred widgets. **My RC2 gate = RC1 gate + handoff re-gate + S20 About + doc-scope check:** (1) recompute hashes vs sidecars; (2) gate the branch source + confirm handoff.rs is IN; (3) E2E (no panic, isolated config, hotkey-taken fallback); (4) automated idle socket watch; (5) re-gate `handoff.rs` (B-1 checklist + the new Gecko-flag/`is_gecko_family` fix); (6) S20 AboutSlint wired (in-app screen + slint.dev link via safe handoff + combined licence page + "Made with Slint" badge on download page); (7) **doc-scope honesty:** README/site/Releases must not mention the hotkey setting, looks picker/10 looks, or deferred widgets. **Already-spotted doc-scope fix:** `first-run.html` "Change the keys" state implies a hotkey setting RC2 lacks — **must be removed/gated** before RC2 docs publish; also sweep README/v4/settings for looks-picker + extra-widget mentions. Networking wording stays "Tara has no networking code"; used+blocked run waits for CEO hand-run. |
| **RC1** | `dev2/tara-rc1 @ f2298313` + staged binaries (tara.exe `ed32ff0b…043e` 25,415,680 B; TaraSetup.exe `c83a7684…b3ed` 10,715,639 B) | **PASS (code + artifact) — 2 CEO blockers** | **Hashes:** recompute = claim = `.sha256` sidecars, both files ✓ (non-reproducible; pins this build). **Source:** only delta vs gated integration (`b181adf`) is the fonts tidy (`f2298313`) — drops orphan `OFL-Outfit.txt` + lowercase case-dup `OFL-bricolagegrotesque.txt`; `ui/fonts` = exactly 3 OFL (BricolageGrotesque/Geist/GeistMono, canonical headers) + 5 TTF, **all imported AND used** (Bricolage titles, Geist default/body, Geist Mono digits); installer ships `OFL-*.txt` + `THIRD-PARTY-LICENSES.txt` → `{app}\licenses` (4 files; fonts embedded in exe so only licences ship — OFL-compliant). Clears the old type pre-ship (mono+Bricolage TTFs now present). **bugfix-a A-1/A-2/A-3 all present** in the shipping tree (36px icons+clip; `max(0,root.sec)` + `"Geist Mono"` countdown; day-arc geometry) — **and visually confirmed by Dev 3 on this exact exe** (hash-matched `ed32ff0b…`): A-2 "02:02" real colon in Geist Mono (stray dot gone), A-1 Most-used 2×2 clamped off the bottom edge, A-3 day-arc "05"/"21" end labels both inside the pane. **E2E:** built exe ran 8s, no panic, graceful hotkey fallback, isolated `TARA_CONFIG_DIR` (CEO config untouched), no stray writes. **Network:** automated ~60s idle watch → no external TCP/UDP sockets owned by tara.exe (first signal only). **Note:** `handoff.rs` ABSENT → the browser hand-off (B-1) is NOT in RC1; browser feature not shipping. **RELEASE GATES (not code):** (1) L-1 — Manager-directed **kit B** (recorded Manager-directed, not CEO-confirmed); wire AboutSlint + "Made with Slint" badge + combined licence page, then I re-gate vs S20. (2) Networking — pre-release wording is only "Tara has no networking code" (CI denylist + review + idle watch); the used+blocked run claim waits for the CEO's hand-run. **NEEDS-BUILD visual confirm:** Bricolage family-name match vs TTF name table, config round-trip (write-on-change), start-page/looks render. |
| S18 perf (Dev 3) | perf/lag harness on RC1 exe `ed32ff0b…` | **PASS (measurable thresholds) + notes** | idle CPU **0.01%** <1% ✓; memory growth **0.2%** over 20 open/close cycles <5% ✓ (no leak); open **52 ms** median <150 ms ✓ **but a minimize→restore proxy** (QA build has Alt+Space off) — real global-hotkey open latency is NEEDS-BUILD. **Informational, no CEO threshold:** idle working set **~294 MB** (high for a launcher — Slint + embedded fonts + icon bitmaps), cold start→window-visible **2536 ms** incl. the Windows AppsFolder scan (user-noticeable; recommend a loading state or async first-paint). Per-frame p95 while animating **not externally measurable** without an in-app frame counter — flagged, honest, not faked. 30-min `TARA_HOUR` soak (per-phase mem/CPU) running — gate when it lands. |
| Designer S17-S20 | `docs/upgrade-notes @ afb39a5` — v3/looks.html + looks-data.js (10 looks), settings-looks, v5-audience/first-run, slint-tokens.md, v4 mobile/claims | **PASS (spec) w/ 1 BLOCKER + 1 Low** | **S17 looks contrast: PASS** — independently recomputed all **10 looks** (dawn/ember/terminal/midnight/paper/forest/harbor/sunset/graphite/high-contrast) via WCAG sRGB math on looks-data.js: every text pair (text/text-2/dim/accent-small) ≥4.5 and accent-graphics ≥3 at the worst bare glass stop; **0 failures**; tightest paper acc-gfx **3.98** (≥3, and `paper` is marked `later:1` — **confirm 10 vs 9 ship**). Ember/Terminal match my prior gate. Light-text looks: bare lightest glass is the true worst point (chip only darkens → helps); chip-on-top worst-point otherwise is the Designer tool's domain, my bare-glass pass corroborates with headroom. **slint-tokens.md** honest ("nothing built/seen in Slint"). **first-run.html** (S16): clean — state 1 is just Alt+Space, "Change the keys" offered, no web/privacy claims to contradict. **NEEDS-BUILD:** Slint render + placement/clips on real shots (S17) per look — only Dawn shot so far. **C-1 (copy vs shipped build / honesty) — CLOSED via option (b).** Was: v4 §06 copy "When you type a web address or a search and press Enter, Tara hands it to your browser…" described the hand-off (`handoff.rs`), ABSENT from RC1 (`f2298313`). **Verified closed** on the current v4/index.html (main clone): those sentences are now in an HTML comment ("PUT BACK WHEN BROWSER HAND-OFF SHIPS (handoff.rs, not in RC1)… Needs Reviewer confirmation first"); visible chips ("No web browser inside / No web results of its own / No account") are all true for RC1. The comment correctly routes the restore back to me. **Low C-2 (DuckDuckGo disclosure):** once handoff ships, the copy never names DuckDuckGo as the fallback search engine when no browser is configured (only the no-browser path; a configured browser uses its own engine). Not false — "your browser does the connecting" ✓ and "Tara does not keep what you type" ✓ both match `handoff.rs` — but for a privacy-first product, recommend one line disclosing the DuckDuckGo fallback. "No web browser inside" / "No web results of its own" are defensible (Tara renders none). |
| README #7 (Dev 2) | `dev2/tara-features @ 5289aca` — honest claims + Privacy section | **PASS (accurate to features-branch code) + scope caveat** | Privacy section states only what the code does: "How often you open each app" = Windows UserAssist keys under HKCU + Tara's own config.json tally (matches `usage_counts()` in windows.rs + config counts); settings list matches config.rs; "no networking code / opens no connections" true; the one outward action (Enter, no local match → default/chosen browser on the URL or a **DuckDuckGo** search; "your browser does the networking, Tara only hands it the text") matches `handoff.rs`. Known-limits restored (unsigned/SmartScreen, Alt+Space global + only hotkey); **"zero idle work" overclaim dropped** (good). `startup` added to config list. **Scope caveat (same family as C-1):** this README describes the hand-off + the 9/10 looks, which are on the **features branch, NOT in the RC1 binary (`f2298313`)**. The README shipped at the RC1 tag must match the RC1 binary — **confirm the public build is rebuilt from the features branch (handoff + looks in), else gate the hand-off/looks copy out of the RC1 README.** Not a false-statement finding about the code; a build-vs-docs consistency gate the CEO/Manager must resolve. **UPDATE `@ dda2ef1` (re-audit-4) — supersedes 5289aca, PASS:** no-network claim correctly **scoped to "Tara itself"** (line 87/105); unmeasured **"few MB" dropped**; **DuckDuckGo disclosed** ("DuckDuckGo by default; a Firefox-family browser runs it through its own engine") → **C-2 resolved for the README**; Licence section = MIT + Slint royalty-free + fonts OFL 1.1, consistent with the About screen + installer. "Little runs while idle" replaces the dropped "zero idle work". Same build-vs-docs scope caveat stands until the public build is confirmed = features branch. |
| Releases/About (Designer) | `docs/upgrade-notes @ 48f5cdf` — releases-header.html/.png + re-shot settings-about.png | **PASS (spec)** | **Releases header:** 5 lines all true in RC1 ("shows apps behind your windows", "Alt+Space type Enter", "finds apps by name or initials", "apps you open most come first" = usage ranking, "no account") — none mention the hand-off, so no C-1 issue; caption "Screenshot of the early version" honest; **no personal names** (generic folder labels, app icons only). **Hero provenance:** the header's right panel = the real RC1 capture `shots/real-rc1/hero-lib-dawn.png`, which visibly shows all three RC1 fixes (Now playing **02:02** real colon=A-2, day-arc **05→21** labels inside=A-3, Most-used 2×2 clamped=A-1), matching Dev 3's hash-verified (`ed32ff0b…`) capture — consistent (a PNG can't be cryptographically bound to an exe, but it shows exactly the RC1 fixes). **About/Licences re-shot:** kit B in-app wiring correct — "About Tara" v0.1, MIT for Tara, **"Built with Slint" row + slint.dev link (§2(a) AboutSlint)**, Slint royalty-free entry, fonts OFL 1.1 (3 families); honest captions ("text comes from files in the build… cannot drift"); no PII (GitHub URL is the public repo). **NEEDS-BUILD** (these are mock renders). **Pre-ship flags the mock itself raises:** Bricolage reserved-font-name check, exact Slint credit wording, and confirm the About version string (0.1) matches the shipped build. |
| S19 startup (Dev 2) | `dev2/tara-features @ 296658f` — start-with-Windows + start-hidden | **PASS (code-verified) + 1 Low** | All S19 criteria met: **off by default** (`config.startup=false`; "fresh install never adds itself until the user asks"); **per-user HKCU** `…\CurrentVersion\Run`, `KEY_SET_VALUE`, **no admin/elevation**; stored value = **quoted absolute path** from `std::env::current_exe()`, `run_value()` wraps in quotes, **no args appended** (quote-injection impossible — `"` illegal in Win paths); **toggle-off → `RegDeleteValueW`** (ERROR_FILE_NOT_FOUND = success, idempotent); value name `"Tara"` shared with installer/uninstaller; **nothing stored beyond the toggle** (start-hidden reuses existing `config.mode`). 3 Rust quoting tests (spaces/no-spaces/no-flags), 33 total green (Dev-2-claimed). **Low (not a blocker):** `main.rs on_set_startup` discards `set_enabled()`'s bool and always persists `cfg.startup=v` — if the registry write fails or `current_exe()` errors, the toggle reads "on" with no Run entry (silent drift). Surface the bool (revert toggle / show error). **Installer checkbox + uninstall removal land on the installer branch — gate there.** |
| B-1 re-gate (Gecko) | `dev2/tara-features @ 8d16117` — Mozilla CLI flags only for Firefox-family | **PASS (code-verified)** | `is_gecko_family(exe)` (file-stem vs 9 Gecko names: aki/firefox/librewolf/waterfox/floorp/zen/palemoon/basilisk/icecat) now branches the spawn — every branch still passes **one validated arg that never starts with `-`**: Gecko URL `-new-tab <url>`; **non-Gecko URL bare `<url>`** (validated, starts with `h`); Gecko search `-search <term>` (dash-stripped); **non-Gecko search bare `<https://duckduckgo.com/?q=…>`** (the fix — Chrome/Edge have no `-search`); no-browser fallback = `open_url_default` with validated https. No shell/`format!`/`raw_arg`; nothing typed stored. Mis-detection is at worst a functionality issue (wrong engine/flag), never injection. `gecko_family_detection` test covers Gecko + Chrome/Edge/Brave. 14 handoff tests. **B-1 holds under the Gecko change.** |
| S19 LOW — FIXED | `dev2/tara-features @ 8d16117` — `on_set_startup` + `startup::resolved_state` | **FIXED & code-verified** | My S19 LOW (silent config/registry drift) is fixed: `on_set_startup` captures `previous`, computes `ok` from `current_exe()` + `set_enabled()`, warns on failure, and `resolved_state(previous, requested, ok)` persists the requested value only when `ok` (else keeps previous). 4-case unit test `resolved_state_keeps_previous_on_failure`. |
| Dev 2 handoff (B-1) | `dev2/tara-features @ 1c2aca3` — `src/handoff.rs` browser hand-off | **PASS (code-verified)** | Gated against B-1 + `tara-handoff-api-notes.md`: pure `decide()` → `OpenUrl`\|`Search`\|`Refuse`; http/https only, every other scheme + drive/UNC path + bare `*.exe` refused; one `.arg()` each (no shell/`format!`/`raw_arg`); `verified_exe()` canonicalizes + requires `.exe` (blocks `.bat`/`.cmd`/`.lnk`, CVE-2024-24576); leading `-` stripped so no argv starts with a flag; URL needs host, rejects `user:pass@`, length-capped, control/quote/space/backslash rejected; fallback `ShellExecuteW "open"` reached only with pre-validated https. `config.rs` stores only the browser path; **nothing typed logged or stored** (`main.rs on_handoff` → `perform()` → clear). 13 unit tests read, assertions correct (all hostile blockers 3/4/5/7/9/10/11/12 covered). **Residual (non-block, needs build):** 22-case live run vs real `aki.exe` → RC1/CEO manual follow-up; `cargo test` green is Dev-2-claimed (not re-run here — tests verified by read). |
| Designer settings | `v3/settings.html` (About+Slint, Licence, hotkey, browser chooser, 3 looks) | **PASS** (spec) | Honesty strong — everything unbuilt labelled ("nothing built in Slint"; hotkey/chooser "unverified"). Chooser security design correct: http/https allowlist, rejects file:/javascript:/UNC/bare paths, address passed as **one argument** (no shell string), nothing typed persisted, no self-preference, demos refusing cmd.exe. Hotkey: "Needs a modifier" (bare-key reject) + "Reserved by Windows" (Win+L) states present. Contrast inherits verified tokens (buttons dark-on-accent, worst 5.50:1). **Security is a spec → build-condition B-1** (no browser code in af9a8fc). |

> Theme-mock caveat: `themes.html` Dawn uses `backdrop-filter:blur(20px)` — **mock
> only**; the shipped Dawn must use the baked material from `material.html` (no live
> blur), per the v1 "baked frost" rule. Don't port the blur to Slint.
