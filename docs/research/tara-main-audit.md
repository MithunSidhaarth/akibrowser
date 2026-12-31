# Audit of `MithunSidhaarth/tara` `main` on GitHub (read-only, via `gh api`)

Repo is **public**, MIT per GitHub, no description, no topics, **0 releases**. 11 branches are public (dev1/*, dev2/*, feat/*, screensaver, widgets-installer, windows-test). Files read: README.md, LICENSE, THIRD-PARTY-LICENSES.txt, release.yml, build.yml, installer/README.md, installer/tara.iss, docs/widget-host-plan.md, Cargo.toml, .gitignore.

## Secrets
None found (searched tokens, keys, passwords, private-key headers, emails, local paths). `GH_TOKEN: ${{ github.token }}` in release.yml is the normal ephemeral token. The only personal string is the owner's own chosen name in `LICENSE`, `Cargo.toml:5`, `installer/tara.iss:22`. No email. Fine.

## Stale or wrong claims (for Dev 2)
| # | File:line | Problem | Severity | Fix |
|---|---|---|---|---|
| 1 | README.md:3 | Tagline "Every app, always on display." Not true (it hides; "always on display" was dropped as a claim). | Medium | Use the RC2 tagline ("Your apps, right on your desktop."). |
| 2 | README.md:10-11 | "no network access, no web results" and "nothing runs while Tara is hidden". "no network access" is stronger than "no networking code" and false once the browser hand-off ships; "nothing runs" contradicts the clouds/clock note at :97. | High | "no networking code of its own"; drop "nothing runs". |
| 3 | README.md:10 | "one small native program": "small" is unmeasured. | Low | "one native program". |
| 4 | README.md:104 | "A few hundred apps take a few MB": unmeasured memory figure. | Medium | Delete. |
| 5 | README.md:100 | "zero idle" wording for Wallpaper background: unmeasured. | Medium | "Wallpaper does not animate." |
| 6 | README.md:17 | Group names "Study…" differ from the RC1/RC2 build. | Low | Match the build. |
| 7 | README.md (whole) | No Privacy section (UserAssist read, `config.json` counts, browser hand-off, DuckDuckGo) and no Licence section or Slint credit. | High | Take the RC2 README (`dev2/tara-features` @ 8d16117 has both) onto main. |
| 8 | README.md:66 | "Start with Windows: put a shortcut in `shell:startup`" is the old manual way; RC2 has a setting. | Low | Replace with RC2 text. |
| 9 | THIRD-PARTY-LICENSES.txt:15-27 | Banner "NON-PERMISSIVE / COPYLEFT — CEO DECISION BEFORE DISTRIBUTING", "[CONFIRM] ... pending" is stale: option B is decided. Public readers see an internal TODO. | High | Replace with "Slint used under the Slint Royalty-free 2.0 licence; MIT for Tara"; keep the licence texts. |
| 10 | THIRD-PARTY-LICENSES.txt:32-34 | "Currently embedded: Geist, Outfit" / "pending Dev 1's font swap" is stale vs the shipped fonts. | Medium | State the actual shipped fonts (Geist, Geist Mono, Bricolage Grotesque) once settled. |
| 11 | .github/workflows/release.yml:134-135 | Release notes still say "Windows 10 is intended but not verified" and "frosted-glass app drawer": acceptable, but shorter than the reviewed RC2 text and miss the hand-off disclosure. Also `--notes-file` text is auto-written, not the reviewed one. | Medium | Use `tara-rc2-public-text.md` section 2, or edit the release after CI. |
| 12 (**RESOLVED** by Dev 2's M-1: the installer task now writes the same HKCU Run value `Tara` as the app toggle, no Startup-folder shortcut, and uninstall deletes it; checked in `dev2/tara-rc2` tara.iss) | installer/tara.iss:61,66,81 vs the RC2 app setting | **Two start-up mechanisms.** The installer's optional task puts a `{userstartup}\Tara.lnk` shortcut; the RC2 app setting uses its own per-user entry. Turning both on can start Tara twice, and the uninstaller removes only the shortcut, not the app's entry. | High | Pick one (the app setting) and drop the installer task, or have the installer task call the same setting; tell me which so the FAQ is accurate. |
| 13 | installer/README.md:11 `tara.iss:11` | "no registry Run key" is true of the installer but not of RC2's app setting. | Low | Reword: "the installer writes no Run key". |
| 14 | installer/README.md | Says user config is left on uninstall: this answers the FAQ open item (uninstall leaves `%APPDATA%\Tara`). | Info | Keep; FAQ 4 already says so. |

## Not an issue / info
- `Cargo.lock` present: good for a binary. `.gitignore` present.
- `release.yml` pins actions by SHA, least-privilege permissions, source-grep guard: all good. It still runs only on `v*` tags for publishing.
- Public dev branches: harmless, but they carry the old README and "CEO DECISION" text; the CEO may want only `main` visible later. Not touched.
- GitHub repo page has no description or topics; suggest "An app drawer for Windows, built with Rust and Slint. Early pre-release." once the CEO approves anything public.
- Nothing was written to the repo; all reads via `gh api`.

> **Correction (2026-12-31):** the "Study" group-name finding in this file is WITHDRAWN. `Study` is a real category in `src/categorize.rs:22` of the build (Manager check). No README change needed for it.
