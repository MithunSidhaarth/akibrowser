# Tara 0.1 pre-release: Windows 11 real-machine QA script

For the Reviewer or the CEO. About 30 minutes. Use a real Windows 11 PC (not a VM if you can avoid it), signed in as a normal user. Updated for build **af9a8fc** (debug): Kannada passed in Dev 3's run; the Day arc colon is fixed. Not yet run by the Reviewer or CEO. Items that depend on features still being built are marked **[IF BUILT]**.
Record for every step: PASS / FAIL, and a screenshot on FAIL. Note first: Windows build (`winver`), DPI, number of monitors, wallpaper type, Smart App Control state (Settings → Privacy & security → Windows Security → App & browser control).

## 0. Before you start
- [ ] Write down the installer's SHA-256 and compare it with the one published. Expect: the same. `Get-FileHash .\TaraSetup.exe`
- [ ] Take a baseline: `Get-NetTCPConnection -OwningProcess` is not needed yet. Just note that Tara is not running.

## 1. Install
| Step | Expected |
|---|---|
| Run the installer | SmartScreen may warn about an unsigned app (the site says "probably"). Record what you see. Smart App Control may block it: record it, and do not turn it off to get past it unless the CEO says so |
| Read the licence page | Shows Tara's licence (MIT if option B) **[HOLD: CEO decision]** |
| Choose the install folder | Default is per-user. No admin prompt is expected **[CONFIRM with Dev 2]** |
| Finish | Start-menu shortcut exists. Tara starts, or starts on request |
| Check the installed folder size | Note it (no claim is made about size) |

## 2. First run and hotkey
| Step | Expected |
|---|---|
| Tara starts | The drawer sits **under** your open windows, on the desktop. It does not steal focus |
| Press **Alt + Space** | Tara comes forward. (Alt + Space normally opens the window menu: confirm it is replaced and that other apps still work) |
| Press **Alt + Space** again, or Esc | Tara goes back (record which one does) |
| Type `vsc`, or the first letters of an app you have | Matching app listed. Enter launches it |
| Type a few letters of a real app name, then initials, then letters in order | All find it |
| Type something you want to *do* (e.g. "draw", "edit photo") | A sensible app is suggested (a local table, not AI) |
| Use an app twice, then search a short prefix | It ranks higher |
| Try to use a hotkey that another app owns **[IF BUILT: hotkey setting]** | A clear message; Tara does not crash |
| Count the apps against your Start menu | Same set; note any missing (UWP/Store apps, shortcuts in subfolders) |

## 3. Layouts, icons, looks
- [ ] Switch through all four layouts: Library, Shelves, Monolith, Ribbon. Expected: each draws; no clipped labels.
- [ ] Switch the three icon styles (glossy plates, clear glass, white symbols). Expected: all draw; real app icons.
- [ ] Switch the looks (Dawn, Ember, Terminal **[IF BUILT]**). Expected: readable text in each.
- [ ] Repeat at 150% DPI (Settings → Display → Scale) and on a second monitor, if you have one.
- [ ] Change wallpaper to a bright, then a dark one, then a solid colour; restart Tara. Expected: panes still readable.

## 4. Sky
- [ ] Note the time. The Sky should match the clock (dawn, day, sunset, night); it is not tied to your city's sunrise.
- [ ] Leave Tara open 10 minutes. Expected: no stutter; Task Manager CPU and RAM noted (**record only; no claim is made**).

## 5. Widgets (sample data only)
- [ ] Open each widget that is built, in both layouts that carry them. Expected: it shows what the design says; live data only where the app really reads it (media, clock).
- [ ] Play music in a browser or Spotify: the Now Playing widget shows the track **[IF BUILT]**. Pause, skip: it follows.
- [ ] **Day arc:** the time shows with the colon (fixed in this build) and the arc sits at the right height for the hour. (Dev 1 added a `TARA_HOUR` override for testing; do not rely on it for the QA pass.)
- [ ] Any widget with a demo value that looks real: report it. Sample data must be labelled.

## 6. URL / bookmark hand-off  **[IF BUILT]**
- [ ] With Aki closed: search a word. Expected: Aki opens with the search (`-search`).
- [ ] With Aki open: same. Expected: uses the running window; no profile-lock dialog.
- [ ] Run the 22 hostile cases in `tara-aki-handoff-tests.md`. Any FAIL on 3, 4, 5, 7, 9, 11 or 12 blocks the release.

## 7. Indic text
- [ ] Run `tara-indic-checklist.md`. **Kannada already passed** (Dev 3, 100% DPI, group name). Still to do: Devanagari, Tamil, Telugu, the search box, 150% DPI and large sizes.

## 8. Network and privacy
- [ ] Follow `tara-network-used-run.md` (run A used for 10 minutes, run B with `-Block`). An idle debug-build run already passed (`tara-network-test-result-1.md`). Expected: PASS and Tara works the same with the block.
- [ ] Search for text you typed in `%APPDATA%\Tara`. Expected: not found in any file.

## 9. Robustness
- [ ] Sleep and wake; lock and unlock; change resolution; unplug a monitor; Win+D; sign out and in. Expected: Tara survives; hotkey works afterwards.
- [ ] Kill the Tara process in Task Manager. Expected: it ends; the hotkey is released (Alt + Space opens the window menu again).
- [ ] Start Tara twice. Expected: one instance only, or a clean message.
- [ ] **[IF BUILT]** Start with Windows on or off: setting honoured after a reboot.

## 10. Uninstall
| Step | Expected |
|---|---|
| Settings → Apps → Installed apps → Tara → Uninstall | Removed; asks about settings (keep or delete) **[CONFIRM]** |
| Check the install folder, the Start menu, Startup entries | Gone |
| Check `%APPDATA%\Tara` | Kept or removed as the installer said |
| Press Alt + Space | The normal window menu is back |
| Reinstall | Works; old settings are loaded or reset as stated |

## Result
Report: build, Windows build, DPI, list of FAILs with screenshots, and the SmartScreen / Smart App Control behaviour. A pass on one machine is not proof for others. Windows 10 is not claimed.
