# Branding placeholders

Every logo and icon in `configs/branding/` is a **placeholder** (an orange-on-dark "AKI" tile marked PLACEHOLDER; purple for Twilight). Replace each file with the real AkiBrowser art in the **same format and pixel size**. Gecko expects these exact file names, including the ones that start with `firefox`; the names are never shown to users.

Surfer only re-copies branding when `logo.png` or `MacOSInstaller.svg` changes, so after replacing art run `npm run import` again (or delete `engine/browser/branding/<brand>`).

The Zen logos in `docs/assets/` were removed.

| File | Format | Size | Used for |
| --- | --- | --- | --- |
| `configs/branding/release/MacOSInstaller.svg` | SVG | 320×130 | macOS DMG background (already a generic blue box, not Zen art) |
| `configs/branding/release/PrivateBrowsing_150.png` | PNG | 270×270 | Windows Start tile, private |
| `configs/branding/release/PrivateBrowsing_70.png` | PNG | 126×126 | Windows Start tile, private |
| `configs/branding/release/VisualElements_150.png` | PNG | 1042×1046 | Windows Start tile |
| `configs/branding/release/VisualElements_70.png` | PNG | 1042×1046 | Windows Start tile |
| `configs/branding/release/content/about-logo-private.png` | PNG | 192×192 | Private-browsing logo |
| `configs/branding/release/content/about-logo-private.svg` | SVG | viewBox 0 0 256 256 | Private-browsing new tab logo |
| `configs/branding/release/content/about-logo-private@2x.png` | PNG | 384×384 | Private-browsing logo (HiDPI) |
| `configs/branding/release/content/about-logo.png` | PNG | 512×512 | About dialog logo (raster) |
| `configs/branding/release/content/about-logo.svg` | SVG | viewBox 0 0 1024 1024 | About dialog logo |
| `configs/branding/release/content/about-logo@2x.png` | PNG | 1024×1024 | About dialog logo (HiDPI) |
| `configs/branding/release/content/about-wordmark.svg` | SVG | viewBox 0 0 260 56 | Wordmark beside the logo (white) |
| `configs/branding/release/content/firefox-wordmark.svg` | SVG | viewBox 0 0 80 56 | Wordmark used by Gecko pages, uses context-fill (file name required by Gecko) |
| `configs/branding/release/document.ico` | ICO | 16, 32, 48, 64, 128, 256 px (multi-size) | Windows icon for .html files |
| `configs/branding/release/document_pdf.ico` | ICO | 16, 32, 48, 64, 128, 256 px (multi-size) | Windows icon for .pdf files |
| `configs/branding/release/firefox.icns` | ICNS | 16–1024 px incl. @2x (iconset) | macOS bundle icon (file name required by Gecko) |
| `configs/branding/release/firefox.ico` | ICO | 16, 32, 48, 64, 256 px (multi-size) | Windows app/exe icon |
| `configs/branding/release/firefox64.ico` | ICO | 16, 32, 48, 64, 256 px (multi-size) | Windows 64-bit exe icon |
| `configs/branding/release/logo-mac.png` | PNG | 1024×1024 | macOS app icon |
| `configs/branding/release/logo.png` | PNG | 1024×1024 | Main app icon source; Surfer derives others from it |
| `configs/branding/release/logo1024.png` | PNG | 1024×1024 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo128.png` | PNG | 128×128 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo16.png` | PNG | 16×16 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo22.png` | PNG | 22×22 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo24.png` | PNG | 24×24 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo256.png` | PNG | 256×256 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo32.png` | PNG | 32×32 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo48.png` | PNG | 48×48 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo512.png` | PNG | 512×512 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/logo64.png` | PNG | 64×64 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/release/pbmode.ico` | ICO | 16, 32, 48, 64, 128, 256 px (multi-size) | Private window icon (Windows) |
| `configs/branding/release/wizWatermark.bmp` | BMP | 164×314 | Windows installer side image (24-bit BMP) |
| `configs/branding/twilight/MacOSInstaller.svg` | SVG | 320×130 | macOS DMG background (already a generic blue box, not Zen art) |
| `configs/branding/twilight/PrivateBrowsing_150.png` | PNG | 270×270 | Windows Start tile, private |
| `configs/branding/twilight/PrivateBrowsing_70.png` | PNG | 126×126 | Windows Start tile, private |
| `configs/branding/twilight/VisualElements_150.png` | PNG | 2048×2048 | Windows Start tile |
| `configs/branding/twilight/VisualElements_70.png` | PNG | 512×512 | Windows Start tile |
| `configs/branding/twilight/content/about-logo-private.png` | PNG | 192×192 | Private-browsing logo |
| `configs/branding/twilight/content/about-logo-private.svg` | SVG | viewBox 0 0 256 256 | Private-browsing new tab logo |
| `configs/branding/twilight/content/about-logo-private@2x.png` | PNG | 384×384 | Private-browsing logo (HiDPI) |
| `configs/branding/twilight/content/about-logo.png` | PNG | 512×512 | About dialog logo (raster) |
| `configs/branding/twilight/content/about-logo.svg` | SVG | viewBox 0 0 1024 1024 | About dialog logo |
| `configs/branding/twilight/content/about-logo@2x.png` | PNG | 1024×1024 | About dialog logo (HiDPI) |
| `configs/branding/twilight/content/about-wordmark.svg` | SVG | viewBox 0 0 260 56 | Wordmark beside the logo (white) |
| `configs/branding/twilight/content/firefox-wordmark.svg` | SVG | viewBox 0 0 80 56 | Wordmark used by Gecko pages, uses context-fill (file name required by Gecko) |
| `configs/branding/twilight/document.ico` | ICO | 16, 32, 48, 64, 128, 256 px (multi-size) | Windows icon for .html files |
| `configs/branding/twilight/document_pdf.ico` | ICO | 16, 32, 48, 64, 128, 256 px (multi-size) | Windows icon for .pdf files |
| `configs/branding/twilight/firefox.icns` | ICNS | 16–1024 px incl. @2x (iconset) | macOS bundle icon (file name required by Gecko) |
| `configs/branding/twilight/firefox.ico` | ICO | 16, 32, 48, 64, 256 px (multi-size) | Windows app/exe icon |
| `configs/branding/twilight/firefox64.ico` | ICO | 16, 32, 48, 64, 256 px (multi-size) | Windows 64-bit exe icon |
| `configs/branding/twilight/logo-mac.png` | PNG | 2048×2048 | macOS app icon |
| `configs/branding/twilight/logo.png` | PNG | 1024×1024 | Main app icon source; Surfer derives others from it |
| `configs/branding/twilight/logo1024.png` | PNG | 1024×1024 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo128.png` | PNG | 128×128 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo16.png` | PNG | 16×16 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo22.png` | PNG | 22×22 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo24.png` | PNG | 24×24 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo256.png` | PNG | 256×256 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo32.png` | PNG | 32×32 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo48.png` | PNG | 48×48 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo512.png` | PNG | 512×512 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/logo64.png` | PNG | 64×64 | Linux icon sizes, AppImage icon (logo128) |
| `configs/branding/twilight/pbmode.ico` | ICO | 16, 32, 48, 64, 128, 256 px (multi-size) | Private window icon (Windows) |
| `configs/branding/twilight/wizWatermark.bmp` | BMP | 164×314 | Windows installer side image (24-bit BMP) |

Other icons that are **not** brand art and stay as they are: `src/zen/images/**` and the `zen-icons` UI glyphs (toolbar and menu icons).
