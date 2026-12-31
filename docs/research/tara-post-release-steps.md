# Tara post-release steps (DRAFT, dry text only: nothing here has been run)

Written for: the Manager and CEO, in order. Tag shown as `v0.1.0` (decided by the Manager: v0.1.0). **Stop rule: if any check fails, stop and tell the CEO; do not fix forward on `main`.**

| # | Step | Who | Exact action |
|---|---|---|---|
| 0 | Confirm the release is right | Manager (CEO sees it) | `gh release view v0.1.0 --repo MithunSidhaarth/tara --json isPrerelease,assets,url` -> `isPrerelease: true`, assets = `TaraSetup.exe`, `tara.exe`, `SHA256SUMS.txt`. Download `TaraSetup.exe` + `SHA256SUMS.txt` to an empty folder; `Get-FileHash .\TaraSetup.exe -Algorithm SHA256` must match the line. |
| 1 | Replace CI notes with the reviewed text | Manager | `gh release edit v0.1.0 --repo MithunSidhaarth/tara --notes-file release-notes.md --prerelease` (text = `tara-rc2-public-text.md` section 2, [CONFIRM] marks gone). |
| 2 | Repo "About" | CEO in the GitHub UI (or Manager with `gh`) | Gear next to About: set Description, Website, Topics from `tara-repo-about-and-pinned.md` section 1. CLI alternative: `gh repo edit MithunSidhaarth/tara --description "<text>" --homepage "https://mithunsidhaarth.in/projects/tara/" --add-topic rust --add-topic slint --add-topic windows --add-topic app-launcher --add-topic desktop --add-topic launcher --add-topic app-drawer --add-topic pre-release` |
| 3 | Pinned issue | Manager opens, CEO approves text | `gh issue create --repo MithunSidhaarth/tara --title "Tara 0.1.0 pre-release: read this first" --body-file pinned.md` then pin in the UI (Pin issue; `gh` has `gh issue pin <n>`). Optional: `gh issue lock <n>`. |
| 4 | Portfolio page: "no download yet" -> release link | Researcher prepares; Manager pushes a branch and opens the PR; CEO merges | In a fresh clone of `mithunsidhaarth.github.io`, branch `tara-release-link`: in `v2/index.html` change the Tara entry `demo:"#"` to `demo:"https://github.com/MithunSidhaarth/tara/releases/tag/v0.1.0"` and replace the "no download yet" sentence with "An early pre-release is on GitHub (unsigned; check the SHA-256 on the release page)." Run `node scripts/generate-routes.js`. **Then** `git checkout -- sitemap.xml` and hand-check `git diff --stat`: expect about 28 files (`v2/index.html`, `projects/tara/index.html`, and the one array line the generator rewrites in each of the ~25 other generated pages, as in PR #31); anything else, or a sitemap `lastmod` change, is noise (the generator rewrites every sitemap `lastmod` and adds CRLF noise: keep that out). Plain push of the branch; never `main`. |
| 5 | Check portfolio live | Researcher | After the Pages deploy: `curl -s https://mithunsidhaarth.in/projects/tara/` shows the link, 200; the link opens the release; only the site's existing contact email appears. |
| 6 | tara-site (the product site) | Designer edits; Manager pushes; Reviewer checks | Replace "coming soon"/no-download wording with a **"Download pre-release (unsigned)"** button to the release URL. Add the RC2-true hand-off and privacy sentences (from `tara-rc2-public-text.md` section 3, incl. DuckDuckGo) only if the Reviewer confirmed hand-off on the release exe. Remove "always on display" if still present. |
| 7 | Copium status line | Manager (copium-studio repo, `js/data.js`, entry P-06) | Branch from `main`; in the P-06 entry change `status: 'Windows pre-release'` to `status: 'Early pre-release (Windows, unsigned)'` and add `release: 'https://github.com/MithunSidhaarth/tara/releases/tag/v0.1.0'` to `links`; change the fact `Summon: 'Alt + Space by default'` to `'Alt + Space'` (RC2 has no hotkey setting). Plain push of the branch, PR, CEO merges. |
| 8 | Announce to the college channels | **CEO sends** (public, in the CEO's name) | Text below. Attach nothing but the link. |
| 9 | Watch for the first reports | Researcher | `gh issue list --repo MithunSidhaarth/tara --state open`; triage anything about SmartScreen/Smart App Control or a failed hash first, and add it to the FAQ. |
| 10 | Close the checklist | Manager | Tick the post-release items in `tara-rc2-tag-dryrun.md`; note the release SHA and the date. |

## Announce text (3 lines, plain)
```
Tara is out as an early pre-release for Windows: an app drawer that sits on your desktop behind your windows (Alt + Space, type, Enter).
It is unsigned, so Windows may warn you; check the SHA-256 on the release page first. Windows 11 tested, Windows 10 not.
Get it and the source: https://github.com/MithunSidhaarth/tara/releases. Tell us what breaks: open an issue with your Windows version.
```
Not claimed: free, safe, fast, Windows 10, "no network calls". Faculty/club channels: send the same text; mention the BMSCE tech team only if the CEO wants it.

## Rollback (needs the CEO's yes; public action)
Pre-release has a serious problem: `gh release edit v0.1.0 --repo MithunSidhaarth/tara --draft` (hides it, keeps the files). Delete only if told: `gh release delete v0.1.0 --yes` and `git push origin :refs/tags/v0.1.0`. Then revert the portfolio and copium wording by PR.

## Dry-run findings (2026-12-31, read-only checks against the live repos)
OK: `gh` 2.101 has `issue pin`, `issue lock`, `release edit --notes-file --prerelease`, `repo edit --homepage --add-topic`; the token has `repo` and `workflow` scopes and admin on `tara`; Issues are on; no tags and no releases exist, so `v0.1.0` is free; no tag rules or branch protection to block a tag push; `dev2/tara-rc2` `release.yml` builds the installer with `/DAppVersion` from the tag and stages exactly `tara.exe`, `TaraSetup.exe`, `SHA256SUMS.txt` (matching every doc); the release job sets `contents: write` itself, so the repo's default "read" workflow permission does not block it; portfolio PR #31 and copium PR #1 are merged and `generate-routes.js` exists.

Would fail or surprise on release day:
1. **PR #3 (`dev2/tara-rc2` -> `main`) is still OPEN** with checks pending (mergeable UNKNOWN). Tagging before it merges ships the old `release.yml` and no RC2 code. Merge first, confirm green, then tag `main`.
2. **Do not tag from the `dev2/tara-rc2` branch**: tag the merge commit on `main` (the version tag must point at the commit the Reviewer passed).
3. The release job creates the release itself with short CI notes; step 1's `gh release edit` is required and must run **after** the CI job finishes (assets appear last). If you edit too early, `gh release edit` returns "release not found".
4. Default workflow permission is "read"; fine today, but if the workflow ever drops its explicit `permissions: contents: write`, publishing fails with 403.
5. Portfolio step 4: the page text is `no download yet.` (once in `v2/index.html`, three times across the generated page); the generator rewrites ~28 files, not 3. Expected, but an unexpectedly small or sitemap-touching diff means the sync went wrong.
6. Copium step 7: the entry's field is `status: 'Windows pre-release'` (not a free-text "status line"), and its fact "Alt + Space by default" implies a setting that RC2 lacks. Fixed in step 7 above.
7. `main` has no branch protection; the CONTRIBUTING rule "no force-push" is a habit, not enforced. CEO may want protection turned on after the release (not before: it could block the PR #3 merge path).
8. No issue template exists; the pinned issue asks for the Windows version in plain text only.
9. Not verified: the `tara-site` (product site) repo and deploy path for step 6; the on-screen look of the About/startup/hide-titles controls (see `tara-rc2-onscreen-text.md`); whether the Pages deploy for portfolio and copium run on merge (portfolio did on PR #31).
