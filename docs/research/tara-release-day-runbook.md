# Tara 0.1.0: release-day runbook (DRAFT, DO NOT RUN)

**Every step below is "CEO says go first".** Nothing here has been run. Nothing is public until the CEO says go in a message. Owners run their own steps; this is a script for them, not an instruction to anyone today.
**Update 2 (licence B decided, per the Manager 2026-12-31):** Tara stays MIT with Slint under its Royalty-free licence. So: (a) apply `installer/licence-B/APPLY.md` before the tag (installer licence page, Slint terms in `{app}\licenses`, README block, `THIRD-PARTY-LICENSES.txt` line); (b) Dev 1 must have the **About screen with `AboutSlint`** in the build; (c) the site badge flips on (section 7 step 3) at release; (d) **free code signing is probably not available** under B (SignPath wants OSI licences for all components; see `tara-licence-decision.md`), so 0.1.0 ships **unsigned** and the SmartScreen wording in section 9 applies. The release assets from `release.yml` are **`TaraSetup.exe`, `tara.exe`, `SHA256SUMS.txt`** (no zip), so ignore the zip and the renamed-installer wording below.
**Update:** Dev 2 has added `.github/workflows/release.yml` (branch `dev2/tara-rc1`): a `v*` tag builds, guards (no networking crates), writes and verifies `SHA256SUMS.txt`, and creates a pre-release automatically. Sections 2, 4 and 6 below can then be done by the workflow; do the manual steps only as a fallback. Its release notes need the fixes in `tara-rc1-claims-check.md`. The workflow does not sign.
Updated 2026-12-31 after the proofread: the release notes file still holds [HOLD] and [CONFIRM] items and must be clean before step 6.
Facts used: `Cargo.toml` version `0.1.0`; repo `MithunSidhaarth/tara`; `.github/workflows/build.yml` builds on every push; `installer/tara.iss` is on Dev 2's `feat/tara-installer-spike` (read 2026-12-31; Inno Setup 6.3+, per-user, no admin, startup shortcut off by default, `LicenseFile=..\LICENSE`). **No tag-triggered release workflow exists:** the spike branch's `build.yml` runs on `push` and `workflow_dispatch`, runs `cargo test --release` and `cargo build --release`, and uploads `tara.exe` as an artifact only. Nothing builds the zip, the installer or `SHA256SUMS`, or creates a release. Dev 2 must add that, or the steps below are done by hand. The site's `data-slint-badge="off"` switch is in `work/tara-site/site/index.html` (3 places).

## 0. Gates (all must be ticked in `tara-release-checklist.md`)
- [ ] CEO's licence answer recorded; `LICENSE`, `Cargo.toml` and README match.
- [ ] Reviewer's end-to-end PASS on the **exact commit**; used and blocked network runs PASS; Windows 11 QA pass done.
- [ ] CEO's signing decision recorded (unsigned pre-release, or signed).
- [ ] CEO message: **"go"**. Without it, stop here.

## 1. Freeze and tag (Dev 1, Manager)
CEO says go first.
1. Confirm the tip: `git fetch origin && git log -1 origin/main` (or the agreed release branch). Record the SHA. It must equal the Reviewer's PASS SHA.
2. Check `Cargo.toml` `version = "0.1.0"` and that `Cargo.lock` is committed.
3. Create the tag on that SHA: `git tag -a v0.1.0 <SHA> -m "Tara 0.1.0 (pre-release)"`.
4. **Ask the CEO before** `git push origin v0.1.0` (a tag push triggers the release workflow and is public). Never push `main` directly; never force-push.

Why: the tag is what the CI keys on. A wrong SHA means shipping an untested build.

## 2. Build (Dev 2, CI or a clean machine)
CEO says go first.
- There is no release workflow yet (see above). Preferred: Dev 2 adds one triggered by `v*` tags on `windows-latest` that runs the commands below and creates the release as a **pre-release** itself. Until then, build by hand.
- Manual fallback on a clean machine (Rust stable, MSVC build tools):
  ```powershell
  git clone https://github.com/MithunSidhaarth/tara.git; cd tara
  git checkout v0.1.0
  cargo build --release --locked
  ```
  Output: `target\release\tara.exe`.
