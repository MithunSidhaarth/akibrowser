# RC1 notes vs the claims ledger, and the pre-release body (DRAFT, not published)

Checked (read-only, from Dev 1's clone): `origin/dev2/tara-rc1` (`f229831`) `README.md`, `.github/workflows/release.yml` (the release notes heredoc), and `Cargo.toml` (version 0.1.0, MIT). Ledger: `tara-site-claims-ledger.md` and `tara-claims-reaudit-2.md` (named `tara-claims-ledger` in the request). Nothing here has been run on a release exe. Not pushed; this is for Dev 2 and the Manager to apply.

## Good news
- `release.yml` now exists, closing the workflow gap in my runbook: it triggers on `v*` tags, runs a **source-grep guard** against networking crates and socket APIs (support for "no networking code"), builds the installer, writes `SHA256SUMS.txt`, **verifies** it and rejects unexpected files, and creates a **pre-release** (`--prerelease`). It does not sign.
- The README already admits: unsigned and SmartScreen; Alt + Space is taken while Tara runs; main screen only; wallpaper read at start-up.

## Claims that need a fix (README unless noted)
| # | Text now | Problem | Fix |
|---|---|---|---|
| 1 | "*Every app, always on display.*" (tagline) | "every" and "always" unverified | "*Your apps, right on your desktop.*" |
| 2 | "built and tested on Windows 11; Windows 10 is intended but not verified" (README, release notes) | "tested" is stronger than the evidence (dev PC runs; QA pass not done). Windows 10 mention is honest but adds a claim | "Developed and run on Windows 11. Not yet widely tested. Windows 10 hasn't been tested." |
| 3 | "one small native program" | "small" unmeasured | "a native program" |
| 4 | "no network access" | Runtime proof is idle-debug only | "no networking code" (static, plus the CI guard). Add "no network calls" only after the used and blocked run |
| 5 | "nothing runs while Tara is hidden" | Absolute; the hotkey listener and two timers exist (the timers rest when Tara isn't in front, per the Reviewer) | "Its animation timers rest when Tara isn't the front window." |
| 6 | "Finds every app the Start menu knows about" | Overclaim; Indic names, Store apps and 150% DPI untested | "Finds the apps in your Start menu" |
| 7 | "Only the apps you use: Tara reads how often you've opened each app (from Windows' own records, plus launches from Tara)" | **Privacy-relevant and not in the ledger or privacy text.** It reads Windows' launch counts. Needs to be disclosed, with what is read, and what is saved (`config.json` stores counts) | Add to the Privacy section: "Tara reads how often you've opened each app, from Windows' own records on your PC, and keeps the counts in its settings file. Nothing leaves your PC." [CONFIRM the source in `windows.rs`; HOLD "nothing leaves" until the runtime test] |
| 8 | "use the Wallpaper background for zero idle work" | Unmeasured | "...the fewest animations" or drop |
| 9 | "A few hundred apps take a few MB" | A number with no measurement on record | Drop, or measure and cite |
| 10 | "Look button (top right)" | The button is now "TARA" (Dev 1 `b6fc684`) | "TARA button" |
| 11 | "Alt + Space is the only hotkey" vs site/notes "By default, press Alt + Space" | "By default" implies a setting that doesn't exist | Say "press Alt + Space" and list "no hotkey setting yet" under Known limits |
| 12 | "Live desktop / Backgrounds / Favorites / Customize / Motion" | New claims, written not run | Keep, as written-in-code; do not put on the public site until built and run |
| 13 | release notes: "Downloads below are unsigned; Windows SmartScreen will warn" | Stated as certain; unrecorded | "may warn" ("probably") |
| 14 | release notes: "`TaraSetup.exe` per-user installer (no admin)" | Verified only with a stub exe | Keep, with [CONFIRM on the release exe] before the tag |
| 15 | "Drawn on the graphics card... Skia renderer (Direct3D)" | Code-read; fine | Keep |
| 16 | The README does not mention the licence choice | Option A or B open | After the CEO decides: the README-line.md in `installer/licence-A` or `-B` |

## Draft body for the pre-release (replaces the `notes.md` text in `release.yml`)
Plain words, no "free", no "safe". Items marked **[CONFIRM]** must be settled before the tag; delete the marks.

```
Tara 0.1.0: an early version for Windows

Tara puts your apps on your desktop, behind your windows. Press Alt + Space,
type a few letters, and press Enter to open one.

This is an early pre-release. It has not been widely tested.

What you should know
- Windows only. Developed and run on Windows 11. Windows 10 has not been tested.
- These files are not code-signed. Windows SmartScreen may warn you ("Windows
  protected your PC"). If you downloaded the file from this page and its
  SHA-256 matches SHA256SUMS.txt, choose "More info", then "Run anyway".
  If Smart App Control blocks it completely, please wait for a signed version.
- Tara has no networking code: no browser engine, no web results, no account.
- While Tara runs it uses Alt + Space, so that key opens Tara instead of the
  window menu. Quit Tara to get the window menu back.
- Tara reads your Start-menu list, your wallpaper (once, at start-up) and how
  often you open each app (from Windows' own records). It keeps its settings
  and those counts in %APPDATA%\Tara\config.json on your PC. [CONFIRM]
- Main screen only on a second monitor. Restart Tara after changing your wallpaper.

Files
- TaraSetup.exe: installs for your user only, no admin rights. [CONFIRM on the release exe]
- tara.exe: the program on its own.
- SHA256SUMS.txt: check your download against this. (These three are what release.yml uploads; there is no zip.)

Licence: Tara's own code is MIT. Built with Slint, used under the Slint
Royalty-free licence; the app credits Slint in its About screen.
Full licences: THIRD-PARTY-LICENSES.txt. [Option B, decided per the Manager's message 2026-12-31; confirm the About screen exists before tagging]
Source: https://github.com/MithunSidhaarth/tara
```
Not claimed: speed, memory, size, "safe", "free of charge", Windows 10 support, "no network calls", Indic support beyond one Kannada test.

## Before the tag (gates still open)
CEO's licence answer; the Reviewer's PASS on the exact commit; used and blocked network runs; Windows 11 QA pass; the About screen if option B; notices complete (Geist Mono, Outfit, font origins); `THIRD-PARTY-LICENSES.txt` reviewed; the CEO's "go". See `tara-release-checklist.md` and `tara-release-day-runbook.md` (which should now reference `release.yml` instead of a manual build).
