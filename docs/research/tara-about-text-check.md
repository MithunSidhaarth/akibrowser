# About text on `dev2/tara-rc2` @ 95b3b93: what the code proves (Designer's finding a, b, c)

Text under review (`ui/app.slint:1373`, built into the exe): "Tara runs entirely on your PC and has no networking code of its own. It reads how often you open each app from Windows' own usage records (UserAssist...) and from Tara's own launch counts in %APPDATA%\Tara\config.json — none of which leaves your PC. The only time Tara reaches out is when you press Enter on a search with no installed-app match: it hands that text to your browser, as the URL you typed or a DuckDuckGo search. Your browser does the networking, not Tara. When the Now playing widget is on, Tara reads the song title and artist ... kept in memory only, not saved or sent anywhere, and you can hide it. To draw, Tara also reads your installed-app list (from the Start menu) and your wallpaper (once, decoded ...); and when the System widget is on it reads your battery, your fixed drives (letters and volume labels) and their free and total space. All of this is kept in memory only, not saved or sent anywhere."

## What the code proves
- **No network code in Tara's own process:** no networking crate, feature or socket API (the release guard checks this; `Cargo.toml` has none). Provable.
- **The only thing passed outward is the typed text**, as one argument to a browser (`handoff.rs:212-234`) or `ShellExecuteW` for a URL (`windows.rs:263,281`). No config, counts, app names, media or drive data go into it. Provable.
- **Only `config.json` is written** (plus its `.tmp` and `.bad.json`), under `%APPDATA%\Tara` (`config.rs:148-204`); plus the HKCU Run value if Start with Windows is on. Provable.
- **Media title/artist, battery, drive letters/labels/space and the decoded wallpaper are never written** to disk: the only stored Now playing value is `np_hide_titles`; `sysinfo.rs` and `backdrop.rs` hold results in memory. Provable.
- **What `config.json` really holds** (`config.rs:40-130`): layout, icon style, motion, mode, **app names** you moved (`overrides`), hid (`hidden`) or starred (`favorites`), **per-app launch counts and the last-launch time** (`usage`), group names and order, widget list, `np_hide_titles`, the **countdown name and date and the clock name and offset you typed**, the `browser` path if one was chosen, and `startup`. All local.

## Verdicts
| # | Wording | True? | Severity | Must change before v0.1.0? |
|---|---|---|---|---|
| (a) | "runs entirely on your PC" next to the browser hand-off | True of Tara's own process; the hand-off then starts your browser, which is outside Tara, and the text says so two sentences later. As a stand-alone sentence it can be read as "nothing ever leaves". | **Low** | Optional. Designer's "stays on your PC, except the text you send to your browser" is more exact; bundle it if the string is edited anyway. |
| (b1) | "none of which leaves your PC" (the usage counts and config.json) | **True.** Nothing in the code sends them. | None | No |
| (b2) | "All of this is kept in memory only, not saved or sent anywhere" (follows media, **installed-app list**, wallpaper, battery/drives) | **False for the installed-app list as written:** the list itself is rebuilt on each start and not saved, but `config.json` **does** save the **names of apps you moved, hid or starred, and each app's launch count and last-launch time**. True for media title/artist, wallpaper pixels, battery and drives. Last-launch time is not disclosed anywhere. | **Medium** | **Yes, recommended**: it is the product's own privacy statement and is contradicted by its first sentence (config.json holds counts). One About string; needs a rebuild and a re-check of the About text on screen. |
| (c) | "free and total space" | Accurate in meaning, but the code reads the space **available to the user** (`GetDiskFreeSpaceExW`, `free_avail`), which can be less than the drive's free space (quotas). "available" is the exact word. | **Low** | No; do it with (b2). I changed my own texts to "available space". |

## Suggested replacement for the last sentences of the About privacy text (for Dev 2; wording only)
"... and when the System widget is on it reads your battery, your fixed drives (letters and volume labels) and their available and total space. The song, battery, drive and wallpaper details are kept in memory only, not saved or sent anywhere. Tara's list of your apps is read when it starts; what Tara saves is in config.json: your counts and last-opened times, and the groups, hidden apps and favourites you set."
Add the same "last-opened times" to the README Privacy bullet ("per-app launch counts") if it is kept.

## Also
- README's per-item bullets do not make the "All of this" claim, so only the About text needs (b2). README:103 uses "free and total space" (Low, same fix).
- A text-only change still needs a rebuild: the release text points to the release's own `SHA256SUMS.txt`, so none of my docs change; the label check (`tara-label-check-rc2.md`) must be re-run on the new exe.
