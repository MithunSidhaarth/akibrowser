# Tara RC1: README top section and Releases page text (DRAFT, not published)

Written for: someone landing on the GitHub repo or the Releases page, not a developer. Plain words.
Rules kept: no "free", "safe", "never", speed/memory/size figures, Windows 10 claim, or "no network calls". "No networking code" is used (backed by the source-grep guard in `release.yml`).
**[CONFIRM]** marks must be settled before the tag; delete them then.

## 1. README top section

```
# Tara

An app drawer for Windows. It sits on your desktop, behind your windows.
Press Alt + Space, type a few letters, press Enter to open an app.

> **Early version (0.1.0 pre-release).** Windows only. Not code-signed.
> Expect rough edges.

![Tara on the desktop](docs/tara-preview.webp)  <!-- [CONFIRM] same image as the portfolio page -->
*Sample data in the widgets.*

## Before you install
- **Windows only.** Built and run on Windows 11. Windows 10 has not been tested.
- **Not signed.** Windows may show "Windows protected your PC". Check the
  SHA-256 below first. If Smart App Control blocks it outright, wait for a
  signed version.
- **Alt + Space** belongs to Tara while it runs, so the window menu on that
  key is replaced. Quit Tara to get it back.
- **What it reads:** your Start-menu app list, your wallpaper (once, at
  start-up) and how often you open each app (from Windows' own records, the UserAssist keys under your user registry).
  Settings and those counts are kept in `%APPDATA%\Tara\config.json` on your PC. (Settled: matches Dev 2's `5289aca` Privacy section.)
- Main screen only on a second monitor. Restart Tara after changing wallpaper.

## Check your download
1. Download `TaraSetup.exe` and `SHA256SUMS.txt` from the Releases page.
2. In PowerShell, in the folder you saved them:
   `Get-FileHash .\TaraSetup.exe -Algorithm SHA256`
3. The hash printed must match the `TaraSetup.exe` line in `SHA256SUMS.txt`
   exactly. If it does not, do not run it, and tell us.

## Licence
Tara's own code is MIT. It is built with Slint, used under the Slint
Royalty-free licence, and the About screen credits Slint. [CONFIRM About screen is in the tagged build]
All third-party licences: `THIRD-PARTY-LICENSES.txt`.
```

## 2. Releases page text (replaces the `notes.md` text in `release.yml`)

Release title: `Tara 0.1.0 (early pre-release)`. Marked **Pre-release**.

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
- Tara has no networking code: no browser engine, no account, no web results.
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

## 3. Gates before this is published
- CEO's "go" and the tag; Reviewer PASS on the exact commit.
- About screen with `AboutSlint` present (needed for the Slint Royalty-free option).
- Used-run and firewall-blocked network runs done by the CEO or Reviewer; until then keep "no networking code", never "no network calls".
- Windows 11 QA pass; SmartScreen behaviour seen on the real file.
- Dev 2's #7 (UserAssist) disclosure and the DuckDuckGo wording agreed; the hash in this text must be the release hash, not the RC1 dev one.
- No SignPath claim anywhere: B probably blocks free signing, so it ships unsigned.

## 4. Status of the [CONFIRM] marks after Dev 2's `5289aca`
- **Settled:** #7 disclosure wording (UserAssist named, `config.json` counts, matches the README Privacy section). DuckDuckGo / browser-hand-off bullet removed from the RC1 text: hand-off is not in RC1.
- **Still open:** About screen with `AboutSlint` in the tagged build; the release `TaraSetup.exe` hash and its per-user-install check on the real exe; the preview image path in the README.
