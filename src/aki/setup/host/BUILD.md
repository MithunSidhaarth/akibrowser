# Building the Aki "Dawn Line" setup app (Windows)

`AkiSetup.exe` is a small WebView2-hosted window (WinForms, .NET 8) that shows
the Dawn Line UI (`../index.html`, embedded) and runs Aki's own NSIS installer
underneath. The web UI and fonts are embedded as resources, so the published
exe is self-contained apart from the installer payload it launches.

## Prerequisites

- Windows 10/11 (to compile and to click-test).
- .NET 8 SDK — https://dotnet.microsoft.com/download
- The target machine needs the **WebView2 Runtime**, which ships with Windows 11
  and current Windows 10. (The Evergreen bootstrapper can be bundled if you want
  to guarantee it.)

## Build

```powershell
cd src/aki/setup/host
dotnet publish -c Release -r win-x64
```

Output: `bin/Release/net8.0-windows/win-x64/publish/AkiSetup.exe` (single file,
self-contained .NET — no .NET install needed on the target).

> Cross-publishing from Linux (`dotnet publish -r win-x64`) also works for the
> managed exe; only click-testing needs Windows.

## Package with the installer

`AkiSetup.exe` launches Aki's installer from **beside itself**. After building,
drop the installer produced by `.github/workflows/windows-installer.yml`
(`*.win64.installer.exe`) next to `AkiSetup.exe` and rename it
`aki-installer.exe` (any `*installer*.exe` beside the app is also picked up):

```
Dawn Line Setup/
  AkiSetup.exe          <- this app (the branded window)
  aki-installer.exe     <- the NSIS installer from CI (the two fixes included)
```

Ship that folder (or wrap the two in a one-file self-extractor). Running
`AkiSetup.exe` shows the Dawn Line screens; **Install** runs
`aki-installer.exe /S /D=<chosen dir>` silently, the progress bar tracks the
install, **Open Aki** launches `aki.exe`, **change** picks the folder, and
**Cancel** confirms then stops.

## What still needs a Windows check

- First-run look (rounded borderless window, drag by the header, DPI scaling).
- The real install: silent NSIS run, progress, elevation (UAC) prompt, and the
  AkiBrowser-subfolder behaviour when the chosen folder isn't empty.
- **Open Aki** launching the installed `aki.exe`.
