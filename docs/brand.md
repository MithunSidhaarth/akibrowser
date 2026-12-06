# AkiBrowser branding

## The mark — "Dawn arc"

AkiBrowser's mark is a single-story lowercase **"a"**: an open arc (a circle)
with an upright stem beside it. "Aki" (暁) means *dawn*, so the mark is drawn in
a sunrise gradient that runs warm to cool:

- **Gradient:** `#ff9e7a` → `#ff7eb0` → `#8d7bff`, at 135° (top-left to
  bottom-right).
- **App icon:** the spiral "a" mark alone (no background square), as a glossy "3D" tube in the dawn gradient: deeper-toned rim, light sheen and specular line along the top, soft drop shadow. Chosen 2026-12-06 so it sits with other desktop browser icons.
- **Monochrome:** solid white on dark backgrounds, solid `#0c0b10` on light.

## Master art

The master SVGs live in `branding-src/`:

| File | What |
| --- | --- |
| `aki-icon.svg` | Old flat app icon: white mark on the gradient squircle (fallback only) |
| `aki-icon-3d.svg` / `aki-icon-3d.png` | Glossy app icon (source SVG + 1024px render from `tools/branding/render-3d-icon.sh`); used for every app icon size |
| `aki-logo.svg` | Bare gradient mark (transparent background) |
| `aki-logo-white.svg` / `aki-logo-black.svg` | Monochrome marks |
| `aki-wordmark.svg` / `aki-wordmark-white.svg` | Mark + "AkiBrowser" wordmark |

Edit these to change the identity, then regenerate everything below.

## Regenerating the build icons

```sh
pip install cairosvg Pillow
python3 tools/branding/generate-branding-icons.py
```

This renders every raster branding file in `configs/branding/release/` and
`configs/branding/twilight/` from the masters, keeping each file's original
pixel size and format (multi-size `.ico` and `.icns` included). The SVG files
under `configs/branding/*/content/` and the installer/wordmark SVGs are written
by `tools/branding/` from the same masters.

Surfer only re-copies branding into the engine when `logo.png` or
`MacOSInstaller.svg` changes, so after regenerating run `npm run import` again
(or delete `engine/browser/branding/<brand>`).

## File reference

The Gecko build expects these exact file names — including the ones that start
with `firefox`, which are build-system requirements and never shown to users.
Their contents are AkiBrowser art.

| File | Format | Size | Used for |
| --- | --- | --- | --- |
| `logo.png` | PNG | 1024² | App icon source; Surfer derives others |
| `logo16–1024.png` | PNG | as named | Linux icon sizes; AppImage uses `logo128` |
| `logo-mac.png` | PNG | 1024²/2048² | macOS app icon |
| `firefox.ico`, `firefox64.ico` | ICO | multi-size | Windows app/exe icon |
| `firefox.icns` | ICNS | 16–1024 incl. @2x | macOS bundle icon |
| `document.ico`, `document_pdf.ico` | ICO | multi-size | Windows file-type icons |
| `pbmode.ico` | ICO | multi-size | Private window icon (Windows) |
| `PrivateBrowsing_70/150.png` | PNG | 126², 270² | Windows Start tiles, private |
| `VisualElements_70/150.png` | PNG | as original | Windows Start tiles |
| `wizWatermark.bmp` | BMP | 164×314 | Windows installer side image |
| `MacOSInstaller.svg` | SVG | 320×130 | macOS DMG background |
| `content/about-logo.svg/.png/@2x.png` | SVG/PNG | 1024/512/1024 | About dialog logo |
| `content/about-logo-private.svg/.png/@2x.png` | SVG/PNG | 256/192/384 | Private-browsing logo |
| `content/about-wordmark.svg` | SVG | 260×56 | Wordmark beside the About logo |
| `content/firefox-wordmark.svg` | SVG | 240×56 | Wordmark for Gecko pages (context-fill) |

Icons that are **not** brand art and stay as they are: `src/zen/images/**` and
the `zen-icons` UI glyphs (toolbar and menu icons).
