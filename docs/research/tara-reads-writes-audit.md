# What Tara reads and writes vs what the privacy text lists (`dev2/tara-rc2` source, read-only)

Method: `git grep` over `src/` for filesystem, registry, clipboard, process/window enumeration, hooks, shell, logging, environment, and OS queries; then read each hit. About/README = the About screen text and the RC2 README Privacy section as they stand (About and README list: UserAssist counts, `config.json`, browser hand-off with DuckDuckGo; plus the README's "wallpaper once" and "Start-menu apps" in the feature text).

| # | Item | Where in code | In About/README privacy text? |
|---|---|---|---|
| 1 | Installed-app list and icons (Start-menu "AppsFolder", shell items, icons at 96 px, in memory) | `platform/windows.rs:168` (`FOLDERID_AppsFolder`, `IShellItemImageFactory`) | README feature text yes ("finds every app the Start menu knows"); **About privacy: no** |
| 2 | Launch counts from Windows (UserAssist, `HKCU`, read-only) | `windows.rs:105-107` (`RegOpenKeyExW`, `KEY_READ`) | **Yes** (About + README) |
| 3 | `%APPDATA%\Tara\config.json` read and written; also `config.json.tmp` (atomic save) and `config.bad.json` (a corrupt file is renamed) | `config.rs:148-204` | config.json **yes**; the `.tmp` and `.bad.json` files **no** (minor) |
| 4 | `TARA_CONFIG_DIR` and `APPDATA` (HOME fallback) environment variables | `config.rs:148-153` | no (minor; dev override) |
| 5 | Start-with-Windows: writes/deletes HKCU Run value `Tara` | `windows.rs:300-311`, `startup.rs` | README **yes** ("per-user entry"); About: no |
| 6 | Wallpaper file: gets the path from Windows, **opens and decodes the image file**, builds a small blurred copy (in memory) | `windows.rs:~322` (`SPI_GETDESKWALLPAPER`), `backdrop.rs:26` (`image::open`) | README "wallpaper read once" **yes**; About privacy: no |
| 7 | **Now playing: live Windows media session title and artist** (GSMTC), in memory only; optional hide-titles setting | `Cargo.toml` `Media_Control`; `media.rs:61`, started `main.rs:179` | **No** (About, README). Added to my release text, FAQ. **Gap, High.** |
| 8 | **Battery level and charging state, drive letters, volume labels and free/total space of fixed drives**, read once at open, shown in a widget | `sysinfo.rs` (`GetSystemPowerStatus`, `GetLogicalDrives`, `GetVolumeInformationW`, `GetDiskFreeSpaceExW`), `main.rs:906-931` | **No.** Volume labels can be personal (a drive named after a person). **Gap, Medium-High.** Is the widget on by default? Dev 2 to say. |
| 9 | Windows "Show animations" setting (reduced motion) and the taskbar work area | `windows.rs:~72-95` (`SPI_GETCLIENTAREAANIMATION`, `SPI_GETWORKAREA`) | no (low sensitivity) |
| 10 | Local clock (chrono "clock" feature); "London"-style world clock uses a typed UTC offset | `Cargo.toml:14`, `clock.rs` | no (expected; no location or time zone lookup) |
| 11 | Browser hand-off: starts the browser exe with the typed text as one argument; `ShellExecuteW` for the default browser; starts `tara.exe` again to restart | `handoff.rs:212-234`, `windows.rs:263,281`, `main.rs:1323` | hand-off **yes**; self-restart no (minor: used when switching Live desktop) |
| 12 | Alt + Space hotkey (`RegisterHotKey`, not a keyboard hook) | `windows.rs:379-382` | README "Alt+Space claimed globally" **yes** |
| 13 | Console messages (hotkey taken, startup write failed) | `windows.rs:382`, `main.rs:1428` (`eprintln!`) | no (GUI app; no log file) |

## Searched and not found
Clipboard (no read or write); list of running processes; enumeration of other windows or hooks; keyboard or mouse hooks; screenshots or screen capture; log files; icon cache on disk (icons stay in memory); temp files other than `config.json.tmp`; any network API (the release guard also checks); location, contacts, camera, microphone; notifications or toasts.

## What to fix (for Dev 2)
1. **High: add Now playing (item 7)** to the About privacy text and the README Privacy section: title and artist from Windows' media controls, in memory only, hide-titles option.
2. **Medium-High: add the system glance (item 8)**: battery and fixed-drive names and free space, read when Tara opens, shown on screen, not saved. Say whether it is on by default.
3. Say in the About text that Tara reads the installed-app list and wallpaper file (items 1, 6): the README does; About does not.
4. Optional: mention that Tara writes only to `%APPDATA%\Tara` (and the `Tara` Run value if you turn Start with Windows on).
I updated my release text, FAQ and verify page for item 7; **item 8 is not yet in them**: waiting for Dev 2's answer on whether the widget is on by default.

**Update:** Dev 2 confirmed the System glance widget is off by default (widgets=false; even with widgets on only Most used is seeded). Item 8 is now disclosed in the FAQ, release text and public text as "If you add the System widget...". Now playing is likewise off unless the widget is added, so those texts say "if".
