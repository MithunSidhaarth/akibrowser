# Icon package: drop-in

Designer, 2026-12-20. This folder mirrors the repo root. **Copy its contents over the repo** (`cp -r icon/package/. <repo>/`, then delete `README.md`, `MANIFEST.txt`). Every file is at the size the build has today; `MANIFEST.txt` lists each with its size. Built by `_tools/build-package.mjs` from the masters in `icon/`. Checked: PNG sizes, 14-frame ICOs, 24-bit BMP, Android XML parses. **Not run in a build.**

## Replaces (same path)

| Path | Owner |
|---|---|
| `configs/branding/release/logo*.png`, `logo.png`, `logo-mac.png` | Dev 1 |
| `configs/branding/release/firefox.ico`, `firefox64.ico`, `pbmode.ico` | Dev 1 |
| `configs/branding/release/VisualElements_70.png`, `_150.png`, `PrivateBrowsing_70.png`, `_150.png` | Dev 1 |
| `configs/branding/release/wizWatermark.bmp` | Dev 1 |
| `configs/branding/release/content/about-logo*.{svg,png}`, `about-logo-private*`, `about-wordmark.svg`, `firefox-wordmark.svg` | Dev 1 |
| `tools/aki-setup/ui/aki-icon.png` (112 x 112) | Dev 3 (installer) |
| `android/app/src/main/res/drawable/ic_launcher_fg.xml`, `ic_launcher_bg.xml` | Dev 2 |
| `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` | Dev 2 |
| `branding-src/aki-mark*.svg`, `aki-plate*.svg`, `aki-private*.svg`, `aki-wordmark*.svg` | Dev 1 |

## New file

`android/app/src/main/res/drawable/ic_launcher_mono.xml`: the monochrome layer. `ic_launcher.xml` now points at it (before, it reused the gradient foreground, which the system cannot tint).

## Do by hand

1. `surfer.json`: both `backgroundColor` entries `#282A33` to `#17131F` (tile and splash colour behind the mark).
2. Delete `branding-src/aki-icon-3d.png`, `aki-icon-3d.svg`, `aki-icon.svg`, `aki-logo.svg`, `aki-logo-black.svg`, `aki-logo-white.svg`, and `tools/branding/render-3d-icon.sh`.
3. **Do not run `tools/branding/generate-branding-icons.py` after this**: it rebuilds from the old 3D icon and would undo the package. Delete it in the same commit, or leave it unused. Regenerate with `docs/upgrade/design/_tools/build-package.mjs` if the masters change.
4. `configs/branding/twilight/`: copy the same files over it if that channel is built (`surfer.json` has two brand entries).
5. Not in the package, left as they are: `document.ico`, `document_pdf.ico` (document icons, still old art, low priority), `firefox.icns` and `MacOSInstaller.svg` (macOS, outside RC1).

## Check in the first build

- Taskbar and alt-tab show the plated icon with the "a" legible at 16 px (the small plate is used at 24 px and below).
- Start tile and private tile: the mark sits centred on the `#17131F` tile.
- About dialog: the wordmark is white (today's file is white too). If the dialog background is light, tell the designer.
- Android: launcher icon in circle, squircle and themed (monochrome) modes. The mark is scaled .70 so it sits inside the 66 dp safe circle: 52 dp wide, 48% of the canvas.
