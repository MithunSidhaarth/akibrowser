# GeistMono-400, -600 and -700: provenance (one build, v1.10.0)

Written for: Dev 1 (fonts to bundle) and the Manager. Files are saved at `C:\Users\Mithun Sidhaarth AM\work\tara-artifacts\fonts\`. Nothing from the download was run; the zip was opened as data only, in its own new folder, and the folder has been deleted.

## Source
- Repo: https://github.com/vercel/geist-font, release **v1.10.0** (latest; published 2026-12-10), asset `geist-font-v1.10.0.zip`, 8,835,927 B.
- Zip sha256 `d1d0044f445342e257e83689207d38c0ebb027906b37f353d31ffb773af13232`. The zip passes its CRC test.
- Downloaded with `gh release download` (GitHub's own release asset), not a mirror.

## Files
| Saved as | From the zip | Bytes | sha256 |
|---|---|---|---|
| GeistMono-400.ttf | `geist-font/GeistMono/ttf/GeistMono-Regular.ttf` | 148,516 | `73abdbd4a4ec5fbe687fe01a6dd4e6113d8586cf70fa8b1649c954241db5a880` |
| GeistMono-700.ttf | `geist-font/GeistMono/ttf/GeistMono-Bold.ttf` | 150,492 | `0381234671fc047617773f1f26e6543cf39bf87045dccd6a91c7782251305b1b` |
| GeistMono-600.ttf | `geist-font/GeistMono/ttf/GeistMono-SemiBold.ttf` | 149,700 | `f061eca506048a12d272697e1f0d8e30a249d0b79a5f444ac542c8a69d4ca885` |
| OFL.txt (upstream, reference) | `geist-font/OFL.txt` | — | see file |

## Checks (parsed the font headers with a small script; no font library, nothing executed)
- Both start with the TrueType signature `00 01 00 00`.
- Family name (name ID 1): **Geist Mono** in both. Style (ID 2): Regular / Bold. Full names: "Geist Mono Regular", "Geist Mono Bold".
- OS/2 `usWeightClass`: **400** and **700**.
- Version string: `Version 1.900; ttfautohint`. Embedded copyright (name ID 0): "Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git)". Licence notice (ID 13): SIL OFL 1.1, https://openfontlicense.org.
- In the Slint file: import the two TTFs and use `font-family: "Geist Mono"` with `font-weight: 400` / `700`. Same family name as the bundled 600.

## Licence: what must travel with them
- SIL OFL 1.1, same as the bundled GeistMono-600 (see `tara-geist-mono-licence.md`). No Reserved Font Name is declared.
- Keep the copyright notice and the OFL text with the fonts. The repo already has `ui/fonts/OFL-GeistMono.txt` (copyright line "2024 ... (vercel/geist-font.git)"), which matches the notice embedded in these two files, and the installer copies `OFL-*.txt` to `{app}\licenses`. **No new OFL file is needed.**
- The upstream zip's root `OFL.txt` says "Copyright 2026 ... (vercel/geist-font)". Different year only. Keep the existing 2024 file (it matches what is inside the fonts); optionally keep the upstream copy next to these files as a reference.
- About and THIRD-PARTY already say "Geist Mono ... SIL OFL 1.1". No new line.

## Notes for Dev 1
- The repo's existing `GeistMono-600.ttf` is 150,472 B; upstream v1.10.0 SemiBold is 149,700 B, so the bundled 600 is from a different build (or a trimmed one). Weights from two builds may differ in metrics slightly. If the look needs consistent rendering, take 600 from v1.10.0 too (same zip) and record it here. I did not fetch it (not asked).
- Each weight adds about 150 KB to the exe. Do not quote sizes or "light" in public text.

## Added: GeistMono-600 from the same build (Manager request)
- `GeistMono-600.ttf` = upstream `GeistMono-SemiBold.ttf`, 149,700 B, sha256 `f061eca506048a12d272697e1f0d8e30a249d0b79a5f444ac542c8a69d4ca885`, same v1.10.0 zip (zip sha256 re-checked, unchanged). TrueType signature OK, `usWeightClass` 600, version 1.900.
- **Naming catch:** in this SemiBold file name ID 1 is "Geist Mono SemiBold" with style "Regular" (the old-style grouping), while the Regular and Bold files have ID 1 "Geist Mono". Modern font loaders group by the typographic family (ID 16) "Geist Mono", so `font-family: "Geist Mono"` with `font-weight: 600` should work, as it does today with the bundled 600. **Confirm on screen** that 400, 600 and 700 all render as distinct weights (not a synthetic bold). If 600 falls back, use family "Geist Mono SemiBold" for that one spot.
- Replacing the repo's current 600 (150,472 B, different build) with this file is Dev 1's call; re-check the timer digits still look right.
