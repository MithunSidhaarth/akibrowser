# Tara post-release steps (DRAFT, dry text only: nothing here has been run)

Written for: the Manager and CEO, in order. Tag shown as `v0.1.0-rc2` (placeholder; use the real tag). **Stop rule: if any check fails, stop and tell the CEO; do not fix forward on `main`.**

| # | Step | Who | Exact action |
|---|---|---|---|
| 0 | Confirm the release is right | Manager (CEO sees it) | `gh release view v0.1.0-rc2 --repo MithunSidhaarth/tara --json isPrerelease,assets,url` -> `isPrerelease: true`, assets = `TaraSetup.exe`, `tara.exe`, `SHA256SUMS.txt`. Download `TaraSetup.exe` + `SHA256SUMS.txt` to an empty folder; `Get-FileHash .\TaraSetup.exe -Algorithm SHA256` must match the line. |
| 1 | Replace CI notes with the reviewed text | Manager | `gh release edit v0.1.0-rc2 --repo MithunSidhaarth/tara --notes-file release-notes.md --prerelease` (text = `tara-rc2-public-text.md` section 2, [CONFIRM] marks gone). |
| 2 | Repo "About" | CEO in the GitHub UI (or Manager with `gh`) | Gear next to About: set Description, Website, Topics from `tara-repo-about-and-pinned.md` section 1. CLI alternative: `gh repo edit MithunSidhaarth/tara --description "<text>" --homepage "https://mithunsidhaarth.in/projects/tara/" --add-topic rust --add-topic slint --add-topic windows --add-topic app-launcher --add-topic desktop --add-topic launcher --add-topic app-drawer --add-topic pre-release` |
| 3 | Pinned issue | Manager opens, CEO approves text | `gh issue create --repo MithunSidhaarth/tara --title "Tara 0.1.0 pre-release: read this first" --body-file pinned.md` then pin in the UI (Pin issue; `gh` has `gh issue pin <n>`). Optional: `gh issue lock <n>`. |
| 4 | Portfolio page: "no download yet" -> release link | Researcher prepares; Manager pushes a branch and opens the PR; CEO merges | In a fresh clone of `mithunsidhaarth.github.io`, branch `tara-release-link`: in `v2/index.html` change the Tara entry `demo:"#"` to `demo:"https://github.com/MithunSidhaarth/tara/releases/tag/v0.1.0-rc2"` and replace the "no download yet" sentence with "An early pre-release is on GitHub (unsigned; check the SHA-256 on the release page)." Run `node scripts/generate-routes.js`. **Then** `git checkout -- sitemap.xml` and hand-check `git diff --stat` shows only `v2/index.html`, `projects/tara/index.html` and the nav lines (the generator rewrites every sitemap `lastmod` and adds CRLF noise: keep that out). Plain push of the branch; never `main`. |
| 5 | Check portfolio live | Researcher | After the Pages deploy: `curl -s https://mithunsidhaarth.in/projects/tara/` shows the link, 200; the link opens the release; only the site's existing contact email appears. |
| 6 | tara-site (the product site) | Designer edits; Manager pushes; Reviewer checks | Replace "coming soon"/no-download wording with a **"Download pre-release (unsigned)"** button to the release URL. Add the RC2-true hand-off and privacy sentences (from `tara-rc2-public-text.md` section 3, incl. DuckDuckGo) only if the Reviewer confirmed hand-off on the release exe. Remove "always on display" if still present. |
| 7 | Copium status line | Manager (copium-studio repo, `js/data.js`, entry P-06) | Branch from `main`; change the Tara status line to: `Tara: early pre-release on GitHub (Windows, unsigned).` Plain push of the branch, PR, CEO merges. |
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
Pre-release has a serious problem: `gh release edit v0.1.0-rc2 --repo MithunSidhaarth/tara --draft` (hides it, keeps the files). Delete only if told: `gh release delete v0.1.0-rc2 --yes` and `git push origin :refs/tags/v0.1.0-rc2`. Then revert the portfolio and copium wording by PR.
