# Tara README skeleton (public), DRAFT

Only ledger-approved claims. [CONFIRM] = needs a decision or a check. [HOLD] = do not publish yet. Nothing here has been run on a build.

---

# Tara

**An app drawer that lives under your windows.** Press **Alt + Space**, type a few letters, press Enter.

> Pre-release. First version, Windows only. There is no download yet. [HOLD: change when a release exists]

## What it is
Tara shows the apps from your Start menu on your desktop, underneath whatever you have open. [CONFIRM: the README text of each feature against a run build]

- **Search** by name, by initials, by letters in order, or by what you want to do. Apps you use often rank higher. Matching is local rules, not AI.
- **Four layouts:** Library, Shelves, Monolith, Ribbon.
- **Three icon styles:** glossy plates, clear glass, plain white symbols.
- **Looks:** Dawn, Ember, Terminal. [CONFIRM: all three built; the picker is in the TARA menu]
- **Sky:** the wallpaper follows your clock through dawn, day, sunset and night. It uses your clock, not your city's sunrise.
- **Widgets:** [HOLD: list only the widgets that run in the app; mark sample data]

## Install
- [HOLD: there is no installer or download yet.]
- The installer is per-user and needs no admin; "start with Windows" is off by default. [CONFIRM on the release exe: Dev 2 tested it with a stub exe only]
- Build it yourself (needs Rust, Windows): `cargo run --release` [CONFIRM: steps and toolchain on a clean machine; see Dev 1's README]
- Windows SmartScreen will probably warn about an unsigned app. [CONFIRM: signing status]
- Checksum: [HOLD: SHA-256 shown here when the first build is published]

## Hotkey
- Default: **Alt + Space**. [CONFIRM: changeable in settings? only say so if built]
- Alt + Space normally opens the window menu; Tara takes it over while it runs. [CONFIRM on a run build]

## Looks
Dawn (frosted, default), Ember (matte black, one red accent), Terminal (mono, green on black). Same layout and data in each; only the colours and type change. Scanlines in Terminal are static, and a toggle removes them. [CONFIRM: built]

## Privacy
- Tara has no browser engine, no web results and no account.
- Tara has no networking code. [HOLD: add "When you type a web address, your browser does the connecting" only after the browser hand-off is built and has passed `tara-aki-handoff-tests.md`.]
- Matching and the Sky run on your PC. [HOLD: add widgets after the csage and screen-time code is read.] The wallpaper is read once, at start-up, and a tiny blurred copy is kept for the glass.
- Settings live in `%APPDATA%\Tara\config.json`.
- [HOLD until the runtime network test passes: "Tara makes no network calls."]
- [CONFIRM: "Tara does not log what you type."]
- Usage widgets (Claude usage, screen time): [HOLD: say only what the code does. The csage widget is to read csage's local cache only, never credentials, and never show account names by default. Screen time is described as "existing OS data only; nothing recorded by Tara": unverified.]

## Licence
- Tara's own code is MIT. See `LICENSE`.
- [CONFIRM: CEO's A/B choice] Option B: Tara uses the Slint toolkit under the Slint Royalty-free licence; the About screen shows the Slint credit. Option A: "Tara is licensed under GPL-3.0."
- Third-party libraries and fonts: `THIRD-PARTY-NOTICES.txt`. [HOLD: until the font set and Outfit are final]

## Credits
- UI built with Slint. [CONFIRM: wording and badge per the licence choice]
- App fonts: Geist, Bricolage Grotesque Condensed, Geist Mono (SIL OFL). [CONFIRM: final set; Outfit pending]
- Website fonts: Bricolage Grotesque, Instrument Serif, Geist Mono (SIL OFL).
- Rust crates and Skia: see the notices file.
- Windows is a trademark of Microsoft. Tara is an independent project and is not affiliated with Microsoft.

## Not claimed
No speed, CPU, memory or size figures. No "AI". No Windows 10 support. No guarantee for every app.
