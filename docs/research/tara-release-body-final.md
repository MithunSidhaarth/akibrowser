# Tara 0.1.0 pre-release: release notes body, final form (RC2-true)

Paste only the text between the two `=====` lines into `release-notes.md`, then:
`gh release edit {TAG} --repo MithunSidhaarth/tara --notes-file release-notes.md --prerelease`

Placeholders left: `{DATE}` only. The text holds **no hex**: it points to the release's own `SHA256SUMS.txt`, because CI rebuilds the files and its hashes will differ from the staged ones (internal reference only: `tara-pretag-gates-main.md`). Sizes below are from the staged build and may shift a little after CI; re-check on release day (`gh release view` shows asset sizes).

Gates that make this text true (tick before pasting): RC2 build `dev2/tara-features` at or after `8d16117`; About screen with the Slint credit is in the tagged exe; the installer is in the release (if not, delete the `TaraSetup.exe` line and the install/uninstall sentence); Reviewer confirmed the hand-off and the Start with Windows toggle on this exe; network runs done on this exe (until then the text only says "no networking code", which is what it says).

=====
Tara 0.1.0: an early version for Windows

Tara puts your apps on your desktop, behind your windows. Press Alt + Space, type a few letters, press Enter to open one.

This is an early pre-release ({DATE}). It has not been widely tested.

## What you should know
- Windows only. Built and run on Windows 11. Windows 10 has not been tested.
- The installer has not been tested on a clean Windows 11 machine yet. If it misbehaves, tell us (and `tara.exe` on its own still works).
- Not code-signed. Windows may warn you ("Windows protected your PC"). Check the SHA-256 below first. If it matches, choose "More info", then "Run anyway". If Smart App Control blocks it completely, please wait for a signed version.
- Tara has no networking code. If you press Enter on text that matches no app, it asks Windows to open your browser with that text, as a web address or a search (a DuckDuckGo search). Only http and https addresses are opened. Your browser does the networking, not Tara.
- Start with Windows is a setting (the TARA button at the top right). It is off until you turn it on.
- While Tara runs, Alt + Space opens Tara instead of the window menu. Quit Tara to get the window menu back.
- Tara reads your Start-menu list of apps, your wallpaper (once, at start-up) and how often you open each app (from Windows' own records, plus the launches you make from Tara). If the Now playing widget is shown, Tara also reads the title and artist of what is playing from Windows' media controls and shows them on screen; this is kept in memory only, not saved, and there is an option to hide the titles. If you add the System widget, Tara reads the battery, drive letters, drive names and available space when it opens; this is kept in memory only, not saved or sent. Settings and those counts are kept in %APPDATA%\Tara\config.json on your PC.
- On a second monitor, Tara uses the main screen only. Restart Tara after changing your wallpaper.

## Files
- TaraSetup.exe (10.3 MB): installs for your user only, no admin rights. Uninstall from Settings, Apps. Your settings in %APPDATA%\Tara stay until you delete that folder.
- tara.exe (24.5 MB): the program on its own.
- SHA256SUMS.txt: the expected hashes.

## Check your download
In PowerShell, in the folder you saved the files:

    Get-FileHash .\TaraSetup.exe -Algorithm SHA256

The result must match the `TaraSetup.exe` line in `SHA256SUMS.txt` on this release page (use the same command with `tara.exe` for the program on its own). If it does not, do not run it, and tell us.

## Licence
Tara's own code is MIT. It is built with Slint, used under the Slint Royalty-free licence, and the About screen credits Slint. The bundled fonts are under the SIL Open Font License. All licences: https://github.com/MithunSidhaarth/tara/blob/main/THIRD-PARTY-LICENSES.txt

Source: https://github.com/MithunSidhaarth/tara
Found a problem? Open an issue with your Windows version and what you clicked. Please don't post passwords, emails or screenshots with personal data.
=====

## Claims check (for the Manager)
No "free", "safe", "never", speed/memory/size figure, "no network calls", Windows 10 support or SignPath claim. "No networking code" is backed by the release.yml source guard. Hand-off wording matches the README Privacy section and `handoff.rs`. If the installer is not in the release, edit the two marked lines before pasting.
