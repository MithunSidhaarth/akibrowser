# Aki upgrade plan v1

Manager: decisions on Researcher 1's reports (A to E). 2026-12-20.
Status: **mockups pending owner approval. No product code until approved.**
Principle: fewer features, each one honest, fast and beautiful. Cut before adding.

## OWNER PRIORITY #1: AD BLOCKING IS A MUST (2026-12-20)
Ad blocking is a **release gate**, not a nice-to-have. No build is declared ready unless all of this holds on desktop and Android:
1. uBlock Origin is bundled, on by default, on in private windows, cannot silently fail (health check N1 repairs or tells the user), and updates itself (desktop: policy + AMO auto-update; Android: explicit `update()`).
2. Works on first launch: nothing loads before the blocker is ready (Android readiness gate; desktop bundled, not a network install).
3. YouTube is tested by the owner on a real PC and a real phone with the shipped build, and the result is recorded in docs/upgrade/review/adblock-test.md. Known ceilings (server-side ad insertion, the YouTube app, sponsored segments) are stated honestly; marketing wording follows the evidence.
4. Fallback layers stay on (ETP strict, Gecko content-blocking categories on Android).
5. No ads, sponsored tiles or affiliate links in Aki's own UI, ever.
Dev 1 and Dev 2 do this FIRST in their P0 lists. The Reviewer treats any gap here as a Blocker.

## 0. Decisions (owner delegated to the Manager)

