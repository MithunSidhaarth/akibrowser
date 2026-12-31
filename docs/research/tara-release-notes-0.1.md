# Tara 0.1 (pre-release): public release notes, DRAFT

Uses only claims from `tara-site-claims-ledger.md` marked V or W. **[HOLD]** = do not publish until resolved. Nothing here is public until the CEO says so.

## Tara 0.1: first version (pre-release, Windows)

Tara is an app drawer that lives on your desktop, under your windows.
Press **Alt + Space**, type a few letters, press Enter.

### What it does
- Shows the apps from your Start menu on your desktop, under whatever you have open.
- Search by name, by initials, by letters in order, or by what you want to do. Apps you use often rank higher.
- Four layouts: Library, Shelves, Monolith, Ribbon.
- Three icon styles: glossy plates, clear glass, plain white symbols.
- A Sky background that follows your clock, from dawn to night. It uses your clock, not your city's real sunrise.
- Widgets: [HOLD: list only the widgets that are built and run in the app]. [HOLD: any demo/sample data labelled as such]

### What it leaves out
- No browser engine, no web results, no account.
- Tara has no networking code. [HOLD: add "When you type a web address, your browser does the connecting" only after the browser hand-off is built and tested.]
- [HOLD until the runtime network test passes: "Tara makes no network calls."]

### Known limits
- Windows only. [HOLD: say "Windows 11" only after it is tested; Windows 10 is not claimed.]
- First version: expect rough edges.
- The download is [HOLD: unsigned until signing is set up]. Windows SmartScreen will probably warn.
- Names in Indian scripts: Kannada names rendered correctly in one test (100% DPI). Hindi, Tamil and Telugu are not yet tested. [HOLD: say "supported" only after the Indic checklist passes for all four.]

### Download and check
- [HOLD: link to the release; there is no release yet.]
- SHA-256: [HOLD: fill in when the build is published.]
- Build it yourself: `cargo run --release`.

### Licence
- Tara's own code is MIT. See `LICENSE`.
- [CONFIRM: CEO choice of option B] Tara uses the Slint toolkit under the Slint Royalty-free licence, with the credit in the About screen. [HOLD: if option A, this becomes "Tara is licensed under GPL-3.0."]
- Third-party libraries and fonts: see `THIRD-PARTY-NOTICES.txt`. [HOLD: until the font set and the Outfit decision are final]

### Not claimed
No speed, CPU, memory or size figures. No "AI". No guarantee for every app.

Windows is a trademark of Microsoft. Tara is an independent project and is not affiliated with Microsoft.
