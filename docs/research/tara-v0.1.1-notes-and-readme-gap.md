# Tara v0.1.1: release-notes skeleton + README "what v0.1.0 does not do yet"

Written for: a reader on the Releases page and the GitHub repo README. Draft, not published. Rules as for 0.1.0: no "free", "safe", "never", speed or memory figures, Windows 10 claim, "no network calls". Fill a line only if it shipped and was seen on the tagged exe. Builds on `tara-v0.2-notes-from-backlog.md` and `tara-first-run-copy-0.1.1.md`.

## 1. README paragraph (ready to paste once Dev 2 agrees; every sentence is true of v0.1.0 today)

```
## What v0.1.0 does not do yet
This is an early version. The shortcut is fixed to Alt + Space and can't be changed;
if another program already uses it, Tara still opens from the tray-less icon only by
starting it again, and it does not tell you why the shortcut failed. Tara uses the main
screen only. It reads your wallpaper once, when it starts, so restart Tara after you
change it. It is not code-signed, so Windows may warn you, and it has been built and
run on Windows 11 only: Windows 10 is untested, and the installer has not been tried on
a clean machine. We have not run it with the network blocked; "no networking code"
comes from the source. There is no update check: to get a newer version, download it
from the Releases page.
```
Check before pasting (confirm on the source, not memory):
- "tray-less icon only by starting it again" is a guess at the behaviour: **delete that clause** unless Dev 2 confirms what a user sees when `RegisterHotKey` fails (`tara-first-run-copy-0.1.1.md` card 1b is the planned fix). Safer text: "if another program already uses Alt + Space, Tara cannot open from the keyboard and does not say so."
- "no update check": true only while there is no networking code; re-check at each release.
- Drop any sentence Dev 2 fixes in 0.1.1 (shortcut notice) when it ships.

## 2. v0.1.1 release-notes skeleton

```
Tara 0.1.1: <one plain sentence, e.g. "clearer About text and panels that scroll">

Still an early version for Windows.

What's new
- <The About screen now says, in plain words, what Tara reads and what it saves.>   [only if the About text changed; compare the exe string]
- <Panels that are taller than the window now scroll, and the buttons stay in view.>  [only if seen on a small screen]
- <If the shortcut notice ships: "If another program is using Alt + Space, Tara now tells you." Card text: tara-first-run-copy-0.1.1.md]
- <ONLY IF IT SHIPS AND WAS SEEN ON SCREEN: a look picker. Write the look names exactly as the exe shows them; no count unless you counted the exe's rows.>

What's fixed
- <"X used to happen; now Y", one line each, from the diff v0.1.0..v0.1.1>

What changed that you may notice
- <New keys in %APPDATA%\Tara\config.json, a moved setting, a renamed button>

Good to know (unchanged from 0.1.0 unless you verify otherwise)
- Windows only; built and run on Windows 11. Windows 10 untested.
- Not code-signed; compare the SHA-256 in SHA256SUMS.txt.
- Tara has no networking code. Browser hand-off unchanged: a web address or a DuckDuckGo search.
- Reads: Start-menu app list, wallpaper once, app-open counts from Windows' records and from Tara, plus Now playing and System widgets only if you turn them on. <add anything new>

Upgrading
- <Install over 0.1.0? Are settings kept? Does Start with Windows stay as it was? Verify on a machine that has 0.1.0 installed before writing a word.>

Files: TaraSetup.exe, tara.exe, SHA256SUMS.txt. Check: Get-FileHash .\TaraSetup.exe -Algorithm SHA256
Licence: MIT. Slint Royalty-free. Fonts: SIL OFL 1.1. THIRD-PARTY-LICENSES.txt.
```

## 3. Before writing it
1. `git diff v0.1.0..v0.1.1 --stat`; list only user-visible changes, and confirm each on the tagged exe.
2. Re-run the reads/writes audit (`tara-reads-writes-audit.md`) and the wording check (`tara-about-text-check.md`): any new read or saved item must be in About, README, notes and FAQ.
3. Keep the "Not yet checked by hand" line from 0.1.0 until the network-blocked run and the clean-machine install are actually done; then replace it with what was done and by whom.
4. Look-picker wording is the riskiest: it overlaps the existing Layout and Icons rows (four layouts, three icon styles), so say "look" only for what the new picker controls.
