# Tara v0.2 release notes: SKELETON (fill only with what shipped and was checked)

Written for: someone reading the Releases page. Same rules as 0.1: no "free", "safe", "never", speed/memory figures, Windows 10 claim, "no network calls". Mark anything not run on the tagged exe as untested or leave it out.

```
Tara 0.2.0: <one plain sentence: the main change>

Still an early version for Windows. [keep or drop "pre-release" per the Releases flag]

What's new
- <Change 1, in words a non-programmer would use. Say what you can now do.>
- <Change 2>

What's fixed
- <Bug, in plain words: "X used to happen; now Y".>

What changed that you may notice
- <Anything that moves a setting, key or file. e.g. a new key in %APPDATA%\Tara\config.json, a new hotkey setting.>

Good to know (carry over from 0.1 unless changed)
- Windows only; built and run on <Windows version(s) actually tested>.
- Signed? <No: SmartScreen may warn; check the SHA-256. / Yes: by <who>, only if true.>
- Tara has no networking code. (Browser hand-off: <unchanged / describe>.)
- Reads: <Start-menu list, wallpaper once, app-open counts from Windows' records; list anything new>.
- Settings live in %APPDATA%\Tara\config.json.

Upgrading
- <Install over 0.1? Are settings kept? Does Start with Windows stay as it was? Verify before writing.>

Files
- TaraSetup.exe, tara.exe, SHA256SUMS.txt  (+ how to check: Get-FileHash .\TaraSetup.exe -Algorithm SHA256)

Licence: MIT. Slint Royalty-free. THIRD-PARTY-LICENSES.txt. Source: https://github.com/MithunSidhaarth/tara
```

## Candidates for 0.2 (from the RC2 cut list, not promised)
Hotkey setting, looks picker, the deferred widgets. Only list them if they are in the tagged build and were tried on screen.

## Before writing it
Diff `v0.1.0..v0.2.0`; for each user-visible change confirm it on the exe; re-run the claims check (`tara-claims-reaudit-*`), the network runs on the new exe, and the privacy text against what the build reads.
