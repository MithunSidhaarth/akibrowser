# Aki setup — "Dawn Line"

`AkiBrowser-Setup.exe` is the installer people download. It is a small
borderless window (Rust + WebView2) that shows the Dawn Line screens and runs
Aki's full NSIS installer **silently underneath**, with real progress.

```
AkiBrowser-Setup.exe = [aki-setup.exe ~1 MB][full installer ~90 MB][trailer]
```

## How it works

1. On start, the app unpacks the full installer from the end of its own exe
   into `%TEMP%\aki-setup-<pid>\` (well under a second), so **Install** starts
   at once. The window itself runs as the user.
2. **Install** runs the full installer elevated (one Windows admin prompt):
   `/S "/InstallDirectoryPath=<folder>"`. Saying no to the prompt returns to the
   welcome screen with a note; nothing is installed.
3. Progress is measured, not timed: bytes landing in the install folder
   against the known size of Aki's files (`core_bytes` in the trailer). The bar
   never goes backwards and only reaches 100% when the installer has exited and
   `aki.exe` is there. Reinstalls over an existing Aki use a time curve.
4. **Open Aki** starts `aki.exe` as the user and closes setup. The temp folder
   is removed on exit.

Folders: the default is `%ProgramFiles%\AkiBrowser`. **Change** opens a folder
picker; a folder that already holds other files gets an `AkiBrowser`
subfolder (same rule as the NSIS installer's own guard), so Aki never lands
loose in a drive root or a user folder.

Close is hidden while installing (the silent installer can't be stopped safely
halfway). If WebView2 is missing (rare: it ships with Windows 11 and current
Windows 10), setup runs the classic installer window instead.

## Files

- `ui/index.html` — the screens (welcome, installing, ready, error). Fonts
  (Space Grotesk, JetBrains Mono, OFL 1.1, `ui/fonts/`) and the icon are
  inlined at build time; the page loads nothing from the network.
- `src/logic.rs` — payload trailer, folder rule, progress maths (unit tested).
- `src/app.rs` — window, WebView2, silent install, admin prompt, launch.
- `wrap-installer.py` — appends the full installer and trailer.
- `ci-build.sh` — what CI runs (cargo-xwin, MSVC target, so the WebView2
  loader is linked in and the result is one file).

## Build and test

```sh
cargo test                      # logic, any OS
tools/aki-setup/ci-build.sh dist/*.win64.installer.exe dist/AkiBrowser-Setup.exe
```

CI: `windows-installer.yml` builds it after packaging and uploads the
`aki-windows-setup` artifact. `windows-setup.yml` wraps the installer from an
earlier run in a few minutes, without rebuilding the browser.

On Windows, `set AKI_SETUP_DEMO=1` then run `aki-setup.exe` to click through
the whole flow with a pretend install (nothing is installed).
