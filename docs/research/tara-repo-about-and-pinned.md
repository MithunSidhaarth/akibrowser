# tara repo: "About" settings, pinned pre-release note, junior reading list (DRAFT for v0.1.0, LIVE release; NOT applied; the Manager holds it for the CEO)

State checked (read-only, 2027-01-01): repo About is empty (no description, website or topics); Issues ON, Discussions OFF, Wiki ON; CONTRIBUTING.md, CHANGELOG.md, LICENSE and THIRD-PARTY-LICENSES.txt are on `main`; the project page returns 200.

Written for: the CEO applying these in GitHub's UI; juniors for section 3.

## 1. About box (repo front page, gear icon next to "About")
- **Description** (under 350 chars, plain): `An app drawer for Windows. It sits on your desktop behind your windows; press Alt + Space, type, press Enter. Early pre-release, unsigned. Rust + Slint.`
- **Website:** `https://mithunsidhaarth.in/projects/tara/` (live, checked after the Pages deploy).
- **Topics** (lowercase, GitHub limit 20): `rust`, `slint`, `windows`, `app-launcher`, `desktop`, `launcher`, `app-drawer`, `pre-release`.
  Leave out `windows-11`/`windows-10` (not proven for 10) and `privacy`/`secure`/`fast`/`lightweight` (claims).
- **Include in the sidebar:** Releases ON, Packages OFF, Deployments OFF.
- **Wiki:** turn OFF (Settings, Features). It is on and empty; a public empty wiki is one more place to keep true and to watch.
- **Do not set** a social preview image until the CEO picks one; the portfolio hero (`tara.webp`, sample data) is a fine candidate.

Issues are already on. Add an issue template asking for Windows version and what you clicked (optional); leave Discussions off.

## 2. Pinned note
GitHub pins issues/discussions, not text, so use a **pinned issue** titled `Tara 0.1.0 pre-release: read this first` (opened by the owner, then Pin issue, then Lock conversation if the CEO wants no replies):
```
Tara 0.1.0 is an early pre-release for Windows.

- Windows only. Built and run on Windows 11; Windows 10 untested. The installer
  has not been tested on a clean Windows 11 machine yet.
- Not code-signed, so Windows may warn you. Download TaraSetup.exe and
  SHA256SUMS.txt from the Releases page and check the SHA-256 first.
- Tara has no networking code (from the source and a build check; we have not run
  it with the network blocked). If you press Enter on text that matches no app,
  it hands the text to your browser (a web address or a DuckDuckGo search).
- It reads your Start-menu list, your wallpaper (once) and how often you open
  apps (Windows' own records), and saves settings in %APPDATA%\Tara\config.json.
  Start with Windows is off until you turn it on.

Found a problem? Say your Windows version and what you clicked. Please don't
post passwords, emails or screenshots with personal data.
```
Same claim rules as the release notes: no "free", "safe", "never", figures, or Windows 10 support. Matches the live v0.1.0 release notes (checked 2027-01-01). Pin, then Lock only if the CEO wants no replies.

## 3. A junior reads these three files first
1. `README.md`: what Tara is, what it reads and what the browser hand-off does (the Privacy section).
2. `CONTRIBUTING.md`: how to build, test, open a PR; the rules (no force-push, no secrets, no networking). It is on `main` now.
3. `src/main.rs`, with `ui/app.slint` open beside it: start-up, data and callbacks on one side, the interface on the other. (After that: `src/handoff.rs` for the safe-input pattern, with its tests.)

Why: README for the "what", CONTRIBUTING for the "how", main.rs plus the .slint file for the "where things happen".
