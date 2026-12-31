# Exact on-screen text for RC2 states (from `dev2/tara-rc2` source + Dev 3's shots in `shots/real-rc2/`)

**How read:** Dev 3's 4 shots (lib-dawn, lib-day, lib-clean, shelves) show the main screen only. **None shows the About screen, the Start with Windows toggle, or a hotkey-taken state.** Those texts below come from the source (`ui/app.slint`, `src/main.rs`, `src/platform/windows.rs`), so they are what the code draws, not something I saw rendered. Dev 3 or the Reviewer should capture them.

## Seen on screen (shots)
- Top-right button: **TARA** (not "Look"; the RC2 README calls it the Look button: README wording mismatch).
- Search placeholder: "Search apps, or what you want to do".
- Status, bottom-left, while loading: "Finding your apps…" (still shown in 3 of 4 shots with no apps loaded: lib-clean, lib-day, shelves; lib-dawn shows apps and no status).
- Widgets: Most used; Now playing (sample artwork, shows "00:38" style time); day arc with Dawn/Day/Golden hour/Dusk/Night times; Focus 25:00 "Ready" with Start / Reset; Countdown "Semester ends" with days/hours and an Edit button.

## From source, not seen
- **Start with Windows:** inside the TARA panel, a label "Start with Windows" with two buttons **Off** and **On**. If the registry write fails the toggle stays as it was (message only goes to a hidden console: nothing visible to the user).
- **About:** the TARA panel has a button "About & privacy". It opens "About Tara", "Version <x> · early version for Windows", "Your apps, right on your desktop. A frosted-glass app drawer for Windows, built in Rust with Slint.", the Slint badge, "Privacy", "Licences", and a "Done" button. Privacy text: no networking code of its own; reads UserAssist and Tara's own counts; the browser hand-off (URL or DuckDuckGo). Licences text: MIT; Slint "royalty-free desktop licence"; fonts under the SIL OFL 1.1.
- **Hotkey taken:** no on-screen message. The code writes "Tara: Alt+Space is taken by another app; hotkey disabled." to the console, which a normal user never sees. Tara still runs and can be clicked.

## Gaps found (for Dev 2)
1. **Now playing reads the Windows media session** (`Cargo.toml` Media_Control, `src/media.rs`, started when the Now playing widget is shown) and shows the title/artist; it is in memory only, with an option to hide titles. **Neither the About text nor the README Privacy section mentions this.** My release text and FAQ now do. High: the privacy text must say it, or the claim "what Tara reads" is incomplete.
2. README calls the top-right button "Look"; the shots show "TARA".
3. "Settings → Start with Windows" in the README (RC2) is not how the UI is laid out: it is in the TARA panel.
4. The About screen version string is `Version <x> · early version for Windows`: fine; it never says "pre-release" or "unsigned" (optional).
