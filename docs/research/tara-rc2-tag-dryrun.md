# RC2 tag: dry-run commands and pre-tag checklist (TEXT ONLY, nothing executed)

Based on `release.yml` on `dev2/tara-features` (RC2 = RC1 + startup option + Gecko-aware hand-off + privacy text + About/Licences). Tag name below is a placeholder: **v0.1.0** (decided: v0.1.0; matches Cargo.toml and tara.iss).

## What release.yml already does (so you don't do it by hand)
Pushing a `v*` tag runs: security guard (no networking crates/features/sockets) -> `cargo build --release` -> Inno installer (if `installer/tara.iss` exists) -> stages `dist/` and writes `SHA256SUMS.txt` -> uploads artifact -> **release job** verifies sums, rejects unlisted files, runs `gh release create "$TAG" out/* --prerelease --title "Tara <ver>" --notes-file notes.md`. So the tag push **is** the publish. Nothing else needs running.

## 1. SHA256SUMS.txt: the generation step (already in the workflow, PowerShell, on the runner)
```
cd dist
Get-ChildItem -File -Exclude SHA256SUMS.txt | ForEach-Object {
  "$((Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower())  $($_.Name)" }
  # joined with LF, written ASCII, no trailing newline -> SHA256SUMS.txt
```
Format is `<lowercase hash>␣␣<name>`, which `sha256sum -c` reads. Files: `tara.exe`, `TaraSetup.exe`.

To reproduce by hand after download (Windows): `Get-FileHash .\TaraSetup.exe -Algorithm SHA256` and compare to the line.
On Linux/Git Bash: `sha256sum -c SHA256SUMS.txt` in the download folder.

## 2. The tag and the release (what you would run; do NOT run until the checklist is ticked)
```
git fetch origin
git switch main            # or the exact commit the Reviewer passed
git pull --ff-only
git tag -a v0.1.0 -m "Tara 0.1.0 RC2 (pre-release)" <PASSED_SHA>
git push origin v0.1.0        # plain push of one tag; never --force, never --tags
```
CI then creates the pre-release. Its auto-notes are shorter than ours and say "Windows 10 is intended but not verified", so replace them with the reviewed text (section 2 of `tara-rc2-public-text.md`, with the confirmed marks removed):
```
gh release edit v0.1.0 --repo MithunSidhaarth/tara --notes-file release-notes.md --prerelease
```
If you must create it yourself instead of CI (only if the workflow's publish job is disabled):
```
gh release create v0.1.0 dist/TaraSetup.exe dist/tara.exe dist/SHA256SUMS.txt `
  --repo MithunSidhaarth/tara --prerelease --title "Tara 0.1.0 (early pre-release)" --notes-file release-notes.md
```
After: `gh release view v0.1.0 --repo MithunSidhaarth/tara --json isPrerelease,assets` must show `isPrerelease: true`, three assets. If wrong, `gh release delete v0.1.0 --yes` and `git push origin :refs/tags/v0.1.0` need the CEO's yes first (public).

## 3. Pre-tag checklist (tick in order)
- [ ] CEO says "go" for this exact commit (SHA written here: ________).
- [ ] Reviewer PASS on that SHA; `main`/branch CI green.
- [ ] `release.yml` and `installer/tara.iss` are on that commit; version in `Cargo.toml`, `tara.iss` and the tag all agree.
- [ ] Licence option B in the repo: `LICENSE` (MIT), `THIRD-PARTY-LICENSES.txt` reviewed, the **About screen with AboutSlint** present in this build.
- [ ] README on that commit: the three Medium fixes from `tara-claims-reaudit-4.md` done (absolute "sends nothing" wording, "few MB" figure, licence section).
- [ ] RC2 scope: tag commit is `dev2/tara-features` at or after `8d16117`; no hotkey setting, looks picker or deferred widgets in the build or text.
- [ ] Hand-off checked on the release exe: in RC2 it always uses the OS default browser (URL or DuckDuckGo search URL; no UI sets a browser, so the Firefox-family `-new-tab`/`-search` branch runs only if `browser` is hand-edited into config.json); non-http(s) and paths are refused; DuckDuckGo fallback matches the README.
- [ ] Start with Windows: off by default; on writes the HKCU Run entry, off removes it.
- [ ] Network runs: used run (10 min) and blocked run (5 min) PASS by the CEO/Reviewer on the **release exe**; until then wording stays "no networking code".
- [ ] Windows 11 QA pass on the installer from the dry-run CI artifact (install, Alt+Space, uninstall leaves no stray files); SmartScreen text seen once.
- [ ] Release notes: `release-notes.md` = reviewed text; no "free", "safe", "never", "no network calls", Windows 10 support, speed/memory figures; `[CONFIRM]` marks all gone.
- [ ] Release hash noted from a dry-run (`workflow_dispatch`) build matches what the tag build will produce only as a sanity check; the **published** `SHA256SUMS.txt` is the source of truth.
- [ ] Repo flags: release will show as **Pre-release**, not Latest; the repo's visibility/branch protections are as the CEO wants.
- [ ] Dev 2's `release.yml` publish gate: only runs on tags (confirmed in the file).
- [ ] Tell the CEO before the tag push (public action). Then, after: run `gh release view` check, download the installer from the public page, verify the SHA-256, update the portfolio page ("no download yet" -> link) only with the CEO's approval.