- Build the zip: `tara.exe`, `LICENSE`, `THIRD-PARTY-NOTICES.txt`, the OFL texts, a short README. Name: `Tara-0.1.0-win-x64.zip`.
- Build the installer with Inno Setup 6.3 or newer (`winget install JRSoftware.InnoSetup` if missing), after the release exe exists: `iscc /DAppVersion=0.1.0 installer\tara.iss`. It writes `target\installer\TaraSetup.exe`. **Rename it to `Tara-0.1.0-Setup.exe`** after hashing is planned, or keep `TaraSetup.exe` and keep the name consistent everywhere (site, notes, `SHA256SUMS`). The installer also needs `THIRD-PARTY-LICENSES.txt` at the repo root and `ui\fonts\OFL-*.txt`, or `iscc` fails. It installs per-user, with no admin, and the startup shortcut is off by default.
- Licence page: the script hard-codes the MIT `LICENSE` page. If the CEO picks option A, apply `installer/licence-A/APPLY.md` first (Dev 2 wrote A and B variants). If B, apply `installer/licence-B/APPLY.md`.
- Dev 2 verified compile, silent per-user install and uninstall with a stub exe on Inno 6.7.3, not with the real release exe. Repeat on the real one (Reviewer, §5).
- Record `tara.exe` size and the installer size. Publish only measured numbers.

## 3. Sign (only if the CEO decided to sign)
CEO says go first. **Default for 0.1.0: unsigned.** Skip this section if unsigned.
- SignPath (free) needs an OSI licence for all components and a "Code signing policy" page: see `tara-licence-decision.md`. Do not start unless SignPath has accepted the project.
- Sign `tara.exe` first, rebuild the installer around the signed exe, then sign the installer. Hash **after** signing.

## 4. Hash (Dev 2)
CEO says go first.
```powershell
cd <folder with the release files>
Get-FileHash .\Tara-0.1.0-win-x64.zip, .\Tara-0.1.0-Setup.exe -Algorithm SHA256 | ForEach-Object { "$($_.Hash.ToLower())  $(Split-Path $_.Path -Leaf)" } | Set-Content SHA256SUMS -Encoding ascii
```
Check the file: one line per artifact, lowercase hex, two spaces, file name.
Re-download the artifacts from CI after uploading and hash again. They must match.

## 5. Final checks before publishing (Reviewer)
CEO says go first.
- [ ] On a clean Windows 11 machine, install the actual `Setup.exe` from the **uploaded** artifact; run the QA script sections 1, 2 and 10 (install, hotkey, uninstall).
- [ ] The installer's version, licence page and the notices match the decision.
- [ ] The SHA-256 of every artifact matches `SHA256SUMS`.
- [ ] Run a malware check on the hashes (VirusTotal or Windows Defender) and note any detections. Submit false positives to Microsoft (see §9).

## 6. Create the GitHub pre-release (Manager or Dev 2, **with the CEO's go**)
CEO says go first. **Ask the CEO once more right before this step: it is public.**
```powershell
gh release create v0.1.0 --repo MithunSidhaarth/tara --prerelease --title "Tara 0.1.0 (pre-release)" --notes-file docs/research/tara-release-notes-0.1.md `
  .\Tara-0.1.0-win-x64.zip .\Tara-0.1.0-Setup.exe .\SHA256SUMS
