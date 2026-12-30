# Tara: release checklist (what must PASS before any public release, in order)

Written for: the Manager and the CEO. Date: 2026-12-31. Branch `research/tara-release`. Builds on `tara-release-plan.md`, `tara-licence-decision.md`, `tara-network-audit.md`.
Rule: a gate passes only with the named evidence, recorded in the repo or the release notes. "Written" is not "passed". Nothing public without the CEO (team brief).

## Gate 0: decisions (CEO), blocks everything below
- [ ] Licence: B (MIT + Slint Royalty-free) or A (GPL-3.0-only). Evidence: decision recorded; `LICENSE` and `Cargo.toml` match.
- [ ] Release is a **pre-release**, unsigned for 0.1 unless SignPath approves. Evidence: written yes/no.
- [ ] Domain/DNS for the site known (who controls it).

## Gate 1: legal and notices
- [ ] About screen with `AboutSlint` (option B) or GPL notice (option A). Evidence: screenshot of the About screen reached from the TARA menu.
- [ ] `THIRD-PARTY-NOTICES` complete: 17 crates with missing licence files filled, Outfit decision, Geist-trim origin recorded, OFL texts shipped. Evidence: file in the installer and zip.
- [ ] `cargo deny check licenses bans advisories` clean (ban list includes networking crates). Evidence: CI log.
- [ ] Site footer licence lines match the decision (and the Slint badge if option B). Evidence: page text.

## Gate 2: code quality (Dev 1, Reviewer 1)
- [ ] `cargo test --release` green; no warnings that hide bugs. Evidence: CI run URL.
- [ ] Reviewer 1 PASS against `tara-acceptance.md` and `tara-bugs.md` (no open blocker). Evidence: PASS note.
- [ ] Security bar from the team brief: http/https allowlist, URL passed as data (no shell string), browser exe verified absolute path re-checked each launch, bookmark URLs validated on add and open, nothing typed logged. Evidence: reviewer's checklist plus tests for injection inputs.
- [ ] Panic hook writes the local log (release profile is `panic = "abort"`). Evidence: forced-panic test shows a log line.

## Gate 3: runtime proof on a real Windows machine (none of this is done yet)
- [ ] No network: `tara-network-test.ps1` PASS, plus the same run with `-Block` and Tara fully working. Evidence: output, TCPView screenshot, Windows build.
- [ ] Indic fallback: 5-shortcut test at 100% and 150% DPI, all 4 layouts, search typing. Evidence: screenshots (Dev 3 is running it; 150% and typing need a manual pass).
- [ ] Windows 11 test pass; Windows 10 pass only if Windows 10 will be claimed (it is **not** claimed). Evidence: matrix from `tara-release-plan.md` §6 filled in.
- [ ] Alt+Space and the user-changeable hotkey, including clash with another app. Evidence: manual run notes.
- [ ] Measured numbers: exe size, install size; idle CPU/RAM only if published, with method (otherwise publish none). Evidence: measurement log.
- [ ] Crash/exit leaves desktop sane (the desktop-layer window does not stick or hide icons). Evidence: kill-process test notes.
- [ ] Smart App Control / SmartScreen behaviour recorded for the real exe. Evidence: screenshots; wording on the download page matches.

## Gate 4: packaging (Dev 2)
- [ ] Inno installer: per-user, no admin; autostart unchecked by default; clean uninstall (exe, shortcut, Run entry; asks before deleting `%APPDATA%\Tara`). Evidence: clean-VM install/upgrade/uninstall log.
- [ ] Portable zip contents: exe, LICENSE, notices, OFL texts.
- [ ] Tag-triggered release workflow builds zip + installer + `SHA256SUMS` and creates a **pre-release**, never on every push. Evidence: a dry-run release on a private/test tag.
- [ ] Defender/false-positive submission done for the release hash.

## Gate 5: site (Designer, Dev 3, Reviewer 1)
- [ ] Copy matches `tara-site-copy.md` claims ledger: every ledger row is built and verified, else the line is removed. Evidence: ledger ticked.
- [ ] No Download button until the release exists; then version, size, SHA-256 baked at build time; SmartScreen note; requirements; known limits.
- [ ] Performance and accessibility: JS under the 400 KB gzip cap on shipped files (measured: three hero bundle 121,837 B gzip, anime 7,118 B gzip), reduced-motion and no-WebGL fallbacks work, keyboard operable, contrast ratios computed, 0 third-party requests. Evidence: Lighthouse/axe output and a network panel capture.
- [ ] Vendored library versions recorded (see correction in `tara-site-libs-licences.md`: shipped copies are three r170 and anime.js v3.2.2).
- [ ] Widgets labelled "Sample data".

## Gate 6: final PASS and release
- [ ] Reviewer 1 end-to-end PASS on the exact commit and artifacts (hashes recorded).
- [ ] Release notes: what works, what is untested (Windows 10, multi-monitor, 150% DPI if unchecked), privacy statement matching the network wording ("no networking code" until the runtime test passes, then "no network calls").
- [ ] CEO says go. Evidence: explicit message.
- [ ] Publish as a GitHub **pre-release**; then the site download section; then winget/Scoop manifest (later).

## After release
- [ ] Watch issues for 7 days; a hotfix path exists (tag, rebuild, new SHA).
- [ ] If SignPath is approved later: publish the Code signing policy page, then sign the next release.
