# Tara: release checklist (what must PASS before any public release, in order)

Written for: the Manager and the CEO. Date: 2026-12-31. Branch `research/tara-release`. Builds on `tara-release-plan.md`, `tara-licence-decision.md`, `tara-network-audit.md`.
**Status as of 2026-12-31 (research branch `139461a`; owners may have newer facts).** Tags: **DONE** (evidence named), **PARTIAL**, **OPEN (owner)**, **NOT STARTED**. Tick a box only when the evidence exists.
Rule: a gate passes only with the named evidence, recorded in the repo or the release notes. "Written" is not "passed". Nothing public without the CEO (team brief).

## Gate 0: decisions (CEO), blocks everything below
- [ ] Licence: B (MIT + Slint Royalty-free) or A (GPL-3.0-only). Evidence: decision recorded; `LICENSE` and `Cargo.toml` match. **OPEN (CEO).** One-pager: `tara-licence-ceo-onepager.md`. SignPath's terms make B probably block free signing (`tara-licence-decision.md`, SignPath note).
- [ ] Release is a **pre-release**, unsigned for 0.1 unless SignPath approves. Evidence: written yes/no. **OPEN (CEO).**
- [ ] Domain/DNS for the site known (who controls it). **OPEN (CEO).**

## Gate 1: legal and notices
- [ ] About screen with `AboutSlint` (option B) or GPL notice (option A). Evidence: screenshot of the About screen reached from the TARA menu. **OPEN (Dev 1); blocked on the A/B decision.**
- [ ] `THIRD-PARTY-NOTICES` complete: 17 crates with missing licence files filled, Outfit decision, Geist-trim origin recorded, OFL texts shipped. Evidence: file in the installer and zip. **PARTIAL.** Draft `tara-notices/THIRD-PARTY-NOTICES-draft.txt` covers Slint, Skia, Geist, Bricolage. Dev 2 reports the 17 crates filled in (`feat/tara-installer-spike` `f9690a8`, not reviewed by me). Still open: Geist Mono TTF, Outfit decision, origin of the trimmed Geist and Bricolage files (Dev 1, Dev 2).
- [ ] `cargo deny check licenses bans advisories` clean (ban list includes networking crates). Evidence: CI log. **NOT STARTED (Dev 2).** Licences were checked by hand (330 Windows-target crates, no copyleft except Slint's own triple).
- [ ] Site footer licence lines match the decision (and the Slint badge if option B). Evidence: page text. **PARTIAL.** Footer reads "Licence: to be announced before release" (honest placeholder). Open (Designer): final line after the CEO decides.

## Gate 2: code quality (Dev 1, Reviewer 1)
- [ ] `cargo test --release` green; no warnings that hide bugs. Evidence: CI run URL. **OPEN (Dev 1).** I have not seen a CI run.
- [ ] Reviewer 1 PASS against `tara-acceptance.md` and `tara-bugs.md` (no open blocker). Evidence: PASS note. **PARTIAL (Reviewer 1).** Mock drops passed; the app has no open blocker in the static read; the GUI is NEEDS-BUILD. Open: P-1 (the csage names toggle, a CEO decision) and the csage build conditions.
- [ ] Security bar from the team brief: http/https allowlist, URL passed as data (no shell string), browser exe verified absolute path re-checked each launch, bookmark URLs validated on add and open, nothing typed logged. Evidence: reviewer's checklist plus tests for injection inputs. **OPEN (Dev 1).** The URL/bookmark hand-off is not built at `2857b5c`; the test cases are ready (`tara-aki-handoff-tests.md`, 22 cases). `-search` exists in Aki's source.
- [ ] Panic hook writes the local log (release profile is `panic = "abort"`). Evidence: forced-panic test shows a log line. **OPEN (Dev 1).**

## Gate 3: runtime proof on a real Windows machine (none of this is done yet)
- [ ] No network: `tara-network-test.ps1` PASS, plus the same run with `-Block` and Tara fully working. Evidence: output, TCPView screenshot, Windows build. **PARTIAL.** Idle 5-minute debug run PASS (`tara-network-test-result-1.md`, weak). Used run and `-Block` run: protocol ready (`tara-network-used-run.md`), **OPEN (Reviewer or CEO, 15 min).**
- [ ] Indic fallback: 5-shortcut test at 100% and 150% DPI, all 4 layouts, search typing. Evidence: screenshots **PARTIAL.** Kannada PASS at 100% DPI (Dev 3, build `af9a8fc`). Open (Reviewer or CEO): Devanagari, Tamil, Telugu, live search box, 150% DPI, large sizes (`tara-indic-checklist.md`).
- [ ] Windows 11 test pass; Windows 10 pass only if Windows 10 will be claimed (it is **not** claimed). Evidence: matrix from `tara-release-plan.md` §6 filled in. **NOT STARTED.** Script ready (`tara-win11-qa-script.md`).
- [ ] Alt+Space and the user-changeable hotkey, including clash with another app. Evidence: manual run notes. **NOT STARTED.** The user-changeable hotkey may not be built.
- [ ] Measured numbers: exe size, install size; idle CPU/RAM only if published, with method (otherwise publish none). Evidence: measurement log. **NOT STARTED.** The only figure on record is the debug exe (56.8 MB), which is not a release number.
- [ ] Crash/exit leaves desktop sane (the desktop-layer window does not stick or hide icons). Evidence: kill-process test notes. **NOT STARTED** (in the QA script, section 9).
- [ ] Smart App Control / SmartScreen behaviour recorded for the real exe. Evidence: screenshots; wording on the download page matches. **NOT STARTED.** Needs a real signed or unsigned release exe.

## Gate 4: packaging (Dev 2)
- [ ] Inno installer: per-user, no admin; autostart unchecked by default; clean uninstall (exe, shortcut, Run entry; asks before deleting `%APPDATA%\Tara`). Evidence: clean-VM install/upgrade/uninstall log. **PARTIAL (Dev 2).** Spike on `feat/tara-installer-spike`; I have not reviewed it or seen a VM log.
- [ ] Portable zip contents: exe, LICENSE, notices, OFL texts. **PARTIAL (Dev 2).**
- [ ] Tag-triggered release workflow builds zip + installer + `SHA256SUMS` and creates a **pre-release**, never on every push. Evidence: a dry-run release on a private/test tag. **OPEN (Dev 2).**
- [ ] Defender/false-positive submission done for the release hash. **NOT STARTED** (needs the release exe).

## Gate 5: site (Designer, Dev 3, Reviewer 1)
- [ ] Copy matches `tara-site-copy.md` claims ledger: every ledger row is built and verified, else the line is removed. Evidence: ledger ticked. **PARTIAL.** `tara-site-claims-ledger.md` and `tara-claims-reaudit-2.md`; the Reviewer cross-checked four items. Still open on the site: "Finds every app", "These are running", the loader tagline, the Sky details. Every claim is still written-not-run except those with a code read.
- [ ] **DONE for now** (no Download button; "no download yet"). Later: No Download button until the release exists; then version, size, SHA-256 baked at build time; SmartScreen note; requirements; known limits.
- [ ] Performance and accessibility: JS under the 400 KB gzip cap on shipped files (measured: three hero bundle 121,837 B gzip, anime 7,118 B gzip), reduced-motion and no-WebGL fallbacks work, keyboard operable, contrast ratios computed, 0 third-party requests. Evidence: Lighthouse/axe output and a network panel capture. **PARTIAL.** Reviewer: axe contrast 0 violations; 0 third-party requests; open S-1 (heading order), S-2 (unused three/anime scripts; fix approved), S-3 (no-JS loader).
- [ ] Vendored library versions recorded (see correction in `tara-site-libs-licences.md`: shipped copies are three r170 and anime.js v3.2.2). **DONE** (documented).
- [ ] Widgets labelled "Sample data". **DONE** on the site (Reviewer-checked).

## Gate 6: final PASS and release
- [ ] Reviewer 1 end-to-end PASS on the exact commit and artifacts (hashes recorded).
- [ ] Release notes: what works, what is untested (Windows 10, multi-monitor, 150% DPI if unchecked), privacy statement matching the network wording ("no networking code" until the runtime test passes, then "no network calls").
- [ ] CEO says go. Evidence: explicit message.
- [ ] Publish as a GitHub **pre-release**; then the site download section; then winget/Scoop manifest (later).

## After release
- [ ] Watch issues for 7 days; a hotfix path exists (tag, rebuild, new SHA).
- [ ] If SignPath is approved later: publish the Code signing policy page, then sign the next release.
