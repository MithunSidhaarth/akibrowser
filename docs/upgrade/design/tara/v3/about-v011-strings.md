# About screen v0.1.1: exact strings for Dev 2

Later version (v0.1.1), not in RC3. Proposal only; nothing here is built. The Researcher checked the claims against the v0.1.0 source; re-check on the exe that ships (docs/research/tara-about-text-check.md). Mock: `settings-about-v011.html`.

Rules: plain words; no paths, registry names or "UserAssist"; "available", not "free"; no "never", "always", "anywhere".

## Header
- Title: `About Tara`
- Version line: `Version 0.1.0 · early version for Windows` (the version comes from the build)
- Lead: `Your apps, right on your desktop. What Tara reads stays on your PC, except the text you send to your browser.`
- Slint badge: keep its own artwork and text. Add no text under it.

## What Tara reads (title), one line each
1. `Your apps, from the Start menu.`
2. `Your wallpaper, once, when Tara starts, to draw the frosted look.`
3. `How often you open each app, from Windows' own records and Tara's own counts.`
4. `With Now playing on: the song and artist your media apps report to Windows. Hide titles hides them on screen. Tara still reads them.`
5. `With System on: your battery, your drives (letters and names), and their available and total space.`

## What Tara saves (title)
1. `A settings file: your layout and look choices, your counts and last-opened times, your groups, hidden apps and favourites, and what you type into widgets, such as a countdown's name and date.`
2. `A start-up entry for your account, if you turn on Start with Windows (in Tara, or when you install).`
3. `Song, battery, drive and wallpaper details stay in memory. They are not saved or sent.`

## When Tara reaches out (title), one paragraph
`Tara has no networking code. If you press Enter on text that is not an app, Tara hands it to your browser, as a web address or a DuckDuckGo search. Your browser does the networking, not Tara.`

## Licences (title), three lines
1. `Tara is released under the MIT licence.`
2. `Built with Slint, used under its royalty-free desktop licence.`
3. `Fonts: Geist, Geist Mono and Bricolage Grotesque, under the SIL Open Font Licence 1.1.`

## Button
`Done` (inside the card, bottom right; Esc also closes)

## Removed from RC3 text, on purpose
`UserAssist`, `HKEY_CURRENT_USER`, `%APPDATA%\Tara\config.json`, "built in Rust with Slint" (the badge credits Slint), "none of which leaves your PC", "decoded", "URL", "no installed-app match", "free and total".

## Claims: checked by the Researcher against v0.1.0 source (ce391b48); not a run of the exe
- "Tara has no networking code": holds (release.yml:40-53 fails the build on network crates and socket types).
- "Hide titles hides them on screen. Tara still reads them.": holds; that is the whole effect (media.rs still reads and holds the title in memory; only the np_hide_titles flag is saved).
- Start-up entry: changed to "if you turn on Start with Windows (in Tara, or when you install)", because the installer task writes the same entry and the in-app toggle can show Off while it exists.
- "Song, battery, drive and wallpaper details stay in memory. They are not saved or sent.": holds.
- Settings-file line now includes layout and look choices (config.json also holds icon style, motion and When Tara opens).
Source: docs/research/tara-about-v011-claims-check.md on research/tara-release.

## Layout and scroll hint
- Card 400 wide, max height 80% of the window, body scrolls inside (focusable, arrow keys).
- Done is inside the card, height 40, accent rim, focused by default.
- Scroll hint: a 32 px fade (transparent to the card colour, baked gradient, no blend) over the bottom of the body, hidden when scrolled to the end. Scrollbar track visible: 8 px wide, light-blue thumb.
- In Slint: a Rectangle with a LinearGradient over the bottom of the body, opacity bound to "not at end", `pointer-events` off (`TouchArea` absent). Opacity only; no blur.