```
- The release notes file needs its [HOLD] items resolved and removed before this. Do not publish a note that still contains [HOLD] or [CONFIRM].
- Keep **Set as a pre-release** on. Do not mark it "latest".
- Open the release page logged out. Check: the assets download, the SHA matches, the notes read right.

## 7. Flip the site (Designer or Dev 3, **after** step 6 is verified)
CEO says go first. One commit, on a review branch first.
1. **Download section:** replace "There is no download yet" with the version, file names, sizes (measured), the link to the release page (not a direct artifact link, so SmartScreen guidance sits next to it), and the **SHA-256** from `SHA256SUMS`, baked in at build time (not typed by hand).
2. **Nav and marker:** "Pre-release · no download yet" becomes "Pre-release · v0.1.0 · Windows". Keep the word "pre-release".
3. **`data-slint-badge`:** if licence option B, set `data-slint-badge="on"` (the three places in `index.html`) and add the Slint badge image and the credit line near the download link. If option A, leave it off and use the GPL-3.0 line.
4. **Footer licence line:** replace "to be announced before release" with the final line (MIT + Slint Royalty-free, or GPL-3.0).
5. **SmartScreen note:** keep "Windows SmartScreen will probably warn about an unsigned app" if unsigned; remove "unsigned" wording only if signed.
6. Remove the "build it yourself" fallback only if the CEO wants; it is harmless to keep.
7. Check: the claims ledger is re-run on the new page; 0 third-party requests; the link and SHA match the release; Reviewer PASS.
8. Publish the site only on the CEO's go (the deploy step is outside this repo's notes; the owner is [CONFIRM: who deploys the site and where]).

## 8. Rollback
CEO says go first for each action; they are all reversible except a download that someone already made.
- **Bad artifact or wrong SHA:** edit the release to a draft (`gh release edit v0.1.0 --draft`) or delete the bad asset (`gh release delete-asset v0.1.0 <name>`); fix the site back to the "no download yet" text (revert the site commit); post a one-line note.
- **Security or privacy problem:** take the release down first (draft), then the site, then investigate. Tell the CEO immediately.
- **Fix needed:** do not move the tag. Fix, build `v0.1.1`, re-run sections 1 to 7 as a new pre-release. If the old tag is wrong, delete the release and tag only with the CEO's OK: `gh release delete v0.1.0 --cleanup-tag`.
- **Site wrong, release fine:** revert the site commit only.
- Keep the last good site commit's SHA noted before step 7.

## 9. What to say if SmartScreen warns
SmartScreen "Windows protected your PC" is expected for an unsigned, little-known exe. Say it plainly and do not tell people to turn off Windows protections.
- Suggested text (release page and site): "Tara 0.1.0 is not code-signed yet, so Windows SmartScreen will probably show a warning. Check the SHA-256 on this page against your download. If it matches, choose More info, then Run anyway. If you'd rather not, build from source: `cargo run --release`. The source is on GitHub."
- **Smart App Control** (some Windows 11 PCs) may **block** an unsigned exe outright, with no "Run anyway". Say so: "If Smart App Control is on, Windows may block Tara until signing is in place. Build from source, or wait for a signed release." Do not tell anyone to turn Smart App Control off (it can't be turned back on without a reset).
- Don't claim "safe", "verified" or "virus-free". Say what is true: the source is public, the hash is published, and there is no networking code.
- To help reputation: submit the release hash to Microsoft's false-positive form (https://www.microsoft.com/en-us/wdsi/filesubmission) if Defender flags it. Reputation grows with downloads; it is not instant.
- Open [CONFIRM]: real SmartScreen and Smart App Control behaviour for the actual exe is **unrecorded** until the Reviewer or CEO runs it (checklist Gate 3).

## 10. After publishing (7 days)
Watch issues; a fix path is a new tag. If signing arrives later: publish the Code signing policy page, then sign the next release.

## Appendix: RC1 pre-release steps with `release.yml` (licence B)
Same rule: **every step "CEO says go first". Nothing here has been run.** Assets: `TaraSetup.exe`, `tara.exe`, `SHA256SUMS.txt`. Workflow: `.github/workflows/release.yml` (on `main` after tara PR #2; RC1 changes on `dev2/tara-rc1`).

1. **Gates ticked** in `tara-release-checklist.md`: Reviewer PASS on the exact commit; used and blocked-network runs PASS; Windows 11 QA pass; About screen with `AboutSlint` built (kit B); `THIRD-PARTY-LICENSES.txt` has the Slint line; README and release notes fixed per `tara-rc1-claims-check.md` (#7 disclosure first). The CEO says "go".
2. **Merge RC1 to `main`** by pull request (owner merges). Merge `main` into the branch first (multiple merge bases). Confirm `main` builds green on CI.
3. **Edit the release notes** in the workflow's `notes.md` heredoc to the draft body in `tara-rc1-claims-check.md` (unsigned, early version, Windows only, "no networking code", no "free"). The heredoc is part of the tag's commit, so fix it before tagging.
4. **Tag** the merge commit: `git tag -a v0.1.0 <SHA> -m "Tara 0.1.0 (pre-release)"`, then `git push origin v0.1.0` (the CEO says go on the push itself; never `main`, never force). The tag starts the workflow.
5. **Watch the workflow:** the security guard passes (no networking crates or socket APIs); the build and installer succeed; the `SHA256SUMS.txt` check passes and no unexpected file is in `out/`; the release is created as a **pre-release**.
6. **Verify the release page, logged out:** three assets only; "Pre-release" badge; notes read right; the Latest badge not on it.
7. **Verify the artifacts:** download all three; `Get-FileHash` each and compare with `SHA256SUMS.txt`; on a clean Windows 11 PC run `TaraSetup.exe` (SmartScreen behaviour recorded with a screenshot), run QA §1, §2, §10; check the About screen shows the Slint credit.
8. **Flip the site** (Designer and Dev 3, section 7 above): link to the release page, bake the SHA-256 values, turn `data-slint-badge` on, set the licence line (MIT + Slint Royalty-free), keep the SmartScreen wording. The CEO says go before it is deployed.
9. **Portfolio and studio sites:** add the release link (not before); the portfolio image is still waiting on Dev 3's fixed capture.
10. **Rollback:** `gh release edit v0.1.0 --draft` (or delete the release), revert the site commit, tell the CEO; a fix is a new tag `v0.1.1`.
