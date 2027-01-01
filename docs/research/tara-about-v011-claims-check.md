# v0.1.1 About strings: claims check against v0.1.0 source

Written for: the Designer and Dev 2. Source: tara `main` = v0.1.0 (ce391b48). Strings: `docs/upgrade/design/tara/v3/about-v011-strings.md`. Source read only; exe not run.

| # | Claim | Verdict | Evidence / fix |
|---|---|---|---|
| 1 | "Tara has no networking code." | **Holds** | `release.yml:40-53` fails the build on banned crates (reqwest, hyper, ureq, tokio, rustls, openssl, socket2, curl, ...) and on `TcpStream/TcpListener/UdpSocket/std::net::` in src. The hand-off uses ShellExecute on the browser. Keep the next sentence ("Your browser does the networking, not Tara"). It is a build-time source check, not a tested run. |
| 2 | "Hide titles hides them on screen." | **Holds, and it is the whole effect: say so** | `widgets.slint:485,491,521` swap the title/artist text for "Now playing" / "" when `hide-titles` is on. `media.rs` still reads and holds the title in memory; only `np_hide_titles` (a bool) is saved. Tara does NOT stop reading. Wording: "Hide titles hides them on screen. Tara still reads them." or keep the short line and add "Tara still reads them." |
| 3 | "A start-up entry for your account, only if Start with Windows is on." | **Needs a change** | Two writers: the in-app toggle (`startup.rs` -> HKCU Run `Tara`) and the installer task "Start Tara when I sign in to Windows" (`tara.iss:65,78`, same value). Tara only reads `cfg.startup` at launch (`main.rs:147`); it does not re-read the Run value. So the installer task can create the entry while the in-app toggle shows Off. Fix: "A start-up entry for your account, if you turn on Start with Windows (in Tara, or when you install)." Toggling Off and uninstalling both remove it. |
| 4 | "Song, battery, drive and wallpaper details stay in memory. They are not saved or sent." | **Holds** | `media.rs:9-11` (title/artist never written to disk; only `np_hide_titles`), sysinfo read once on open, wallpaper decoded once. `config.rs` saves none of them. |

## Other lines in the file
- **Lead** "What Tara reads stays on your PC, except the text you send to your browser." Holds.
- **Reads 2** "Your wallpaper, once, when Tara starts" Holds (restart needed after a wallpaper change; FAQ says so).
- **Saves 1** The list is not complete: `config.json` also holds layout, icon style, motion, the welcome and start-up settings, the "When Tara opens" choice, and (only if hand-edited) a browser path. Fix (Low): "A settings file: your layout and look choices, your counts and last-opened times, your groups, hidden apps and favourites, and what you type into widgets, such as a countdown's name and date."
- **Reaches out** Holds: hand-off is "a web address or a DuckDuckGo search" (nothing sets `config.browser` in v0.1.0).
- **Licences** Holds (MIT; Slint royalty-free; Geist, Geist Mono, Bricolage Grotesque under OFL 1.1; see `tara-geist-mono-licence.md`).
- No "never", "always", "free" found. "Done" button text matches the mock; not checkable before it is built.
