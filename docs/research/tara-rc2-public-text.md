# Tara RC2: README top section, Releases text, and site wording (DRAFT, not published)

Written for: someone landing on the GitHub repo or Releases page, plus the Designer for the site lines.
Based on `dev2/tara-features` @ `8d16117` (RC1 + optional start-with-Windows + Gecko-aware browser hand-off + privacy text + licences). Not in RC2: hotkey setting, looks picker, deferred widgets; do not mention them.
Rules kept: no "free", "safe", "never", speed/memory/size figures, Windows 10 claim, or "no network calls". "No networking code" is used (backed by the source-grep guard in `release.yml`).
Status of this text: Reviewer has not yet confirmed the hand-off on the RC2 exe; the hand-off sentences stay out of the site until they do. **[CONFIRM]** = settle before the tag.

## 1. README top section

```
# Tara

An app drawer for Windows. It sits on your desktop, behind your windows.
Press Alt + Space, type a few letters, press Enter to open an app.

> **Early version (0.1.0 pre-release).** Windows only. Not code-signed.
> Expect rough edges.

![Tara on the desktop](docs/tara-preview.webp)  <!-- [CONFIRM] path -->
*Sample data in the widgets.*

## Before you install
- **Windows only.** Built and run on Windows 11. Windows 10 has not been tested.
- **Not signed.** Windows may show "Windows protected your PC". Check the
  SHA-256 below first. If Smart App Control blocks it outright, wait for a
  signed version.
- **Alt + Space** belongs to Tara while it runs, so the window menu on that
  key is replaced. Quit Tara to get it back.
- **Start with Windows** is a setting (TARA button, top right) and is **off** until you turn it on.
- **What it reads:** your Start-menu app list, your wallpaper (once, at
  start-up) and how often you open each app (from Windows' own records, the
  UserAssist keys under your user registry). If the Now playing widget is shown, Tara also reads the title and artist of what is playing from Windows' media controls and shows them on screen; this is kept in memory only, not saved, and there is an option to hide the titles. If you add the System widget, Tara reads the battery, drive letters, drive names and free space when it opens; this is kept in memory only, not saved or sent. Settings and those counts are
  kept in `%APPDATA%\Tara\config.json` on your PC.
- **Search box:** Tara has no networking code and makes no connections itself.
  If you press Enter on text that matches no app, Tara asks Windows to open your
  browser with that text (a web address, or a search). Your browser does the
  networking. With no browser Tara can use, the search goes to DuckDuckGo.
  Only http and https addresses are opened.
- Main screen only on a second monitor. Restart Tara after changing wallpaper.

## Check your download
1. Download `TaraSetup.exe` and `SHA256SUMS.txt` from the Releases page.
2. In PowerShell, in the folder you saved them:
   `Get-FileHash .\TaraSetup.exe -Algorithm SHA256`
3. The hash printed must match the `TaraSetup.exe` line in `SHA256SUMS.txt`
   exactly. If it does not, do not run it, and tell us.

## Licence
Tara's own code is MIT. It is built with Slint, used under the Slint
Royalty-free licence, and the About screen credits Slint. [CONFIRM About
screen is in the tagged build] Fonts are under the SIL Open Font License.
All third-party licences: `THIRD-PARTY-LICENSES.txt`.
```
[CONFIRM] "With no browser Tara can use": check `handoff.rs` for exactly when DuckDuckGo is used (it is the fallback when no browser is configured, and the search URL for non-Firefox-family browsers). If the Reviewer reads it differently, use their wording.

## 2. Releases page text (replaces the `notes.md` text in `release.yml`)
Title: `Tara 0.1.0 (early pre-release)`. Marked **Pre-release**.

```
Tara 0.1.0: an early version for Windows

Tara puts your apps on your desktop, behind your windows. Press Alt + Space,
type a few letters, press Enter.

This is an early pre-release. It has not been widely tested.

Good to know
- Windows only. Built and run on Windows 11; Windows 10 untested.
- Not code-signed. SmartScreen may warn you. Check the SHA-256 (below) first;
  if it matches, choose "More info", then "Run anyway". If Smart App Control
  blocks it completely, please wait for a signed version.
- Tara has no networking code. If you press Enter on text that matches no
  app, it asks Windows to open your browser with that text (an address, or a
  search; DuckDuckGo if no browser is found). Your browser does the networking.
- Start with Windows is a setting, off until you turn it on.
- While it runs, Alt + Space opens Tara instead of the window menu.
- It reads your Start-menu list, your wallpaper (once) and how often you open
  apps (from Windows' own records), and keeps its settings and those counts in
  %APPDATA%\Tara\config.json.

Files
- TaraSetup.exe: installs for your user only, no admin rights. [CONFIRM on the release exe]
- tara.exe: the program on its own.
- SHA256SUMS.txt: the expected hashes.

How to check the SHA-256
  Get-FileHash .\TaraSetup.exe -Algorithm SHA256
The result must match the TaraSetup.exe line in SHA256SUMS.txt. If it
doesn't, don't run it.

Licence: Tara's own code is MIT. Built with Slint under the Slint
Royalty-free licence. Licences: THIRD-PARTY-LICENSES.txt.
Source: https://github.com/MithunSidhaarth/tara
```

## 3. Exact RC2-true wording for the Designer (site v4)
Use only after the Reviewer confirms the hand-off on the RC2 exe.
- Hand-off line: "Type something that isn't an app and press Enter: Tara opens it in your browser."  (Do not name Aki or any browser; do not say "search engine of your choice".)
- Privacy line (must carry the DuckDuckGo fallback, same as the README): "Tara has no networking code. If you press Enter on something that is not an app, Tara hands your text to your browser, and to DuckDuckGo if it cannot find one. The browser does the networking, not Tara."
- Startup line: "Start with Windows: optional, off by default."
- Keep out: hotkey setting, looks picker, extra widgets, "no network calls", "free", "safe", "never", Windows 10, any speed or memory figure, "always on display".
- Download button: only once the release page exists and is a pre-release; label it "Download pre-release (unsigned)".

## 4. Gates before this is published
- CEO's "go" and the tag; Reviewer PASS on the exact commit; hand-off confirmed on the RC2 exe.
- About screen with `AboutSlint` in the tagged build (RC2 has About/Licences per the Manager; verify on the exe).
- Used-run and firewall-blocked runs by the CEO or Reviewer **on the RC2 exe**: the hand-off opens a browser, which the run must not count as Tara's own traffic (the browser is a different process). Until then keep "no networking code", never "no network calls".
- Windows 11 QA on the RC2 installer, including toggling Start with Windows on and off.
- The hash in this text must be the release hash.
- No SignPath claim: option B probably blocks free signing, so it ships unsigned.
