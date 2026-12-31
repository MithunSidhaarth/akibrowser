# Review of the v0.1.1 About mock (`v3/settings-about-v011.html`) against `handoff.rs` and `config.rs` (rc2 @ 95b3b93)

## Key finding: my last "correction" was wrong for RC2, and is now reverted
In RC2 **nothing sets `config.browser`**: no chooser or Settings control writes it (grep of `src/` and `ui/` at 95b3b93: only a read at `main.rs:1372`). `handoff::perform` therefore always takes the `None` branch: `open_url_default` (ShellExecuteW "open") with the validated URL, or with the **DuckDuckGo search URL** (`handoff.rs:~226-236`, `search_url`). The Firefox-family `-new-tab` / `-search` branch (the browser's own engine) runs **only if someone hand-edits a Firefox-family `.exe` path into `config.json`**. So:
- **"as a web address or a DuckDuckGo search" is exactly true for RC2** (and for v0.1.1 until a browser chooser exists). The Designer's wording stands.
- The README (and my earlier "DuckDuckGo, or your browser's own search if it is Firefox-based") overstate: they describe the chooser path that is not in the build. I changed all my docs back to "a DuckDuckGo search". **Dev 2: the README's Privacy sentence "(DuckDuckGo by default; a Firefox-family browser runs it through its own search engine)" should read "a DuckDuckGo search" until the chooser ships. Low-Medium; it is the same kind of claim without a control as the earlier "browser you pick".**
- When the chooser ships, the About line must change to: "...a web address, or a search (DuckDuckGo, or your browser's own search if it is Firefox-based)".

## The mock's wording, line by line
| Mock text | Against code | Verdict / exact fix |
|---|---|---|
| "What Tara reads stays on your PC, except the text you send to your browser." | Provable: only the typed text is passed out (`handoff.rs`); nothing else is passed. | OK |
| READS: "Your apps from the Start menu, and your wallpaper once, to draw the frosted look." | Provable (`windows.rs:168`, `backdrop.rs:26`, once at start-up). | OK. Add "at start-up": "your wallpaper once, at start-up" |
| READS: "How often you open each app, from Windows' own records and Tara's own counts." | Provable. | OK |
| READS: "With the System widget on, your battery and drives, and their available and total space." | Provable (`sysinfo.rs`, `GetDiskFreeSpaceExW` available). It also reads **drive names (volume labels)**. | Fix: "your battery, your drives (letters and names), and their available and total space" |
| (missing from READS) Now playing | It reads the song and artist from Windows (`media.rs`). In the mock it is only in the "reaches out" row as "Now playing shows what your media apps report to Windows", which is a **read, not reaching out**. | **Fix: move it to READS:** "With the Now playing widget on, the song and artist your media apps report to Windows (you can hide them with Hide titles)." Delete it from the third row. |
| SAVES: "Only Tara's settings file: ..." | `config.json` is the file; but Tara also writes the **start-up entry** (HKCU Run value) if Start with Windows is on, and `config.json.tmp`/`.bad.json` temporaries. "Only" is false by one registry value. | Fix: "Tara's settings file, and, if you turn on Start with Windows, a start-up entry for your account." |
| SAVES: "your counts and last-opened times, and the groups, hidden apps and favourites you set." | True (`usage: (count, last-launch)`, `overrides`, `hidden`, `favorites`, `custom_groups`, `renames`, `group_order`). Incomplete: also the layout and look you choose, the widgets you add, and any countdown name/date or clock name/offset **you type**. | Add: "...and what you type into widgets, such as a countdown name and date." |
| SAVES: "Song, battery, drive and wallpaper details are kept in memory only, not saved or sent." | Provable (`media.rs`, `sysinfo.rs`, `backdrop.rs` never write; only `np_hide_titles` is stored). | OK |
| REACHES OUT: "Tara has no networking code." | Provable (release guard; no crate/feature/socket API). | OK |
| REACHES OUT: "...hands it to your browser, as a web address or a DuckDuckGo search." | **True for RC2/v0.1.1** (see key finding). It does hand a **web address only if it is http/https**; other text becomes a search; scheme-like text is refused (not opened). | OK. Optionally add "Only normal web addresses are opened." |
| REACHES OUT: "Your browser does the networking, not Tara." | True. | OK |
| Licences rows | MIT; Slint royalty-free desktop licence; Geist, Geist Mono, Bricolage Grotesque under OFL 1.1 (matches the shipped fonts). | OK |
| "No paths, registry names or UserAssist on screen." (spec) | Fine for the screen. The README may still name them. | OK |
| Header "Version 0.1 · early version for Windows" | The built About shows the real version (`env!("CARGO_PKG_VERSION")`), i.e. 0.1.0. | Fix the mock to "Version 0.1.0" |

## Net
Three real fixes: (1) move Now playing from REACHES OUT into READS; (2) SAVES must not say "Only ..." (add the start-up entry, and widget text you type); (3) add drive names to the System widget line. Plus the README hand-off sentence for Dev 2 (Low-Medium). The "kept in memory only" limit (song, battery, drive, wallpaper) is correct as written. Wording stays provisional until re-checked on the new exe.