| # | Question | Decision |
|---|---|---|
| A | Taskbar icon direction | **Plated flat mark (candidate A).** Ink plate (C) for private window. Small-size variant (A-small) for 16/20/24. |
| B | Open the "a" so it stops reading as "9" | **Yes.** |
| C | Window buttons | **CEO decision 2026-12-20: Dawn dots (option B) are the default**, top-left in the sidebar row; Windows-in-Dawn (option C) is the Settings alternative. Spec: design/desktop/window-controls.html. Snap Layouts on the left needs a build. |
| D | Palette source of truth | **docs/brand.md** (#ff9e7a, #ff7eb0, #8d7bff, accent #59d0ff). Reconcile the 13 "Dawn Line" files to it, defined once as CSS variables. |
| E | "Zero ads incl. YouTube" claim | **Do not promise it.** Wording: "blocks ads across the web, including most on YouTube", with the honest ceilings. Revisit only with device evidence. |
| F | Signature enforcement | **ON by default.** Delete the `false` entry. Web Store installer moves to Labs, default off, explicit opt-in. |
| G | Ad blocking | **uBlock Origin bundled via policies.json**, on in private windows, auto-updating, plus a health check (N1). Remove the silent install. |
| H | Updates | **Phase 0 now:** in-app "new version" notice from the GitHub Releases API, once a day, opt-out, disclosed. Real updater later. |
| I | New features to build | **N1** ad-block health, **N2** measured memory. N3/N4/N5 later, after validation. |
| J | Start themes | Keep **quiet, launchpad (+board as light), columns (renamed Spaces)**. Build **Ledger** and **Workbench**. Harbour = stretch. Cut the other 14. |
| K | Privacy defaults | Recall **opt-in**. Rewind **cut**. Quad9 DNS **disclosed** in Settings. Start-page search uses the default engine, not Google. |

### Decisions after research F (verification), 2026-12-20
| # | Fact (F-verification.md) | Decision |
|---|---|---|
| L | Surfer does not package `distribution/` on Windows | Dev 1 adds a `src/` overlay + `package-manifest.in` patch; bundled AMO-signed uBO xpi in `distribution/extensions`; needs one CI build to confirm |
| M | `private_browsing` is a separate ExtensionSettings key | Policy sets `normal_installed` **and** `private_browsing: true` (normal_installed, not force_installed: on by default but the user can turn it off — a privacy browser must not trap the user) |
| N | `general.useragent.override.<host>` is read by nothing | **Cut** AkiChromeUA and the Web Store installer from the build (also removes the signature-off pref). Proper Web Store flow = ideas backlog, LATER |
| O | requestProcInfo is per-process under Fission | Sleep Saver shows **no MB numbers**; "N tabs resting" only |
| P | browser.ml is experimental | Never call extractive features AI or summary; rename them |
| Q | No 2026 evidence uBO handles YouTube on GeckoView | Softened claim stands; device test decides |
| R | CI smoke is feasible (geckodriver, emulator) | Reviewer builds it; YouTube from CI never a gate; never ship DisableDeveloperTools |

## 1. Cut list (removed from the shipping build)
Rewind, Locked spaces, Ghost spaces, Page Watch, Capture studio, Compare tabs, Side apps,
AkiChromeUA + Chrome Web Store installer (decision N), Universal-undo tab/move part (keep typed-text rescue, opt-in), Look variants (keep one),
sounds, Aki cursor, 14 start themes, launch-animation hold (cap at 1.2 s, skippable),
vendor-seeded quick tabs, Beam (removed from build; revisit with a safe design),
Android Hand-off (hidden until a server and E2E exist).
Hidden behind **Labs** (default off): Highlights, Space snapshots, Shelf, Ask/Rewrite selection.

## 2. Workstreams

### Dev 1: Desktop (src/aki/**, src/zen/**, prefs/zen/**)
P0 (security/honesty, do first):
1. C-01/C-02 signature pref; fix docs/chrome-extensions.md contradiction.
2. Ad blocking G: policies.json, bundled uBO with pinned version + SHA-256, remove silent install and the welcome duplicate, welcome "NO" must disable. N1 health check.
3. C-08 Recall opt-in + exclusions; C-17/C-09 whitelist actor messages and derive URL in the parent; C-18 move first-window observers to a singleton; C-22 remove fake MB numbers (N2 measured via requestProcInfo, else no number); C-32 default search engine; add CSP to aki-newtab.html and theme docs; C-19.
4. Execute the cut list in section 1 (delete code, prefs, jar entries, docs).
P1 (design/feel):
5. Motion spec (A section 4): one spring token, compositor-only, fix the four jank items, make reduced motion real for Zen's own transitions.
6. Icon system "Aki Line" on Nucleo-18: delete X1 set, draw about 8 glyphs, prune the space-icon picker to about 24, mono AI glyph, merge copy-URL into the site-data panel, settings icon to Nucleo.
7. Palette reconcile (decision D), WCAG fixes (solid accent button with dark ink, 70% resting icon opacity).
8. Start themes: delete the 14, fix quiet/launchpad/columns per D section 3, no invented data anywhere, no vendor defaults.
Each item: small commit, tests where logic exists, "needs a build to verify" noted.

### Dev 2: Android (android/**) then branding
P0 (blockers B1 to B6):
1. PromptDelegate (alert/confirm/prompt/choice/file/date/auth), PermissionDelegate (camera, mic, location, notifications) with Android permission flow, downloads via onExternalResponse with notification and Downloads screen, session persistence (SessionState) with lazy restore and retry cap, onFullScreen.
2. B6 private-tab leak (peek/pin), S2 FLAG_SECURE in private, suggestions off in private, S4 HTTPS-only, S5 single URL guard in open(), B12 external schemes (tel, mailto, upi, intent) with an allow-list.
3. uBO: update() on start and every 12-24 h, readiness gate before first load, keep YouTube links in-browser, honest status text (B15), batch the blocked counter (B14).
4. Medium/Low from B as time allows; edge-to-edge status bar contrast (B11); home screens 5 to 2 (honest, favicons, per-minute clock).
5. Pin GeckoView and uBO versions plus SHA-256 in CI (S8); versionName from the tag (B24).
Branding (small, can be done first because the owner cares most):
6. Taskbar/app icon: decisions A and B. Generate the full .ico set (16/20/24/32/40/48/64/256), fix Start tiles (square 70/150), distinct private-window icon, Android adaptive icon + monochrome layer. Edits to windows-installer.yml/surfer.json one editor at a time with Dev 1.
Then: **help Dev 1** with Ledger and Workbench themes (Dev 2 owns ledger.*, workbench.*).

### Reviewer 1
Strict, per quality-bar.md. Reviews mockups first (contrast, copy, honesty), then every diff line by line. Runs the checks in section 6 of the bar. Faults to the Manager with severity.

### Researcher 1 (round 2, research only)
Settle the UNVERIFIED items that sources can settle: does `distribution/policies.json` + `distribution/extensions` work in a Surfer/Zen build; `general.useragent.override.*` behaviour; `ExtensionSettings.private_browsing` on our Gecko; `requestProcInfo`; any evidence of uBO + YouTube on GeckoView; GeckoView 16 KB alignment; Firefox on-device ML runtime presence. Output: docs/upgrade/research/F-verification.md.

## 3. Gate before any build
1. Mockups approved by the owner (taskbar icon, desktop chrome, start themes, Android home and tab switcher).
2. Reviewer: zero Blocker/High on the diff, test floor 72 passing, theme matrix clean.
3. Only then: CI Windows installer and Android APK. Both are "needs device/build to verify": the owner's own test is the real acceptance.

## 3b. Simulation and verification (owner: "simulate everything and check")
Layers, cheapest first. Reviewer owns the harness (`tools/aki/sim/` or `docs/upgrade/review/`), Researcher 1 settles feasibility.
1. **Static + unit**: node tests (floor 72), pref YAML parse, jar/moz.build path check, grep rules, ESLint on changed JS.
2. **Render sim**: every kept start theme x 1440x900 and 390x844 x light/dark x motion on/off x empty/sample states in Playwright; assert no console errors, no third-party requests, no overflow, contrast ratios computed, every shown key hint has a handler, no invented data outside a labelled sample.
3. **Logic sim**: stub the bridge and the Gecko APIs in node to exercise the pure logic (ad-block health state machine, memory attribution, Recall exclusions, URL guards, actor message whitelist) with failure injection (offline, uBO removed, uBO disabled, update fails).
4. **CI smoke on the real build** (needs the build; design now, run after): Windows: launch the built aki.exe with a fresh profile (headless/Marionette if feasible), assert uBO installed + enabled + allowed in private windows, prefs as shipped (signature enforcement ON, strict ETP), start page loads, no crash in 60 s. Android: build + lint + unit tests, then an emulator job (GitHub runner, KVM) that installs the APK, opens a page, asserts uBO ready before first load, a file prompt appears, a download completes, tabs survive process kill.
5. **Network sim**: loading a known ad-test page and a YouTube watch page in the CI smoke to record whether ad requests are blocked (datacenter IPs may be bot-challenged, so this informs but never replaces the owner's real-device test).
6. **Owner real-device test**: docs/upgrade/review/adblock-test.md on PC and phone.
Every report states what was simulated, what was not, and why.

## 3c. Push and release rules (owner granted push and publish on 2026-12-20)
- Work on feature branches, small commits, PRs with the required attribution line. **No force-push, ever.** Merge to `main` only through a PR the Reviewer has signed off (zero Blocker/High), unless the owner says otherwise.
- Release = **preview pre-release** only (e.g. `v1.1.0-preview.1`, `android-v1.1.0-preview.1`), built by CI from the exact reviewed commit; the release notes record that commit SHA, SHA-256 of each asset, and a plain "what is verified / what is not" list. No overclaiming (fixes the tag/binary mismatch found in E).
- No release until: mockups approved, Reviewer sign-off, simulation layers 1 to 4 green, ad-blocking gate conditions 1 to 2 and 4 to 5 met. Layer 6 (owner's device test) follows the first preview and decides whether it is promoted.
- Keep the update URL dead (`.invalid`) per CLAUDE.md until a real update host exists.

## 3d. RC1 scope freeze (CEO, 2026-12-20: "everything done before this session ends", usage at 45%)
Goal of this session: **one verified preview of Windows + Android built from reviewed commits**, plus a clean handoff for the rest. Scope freeze, in priority order; anything not listed is deferred to the next session (docs/upgrade/handoff.md).
**IN (RC1):**
1. Ad blocking, desktop + Android (reviewed, fixed). Desktop RC1 keeps uBlock Origin's own toolbar button VISIBLE (default_area navbar) as the surface; Aki's custom shield/panel is deferred.
2. Security/honesty: signature enforcement ON (Web Store cut), Recall opt-in, actor whitelist, no MB numbers, CSP, default search engine, Mods store and dead Share hidden.
3. The cut list (code removed) and the 14 theme deletions; idle timers fixed.
4. Dawn dots (CSS only, spec in design/desktop/window-controls.html) with the Windows-in-Dawn alternative in Settings if cheap, otherwise Dawn dots only.
5. New app icon assets (aki.ico, aki-private.ico, tiles, installer, surfer.json backgroundColor) and the palette tokens.
6. Android P0: item 1 fixes, item 2 (private/URL/schemes/HTTPS-only), item 3 (prompts, permissions, downloads, session persistence, fullscreen), item 4 (CI pins, versionName), Android icon.
7. Reviewer sign-off with zero Blocker/High, sim harness green, CI smoke layer where cheap.
**DEFERRED (next session):** signature details (Dawn line, space light, shield fill, breathing tabs), Aki shield/panel, new start themes (Ledger, Workbench, Harbour), Android home redesign, all feature pages, stand-out features (Receipts, Pulse, UPI Pay-Safe, Peek-first links...), website, auto-update, Play Store, Mac/Windows fallbacks beyond the above.
**Integration:** Reviewer 1 owns the integration branch `release/v1.1.0-preview.1`: merges signed-off branches in dependency order, runs the harness, then (with the CEO's push confirm in that terminal) pushes it and triggers the Windows installer and Android workflows from that exact SHA. Release notes list what is and is not verified.

## 4. Needs the owner personally (cannot be delegated)
- Android release signing keystore as GitHub secrets (B8): otherwise every APK has a different signer and cannot update in place.
- SignPath application and a second approver (the repo has one committer).
- Pushing branches, opening PRs, publishing releases.
- Testing the build on a real PC and phone, including YouTube.
- Interviewing about 10 BMSCE students before building class mode (N3).
- A real update host before the `.invalid` URL is changed (CLAUDE.md rule 4).

## 5. Deferred
Website (aki-website repo), N3/N4/N5, Play Store submission, Import-from-Arc (time-boxed hook after 22 Dec 2026, only if the export format is verified).
Window controls (design release backlog): RC1 ships only the Dawn-palette recolour of the existing dots (dev1/dawn-dots). Deferred — the sidebar top-left re-placement, the `aki.window-controls.style` = dots|windows pref + its Settings option, the keyboard tab stops, and the Snap-Layouts rework (all build-gated, multi-file).

First run (Dev 3, dev3/design-firstrun): owed after the release candidate. (1) A build-time mochitest for the four-card flow (Zen's old welcome mochitests were deleted with the old flow). (2) The empty-state "Open Settings" button and the import-failed state ("Could not read the bookmarks... Try again"), which need a way to read the migration wizard's result. (3) Verify on a build: the wizard, "Start empty", the Light/Dark switch, 125/150% layouts. Private night line: "replace the loading line" (no Dawn loading line exists yet). Start page: a 7-day tracker count (AkiSleepSaver exposes only today).

Literal `about:newtab` falls through to stock Activity Stream (2.0.1, low — Dev 2, 2026-12-25): visiting the literal `about:newtab` URL loads Firefox's stock Activity Stream page (empty React `#root`, `body.activity-stream`, `activity-stream.bundle.js`) instead of the Aki start page. The override is correct where it matters — `AboutNewTab.newTabURL`, `BROWSER_NEW_TAB_URL` and `browser.startup.homepage` all resolve to `chrome://browser/content/aki-newtab/aki-newtab.html`, so real new-tab/home/UI paths show the Aki page; only someone typing `about:newtab` by hand hits the blank stock page. Fix: redirect/override the `about:newtab` registration to the Aki chrome URL. Verified on build b0ffdc1 (CI run 51779585786) via Marionette.

Android item 3 (Dev 2): RC1 ships parts 1–2 only — full-screen video and downloads. Deferred to the next Android release, in this order:
1. **File upload (PromptDelegate) — first in the next release.** College portals need to attach files; without it a web `<input type=file>` does nothing. Needs an ActivityResult launcher in MainActivity feeding URIs back to the Gecko file prompt. The rest of PromptDelegate (JS alert/confirm/prompt, beforeunload) rides along; until then Gecko auto-dismisses them safely.
2. **PermissionDelegate** (camera/mic/location/notifications). GeckoView denies by default now, which is safe and on-brand for a privacy preview; this adds the prompt + the Android runtime-permission bridge so a site can actually be granted access.
3. **Session persistence** (SessionState saved on pause, restored on start through `gate.whenOpen`). Tabs reset on a cold start until then. Most integration-heavy — it touches the gate/revive/private-tab path — so it lands with a device to verify, not blind.

### v2.0.1 build-gated items (Dev 1, 2026-12-26 — notes only, held by Manager)
These three are written up here, not coded, because they are build-gated (the engine owns the behaviour, so they can't be verified in the cloud env).

1. **Dawn dots → sidebar top-left (spec §1).** Fix the position only: move the three Dawn dots from the fixed top-right notch into the first row of the expanded sidebar, left-aligned (three 32 px cells, 12 px dots, 32 px row; order pink, coral, violet from `handoff-window-controls.md` — do not change that colour spec). Interception point: today the caption buttons (`.titlebar-buttonbox-container`) are `position: fixed` top-right in `src/aki/window-controls/aki-window-controls.css`; the target is the sidebar's top row. Files: `src/aki/window-controls/aki-window-controls.css`, plus almost certainly a reparent/anchor in JS and the sidebar top-row markup. Risk: re-anchoring the caption buttons can break Gecko's per-window show/hide of min/max/restore and the hit-area, and overlaps the already-deferred `aki.window-controls.style` rework listed above — do it against a build.

2. **"Customize Firefox Home" string override (Manager task 2).** Replace the Settings string "Customize Firefox Home" with Aki wording. Interception point: it is a Firefox preferences Fluent string (home pane of `browser/preferences/preferences.ftl`, message id to confirm in a build, e.g. around `home-prefs-content-header` / the home-pane title); there is no ftl-override mechanism in the repo today. Mechanism: ship an Aki override `.ftl` and register it so it wins the l10n cascade (a `jar.inc.mn` entry + a Fluent override file), or a `.patch` on the upstream `.ftl`. Files: a new override `.ftl` + its jar registration, or a patch on the upstream preferences ftl. Risk: a Fluent override must match the exact message id and attributes or the string silently falls back to upstream — confirm the id and that the override loads in a build.

3. **about:newtab typed-literal redirect (Manager task 3).** Make typing `about:newtab` land on the Aki start page. Today `AboutNewTab.newTabURL` (set in `src/zen/common/ZenPreloadedScripts.js`) only governs programmatically opened new tabs; a typed `about:newtab` loads Firefox's activity-stream page. Interception point: either the about redirector / `AboutNewTabService` (so the `about:newtab` channel resolves to the Aki chrome URL) or a load-time swap in the tab/urlbar load path. Files: `src/zen/common/ZenPreloadedScripts.js` plus wherever the redirect is hooked (possibly a `.patch` on the about redirector). Risk: must not break `about:home`, session restore or the empty-tab fast path; `about:newtab` is upstream-handled, so confirm the real interception point in a build before shipping.

### v2.0.2 queue (Dev 1, 2026-12-28 — notes only, do not start)
Deferred out of 2.0.1 because the RC is frozen for the running build. Decisions
are the Manager's (2026-12-28), from the UX-pass triage of
`docs/upgrade/design/ux-pass-2.0.1.md`. Everything here is build-gated except
where noted.

1. **Ad-blocking control in Settings (UX-pass §3).** The spec wants Settings to
   open with three switch rows on top — ad blocking, AI, start page. Blocked:
   **the ad-blocking switch does not exist and cannot be a simple toggle today.**
   uBlock Origin ships via `policies.json` (always on, enabled in private
   windows, AMO update path); policies are read at startup, so there is no live
   pref to bind a `moz-toggle` to. Needs, in order: (a) a Designer + CEO decision
   on whether ad-blocking should even be user-toggleable (it is a core
   privacy promise — turning it off weakens the product's pitch); (b) if yes, a
   runtime mechanism to enable/disable the uBlock add-on (via `AddonManager`
   on an `aki.adblock.enabled` pref, not by editing the frozen policy); (c) a new
   string for the row label + helper (strings-rc1 §2 wording referenced by the
   spec — confirm it exists or add it). Also note "the Aki pane" is not a real
   pane: Aki rows live in the **Appearance** pane, so "open on the Aki rows"
   means either defaulting Settings to Appearance (changes first impression for
   everyone — a Designer call) or moving the AI + start-page groups to the top of
   Appearance. Files: `src/zen/settings/panes/appearance.inc.xhtml`, a new pref
   + wiring, `locales/en-US/.../zen-settings.ftl`, and the uBlock enable/disable
   bridge. Do not start until (a) is decided.

2. **First-run focus — DECIDED, no work (UX-pass §4).** Manager ruling
   (2026-12-28): **leave the URL bar focused after first run, as Firefox does.**
   "Land on the Quiet page" already holds (the new tab is the Aki start page).
   The spec's "focus the in-page search field" is **not** being built: it needs
   chrome→content focus plumbing (`ZenWelcome.finish()` is chrome; the Quiet
   `#q` field is content), and a plain `autofocus` on `#q` would fire on every
   new tab and fight the address-bar focus. Recorded so it is not reopened.

3. **Restore placeholders → sidebar thread, after a build (UX-pass §1).** The
   perceived-speed placeholder rows (restoring tabs as 32 px quiet rows at
   `--aki-surface`/opacity .6, swapping to real rows with a 140 ms opacity fade;
   reduced motion swaps instantly) are pure CSS in principle — they can ride
   Gecko's `[pending]` tab attribute. But `src/aki/sidebar/aki-sidebar.css`
   **already** styles `[pending]` as part of the Sleep Saver resting design
   (shared with `[aki-resting]`, 360 ms, icon/label dim), so a row-level opacity
   placeholder would double-dim the icon and must be reconciled with that shipped
   treatment. **Owner: the sidebar thread**, after a build shows the actual
   startup-restore sequence (do `[pending]` tabs appear as the spec assumes, and
   does the resting rule conflict on screen?). Not a blind Dev 1 overlay. Also
   per the spec: measure first-paint on real hardware before/after; do not claim
   a start-up time until measured.

4. **Error-page stylesheet (UX-pass §10 follow-up).** The audit
   (`docs/upgrade/review/error-page-audit.md`) confirmed Aki ships Gecko's stock
   error pages — no Aki colours. Follow-up (Low, not urgent): a small in-content
   stylesheet mapping the error-page surfaces/accent to `--aki-*` tokens (dawn
   accent on the primary button, Aki surface on the card), light + dark,
   reduced-motion-safe, for `about:neterror`, `about:certerror`,
   `about:blocked`. These are in-content documents, reached only via a privileged
   in-content sheet (an `aboutNetError.css` patch or a registered
   userContent-style override) — new code, a build to verify, **no new strings**
   (pure re-colour; the error copy is Gecko's existing localized text).

5. **Auto-update Phase 2 prerequisites — blocked on signing + a host.** Phase 1
   shipped (dev1/updates-p01, merged to the RC): notify-only — a daily
   host-pinned check against the GitHub releases list, a quiet badge, a Settings
   row, and a Download link to the release page. **No auto-download or
   auto-install, by design.** Phase 2 (actually delivering an update in-app)
   cannot start until these land, none of which Dev 1 can do:
   - **Code signing.** Desktop: the Windows installer + the updating binary must
     be signed (SignPath application + a second approver — the repo has one
     committer; see §4). Unsigned auto-update is a malware vector and Windows/
     SmartScreen will fight it. Android: the release keystore must be a stable
     GitHub secret (§4) or APKs cannot update in place.
   - **A real update host.** The auto-update URL is the dead
     `updates.akibrowser.invalid` on purpose (CLAUDE.md rule 4). Phase 2 needs a
     real update server (MAR files + an update XML/AUS endpoint for Gecko's
     updater, or a custom apply path) before that URL changes. Until then
     notify-only is the ceiling and is the correct, honest behaviour.
   - Only once both exist does Phase 2 design make sense (download the signed
     MAR, verify the signature, stage, apply on restart — all Gecko-updater
     territory, build-gated). Do not scaffold Phase 2 before signing + host.
