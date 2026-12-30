# Tara site: anime.js and three.js licences and sizes (from the npm packages)

Written for: the Designer and Dev 3 (site assembly). Date: 2026-12-31. Branch `research/tara-release`.
Method: `npm view` and `npm pack` of each package into a temp dir, read `package.json` and the licence file, measured file sizes with `stat`/`gzip`, deleted the temp dir. **[V]** = measured today.

**PINNED for the site (exact versions verified for licence and size): `animejs@5.1.0`, `three@0.188.0`.** Use exact versions in `package.json` (no `^`). The 400 KB cap is **gzip, measured on the shipped files** (Manager, 2026-12-31). The tree-shaken three.js size is **unmeasured**: if the final lazy chunk exceeds the cap, ship the static PNG instead.

| Package | Version checked | Licence | Licence file | Copyright line |
|---|---|---|---|---|
| animejs | 5.1.0 (npm latest today) | **MIT** (`package.json` "license": "MIT") | `LICENSE.md` in the tarball | Copyright (c) 2025 Julian Garnier |
| three | 0.188.0 (npm latest today) | **MIT** | `LICENSE` in the tarball | Copyright 2010-2026 three.js authors |

Verbatim texts are in `docs/research/tara-notices/THIRD-PARTY-NOTICES-draft.txt` §5. Vendor both files next to the scripts (`LICENSE`), keep the copyright line, and list them in the site footer (already in `tara-site-copy.md`).

**Version caveat:** Cue's site pins `animejs ^4.5.0` and `three ^0.186.1` (`cue-site/package.json` [V]). I checked **5.1.0** and **0.188.0**. If Tara's site pins older versions, re-check those tarballs (licence is almost certainly unchanged, but not verified for them). anime.js 5.x vs 4.x may have API differences: pin one version and test.

## Size reality for the "<= 400 KB JS for three + hero" budget [V]

| File (npm tarball) | Raw | gzip |
|---|---|---|
| `animejs/dist/bundles/anime.esm.min.js` | 131,138 B | 45,607 B |
| `three/build/three.module.js` | 675,006 B | 134,644 B |
| `three/build/three.core.js` | 1,500,994 B | 298,249 B |

- Three 0.188.0 ships **no `.min.js` build**; `three.module.js` imports `three.core.js`. Raw, the two files total about 2.18 MB; gzipped about 433 KB, **over the 400 KB cap before any hero code**, and anime.js adds 46 KB gzip.
- To meet the cap, **bundle with tree-shaking and minify** (for example esbuild: import only the geometry, material, light and renderer classes the object needs). Expect a large cut; the achieved size is **unmeasured**. Check the final lazy chunk with `gzip -c`.
- Decide whether the cap means raw or gzipped bytes. I measured both above.
- The three.js hero must still lazy-load only on the hero and fall back to a static PNG (team brief).
- Not checked: whether the tarballs' source maps or `examples/` are excluded; vendor only the built file you import.
