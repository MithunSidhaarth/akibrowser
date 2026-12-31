# Proofread: public drafts vs ledger evidence (2026-12-31)

**Fix status (updated):** APPLIED by me: #6, #7 (copy deck), #9, #10, #11, #13 (kept as [HOLD]), #14 (kept), #15, #16 in the README skeleton and release notes. **OPEN, owner Designer:** #1, #2, #3, #4, #5 (the live site, `tara/v4/index.html`); #14's site line ("eight widgets"). **OPEN, owner Dev 1:** #14 (how many widgets run in the app).

Checked: `tara-readme-skeleton.md`, `tara-release-notes-0.1.md`, `tara-site-copy.md` (the copy deck), and the current site text. A claim is OK if it has code-read or static evidence in the ledger; fixes below are for lines without it.

## Needs a fix
| # | Where | Line | Problem | Fix |
|---|---|---|---|---|
| 1 | Site (index.html) | "Finds every app", "Tara keeps every app on your desktop" | Indic names, Store/UWP apps, 150% DPI untested; the Kannada test used a Notepad shortcut | "the apps in your Start menu" |
| 2 | Site | "These are running: press, drag, scrub." | Reads as the real app; these are page demos | "These are page demos: press, drag, scrub." |
| 3 | Site | Loader and footer "Every app. Always on display." | Same "every app" gap; not in the copy deck | Use the hero line |
| 4 | Site | "with sun, moon, stars and drifting clouds" | Sky details unverified against `sky.rs` | [CONFIRM] against the code, or "a sky that changes with your clock" |
| 5 | Site | "at start-up" twice in one sentence | Wording only | Remove one |
| 6 | Copy deck line 23 | Alt B: "Tara puts every app back where you left the wallpaper" | "every app" | Only if the claim is narrowed like #1 |
| 7 | Copy deck line 24 | Alt C "Every app, always on display" | It is the loader's tagline; "always" overstates (apps sit under windows) | Prefer the hero pair |
| 8 | Copy deck line 16 | "One program, no browser engine" | OK (no webview crate); keep | none |
| 9 | Release notes | "Tara has no networking code. When you type a web address, your browser does the connecting." | The second sentence needs the hand-off to exist; it is not built at `2857b5c` | Drop it until the hand-off ships, or [HOLD] |
| 10 | Release notes, README | "Windows only" | OK; do not add "Windows 11" until tested | none |
| 11 | README skeleton | Install: no mention of the installer | Dev 2 verified a per-user, no-admin installer on a stub exe | Add: "The installer is per-user and needs no admin; start-with-Windows is off by default" [CONFIRM on the release exe] |
| 12 | README skeleton | "Alt + Space normally opens the window menu; Tara takes it over" | Behaviour not run | Keep [CONFIRM] |
| 13 | README skeleton | Credits: "Rust crates and Skia: see the notices file" | The 17 crates with no licence text were filled in by Dev 2 (unreviewed) | Keep [HOLD] until reviewed |
| 14 | README + notes | Widgets | Correctly [HOLD]; the site says "eight widgets across two layouts" | The site line needs the same [HOLD] until Dev 1 says how many run in the app |
| 15 | README | Privacy: "Matching, Sky and widgets run on your PC" | Widgets include csage and screen-time, unbuilt | Say "matching and Sky run on your PC"; add widgets after the code read |
| 16 | Release notes | "Kannada" / Indic | Kannada passed once at 100% DPI | If mentioned: "Kannada names rendered correctly in one test; other Indian scripts not yet tested" |
| 17 | Site | "Windows SmartScreen will probably warn" | Unverified but hedged | Keep "probably" |

## Fine as written (evidence in the ledger)
"No web results"; "Matching runs on your PC"; "Tara has no networking code"; "drawn from your clock, not your city's real sunrise"; "a native program, written in Rust"; "The wallpaper is read once, at start-up"; "No download yet"; "Windows only"; sample-data and illustration captions; the Microsoft trademark line; no speed, memory or size figures anywhere.

## Banned words
Searched all three drafts for: seamless, powerful, blazing, lightning, effortless, intuitive, smart, AI-powered, instant, safe, secure, private, fast, tiny, lightweight, offline, free: none found in the README skeleton or release notes. "tiny blurred copy" appears (a description of the glass, not a performance claim; fine). The word "small" appears only in the copy deck as a design direction.
