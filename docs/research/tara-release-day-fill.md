# v0.1.0 release day: single-pass fill of the notes (DRAFT, dry text)

File to fill: `tara-release-notes-ready.md` (copy to `release-notes.md`). It now has **one placeholder, `{DATE}`**, and no hex. Tag is `v0.1.0`.

## Placeholder list
| Placeholder / value | Where | Fill with | Source |
|---|---|---|---|
| `{DATE}` | line 5, "This is an early pre-release ({DATE})." | the release day, written plainly, e.g. "31 December 2026" (use the real day) | the day the tag is pushed |
| Hashes | none (text points to the release's `SHA256SUMS.txt`) | nothing | n/a |
| File sizes "(10.2 MB)", "(24.2 MB)" (CI-built values: 10,703,520 B and 25,410,560 B) | Files list | the real sizes from the tag build, or delete the two size parentheses | command below |
| Tag | not in the text; only in the `gh` command | `v0.1.0` | decided by the Manager |

## One pass (PowerShell; nothing here has been run)
```
# 1. After CI's release job has finished and the release exists:
gh release view v0.1.0 --repo MithunSidhaarth/tara --json isPrerelease,assets --jq '.isPrerelease, (.assets[]|[.name,.size]|@tsv)'
#    expect: True, then tara.exe, TaraSetup.exe, SHA256SUMS.txt. Sizes in MB = bytes / 1048576.

# 2. Fill the date (edit the line by hand, or):
(Get-Content release-notes.md -Raw) -replace '\{DATE\}','31 December 2026' | Set-Content release-notes.md -NoNewline -Encoding utf8
#    use the real date. Then confirm nothing is left:
Select-String -Path release-notes.md -Pattern '\{[A-Z0-9_]+\}'      # must print nothing

# 3. Check the one link and the repo files resolve:
curl.exe -s -o NUL -w "%{http_code}`n" https://github.com/MithunSidhaarth/tara
curl.exe -s -o NUL -w "%{http_code}`n" https://github.com/MithunSidhaarth/tara/blob/main/THIRD-PARTY-LICENSES.txt
#    both 200.

# 4. Apply:
gh release edit v0.1.0 --repo MithunSidhaarth/tara --notes-file release-notes.md --prerelease
```
Then step 0 of `tara-post-release-steps.md` (download the setup, compare its SHA-256 with the line in the published `SHA256SUMS.txt`).

## Links in the ready file, re-verified now (read-only, 2026-12-31)
- `https://github.com/MithunSidhaarth/tara` -> 200.
- `https://github.com/MithunSidhaarth/tara/blob/main/THIRD-PARTY-LICENSES.txt` -> 200 (I changed the bare file name to this link, because the file is not a release asset; the release page would otherwise name a file the reader cannot click).
- `SHA256SUMS.txt` is a release asset (created by CI), so it resolves only after the tag build: not checkable before.
- The text has no other links. "Open an issue" has no URL; the issues page `https://github.com/MithunSidhaarth/tara/issues` -> 200 and Issues are on. Optional: add that URL to the last line.
- Not checkable now: the licence file on `main` is the one in PR #3's tag commit; after PR #3 merges it may change, so re-run step 3.
