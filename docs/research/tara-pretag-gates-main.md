# Pre-tag gates checked against `main` of tara (2332c2e, read via gh api) and release.yml

The RC2 sha has not landed, so {TAG}/{DATE}/{SHA256} in `tara-release-body-final.md` are NOT filled (they come from the published `SHA256SUMS.txt` after CI runs; the hashes cannot exist earlier). When the tag build finishes: copy the file, substitute the four placeholders, save as `release-notes.md`.

## release.yml on main (same as the version I audited earlier; no diff)
OK: triggers on `v*` tags and manual dispatch; builds only if tag; security guard; installer built only if `installer/tara.iss` exists (it does on main); SHA256SUMS written and verified; prerelease flag; actions pinned.
Note: it publishes automatically on the tag push with CI's short notes, so the reviewed body must be applied after with `gh release edit` (step 1 of `tara-post-release-steps.md`).

## Gates: all unchecked unless marked
| Gate | State on main |
|---|---|
| RC2 code on the tagged commit (handoff, startup toggle, privacy, About) | **UNCHECKED: `main` has none of it.** No `src/handoff.rs`, no `startup.rs`, no About; those are on `dev2/tara-features`. Tagging main now would publish a build older than the text. Needs a PR `dev2/tara-features` -> `main` merged first. |
| Installer on the tagged commit | Present (`installer/tara.iss`, AppVersion 0.1.0). OK. |
| Start-with-Windows: one mechanism only | **UNCHECKED / conflict:** `tara.iss:61,66,81` still has the installer startup task plus the RC2 app setting. |
| Version agree: Cargo.toml 0.1.0, tara.iss 0.1.0, tag | Cargo and iss agree at 0.1.0; a tag `v0.1.0` would not match `0.1.0`: pick the tag and keep the version (CI uses the tag only for the title). Decide. |
| About screen with Slint credit | UNCHECKED (no About file on main; only `installer/licence-B/about-screen.txt` text). |
| README fixes (tagline, "no network access", few MB, privacy, licence) | UNCHECKED (main README still stale; see `tara-main-audit.md`). |
| THIRD-PARTY-LICENSES banner and fonts line | UNCHECKED (still "CEO DECISION", "Geist, Outfit"). |
| `release.yml` notes text | Stale ("Windows 10 is intended"), fixed by the post-release `gh release edit`. |
| CONTRIBUTING.md, CHANGELOG.md | Not in repo (drafts in `tara-repo-files/`). Optional for the tag. |
| Licence option B: LICENSE MIT, Slint text shipped | LICENSE MIT present; Slint texts present in THIRD-PARTY; About credit unchecked. |
| Reviewer PASS on the exact commit | UNCHECKED. |
| Network runs (used + blocked) on the RC2 exe | UNCHECKED (sheet ready: `CEO-hand-run-sheet-rc2.html`). |
| Hand-off + startup toggle confirmed on the exe | UNCHECKED (Reviewer). |
| Windows 11 QA pass on the installer, uninstall, SmartScreen text | UNCHECKED. |
| CEO "go" for the exact SHA | UNCHECKED. |
| No-browser DuckDuckGo case on a clean Windows | UNCHECKED (Reviewer). |

## Manager decisions (2026-12-31)
- Tag name: **v0.1.0** (pre-release via the `--prerelease` flag). Cargo.toml and tara.iss already say 0.1.0.
- RC2 reaches `main` by a PR from `dev2/tara-rc2` after the Reviewer's RC2 verdict (the Manager opens and merges it). Gate 1 stays unchecked until then.

## Staged RC2 build (INTERNAL, not for public text): `tara-artifacts/fc225cf`
- TaraSetup.exe sha256 `261dfb12e0ff61011099d2943f1b6e7f1e3809b5141ec01e9e5afee4013ad78f`, 10,740,841 B
- tara.exe sha256 `6ac08bdbfbbeadb8cf93c3e14c2c3df12ad0f441466b307a2cdd580e595f2413`, 25,547,264 B
CI rebuilds on the tag, so the published `SHA256SUMS.txt` will differ. If you want identical bytes, upload the staged files instead of rebuilding; otherwise compare nothing against these except as a sanity check.

## Staged RC3 build (INTERNAL, not for public text): `tara-artifacts/ce391b48` (source ce391b48, CEO ship build)
- TaraSetup.exe sha256 `fdf05743afa7e789aab8ebda1239990f2501ad9642c3926e73c3c08661ef897f`, 10,763,782 B (10.3 MB)
- tara.exe sha256 `50a2b95ccdf297e289dfc8422a7321ea4b1dfba1a4526405bb2ddb28ecb926e3`, 25,661,952 B (24.5 MB)
RC3 replaces RC2 as the ship build (CEO, 2026-12-31). Public text still carries no hex; CI rebuilds on the tag, so re-check sizes and compare against the published SHA256SUMS.txt.
Release text must say plainly (done in the notes and announce): installer not tested on a clean Windows 11 machine; the network claim is "no networking code", not a tested run.

CI-built v0.1.0 files (Manager, 2026-12-31/2027-01-01): TaraSetup.exe 10,703,520 B (10.2 MB), tara.exe 25,410,560 B (24.2 MB). CI's SHA256SUMS.txt came out empty (workflow bug), so the Manager publishes manually with --notes-file. Published SHA256SUMS.txt must be: lowercase hash, two spaces, file name, LF, ASCII, one line per file.
