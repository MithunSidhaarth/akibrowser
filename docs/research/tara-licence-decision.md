# Tara: licence decision memo

Written for: the CEO (decision), then Dev 2 (installer) and the Designer (site/README lines). Date: 2026-12-31. Branch `research/tara-release`.
Not legal advice. Tags: **[V]** read in a source file today (path given). **[D]** memory. **unverified** = not checked.

Paths: `REG` = `C:\Users\Mithun Sidhaarth AM\.cargo\registry\src\index.crates.io-1949cf8c6b5b557f\`. Tara tree analysed: `C:\Users\Mithun Sidhaarth AM\work\tara-dev1` at `b6fc684` (read only), `LICENSE` = MIT, "Copyright (c) 2026 Mithun Sidhaarth A M" [V].

## 0. Answer first

**Recommend B: keep Tara MIT and use Slint under its Royalty-free licence.** Obligations are small and verifiable: show Slint credit once (About screen widget **or** badge on a public page), do not expose Slint's APIs, keep Slint's notices. No registration, fee or account appears anywhere in the licence text [V].

Why: it keeps your code MIT (simple for juniors and contributors), avoids copyleft on the binary, and costs one About screen plus one badge. **Switch to A (GPL-3.0-only) only if** SignPath (free code signing) refuses a project that uses Slint's Royalty-free licence; you are the sole copyright holder today, so you can relicense later. **Avoid C**: paid seats and audit rights [V].

## 1. What Slint 1.19.1 actually says [V]

`REG\slint-1.19.1\Cargo.toml` line 42: `license = "GPL-3.0-only OR LicenseRef-Slint-Royalty-free-2.0 OR LicenseRef-Slint-Software-3.0"`. All 13 `slint*`/`i-slint-*` crates in Tara's Windows build carry this same expression. Licence texts: `REG\slint-1.19.1\LICENSES\` (`GPL-3.0-only.txt`, `LicenseRef-Slint-Royalty-free-2.0.md` 3,620 B, `LicenseRef-Slint-Software-3.0.md` 9,187 B). `REG\slint-1.19.1\README.md` line 66: the Royalty-free option "only asks you to credit Slint, with the `AboutSlint` widget or the Slint badge on your website."

**You choose one of the three; the choice applies to the Slint part of what you distribute.**

### Royalty-free Desktop/Mobile/Web Applications License 2.0, exact obligations

- **Grant (s.1):** world-wide, royalty-free, non-exclusive right to use, modify and distribute Slint "as part of a Desktop, Mobile, or Web Application". Tara is a Desktop Application.
- **Attribution (s.2), do **either**:**
  - (a) show the `AboutSlint` widget "in an 'About' screen or dialog that is accessible from the top level menu of the Application"; if there is no About screen, in the Splash Screen; **or**
  - (b) show the Slint attribution badge "on a public webpage, preferably where the binaries of your Application can be downloaded from, in such a way that it can be easily found by any visitor". Badge file: `github.com/slint-ui/slint/tree/master/logo/MadeWithSlint-logo-whitebg.png`.
  - `AboutSlint` exists in Slint's std-widgets (`REG\i-slint-compiler-1.19.1\widgets\common\about-slint.slint`).
- **Limitations (s.3):** may not distribute Slint alone; **no embedded systems**; **no distributing an Application that exposes Slint's APIs**; may not remove or alter licence notices in Slint's source. Tara does none of these.
- **Registration, account, fee, telemetry, report-back to SixtyFPS:** **none stated** in the text.
- **Warranty (s.4):** as-is.

### GPL-3.0-only
Free, any platform. The combined work you distribute (Tara binary with Slint) must be offered under GPL-3.0; Tara's own files may stay MIT in the repo but the shipped binary is a GPL work [Slint FAQ, read earlier via fetch; the licence text is in `LICENSES\GPL-3.0-only.txt`]. You must give recipients the corresponding source.

### Slint Software License 3.0.5 (commercial)
Grant conditional on buying "a Paid License Plan" with a seat for each developer, plus audit rights (s.2(a), s.4) [V `LicenseRef-Slint-Software-3.0.md`]. Not suitable for a student project.

## 2. Options

| | **A) Relicense Tara GPL-3.0-only** | **B) Keep MIT, Slint Royalty-free (recommended)** | **C) Commercial** |
|---|---|---|---|
| Slint obligation | Offer Tara's source under GPL-3.0 with each binary; GPL notices | Credit Slint (About widget **or** website badge); keep notices; no API exposure | Pay per-developer seat; audit rights |
| Tara's own licence | GPL-3.0-only (change `LICENSE`, `Cargo.toml`) | MIT (as now) | any |
| Effect on contributors and forks | Any fork must also be GPL | Forks may stay MIT but must satisfy Slint's own licence themselves | n/a |
| Installer (Dev 2) | Licence page = GPL-3.0 text; ship `THIRD-PARTY-NOTICES.html`; link to source | Licence page = MIT text; notices include Slint's Royalty-free 2.0 notice and the third-party list | whatever the plan requires |
| README licence line | "Tara is licensed under GPL-3.0." | "Tara is MIT. It uses the Slint toolkit under the Slint Royalty-free licence." | n/a |
| Site footer | No Slint badge needed | `Built with Slint` + the **badge** near the future download link (see below) | n/a |
| App | Optional About screen | **About screen with `AboutSlint`** reachable from the TARA menu (belt and braces with the badge) | n/a |
| Code signing (SignPath) | Fits an OSI-licensed project **[SignPath terms read 2026-12-31: OSI licence "for all components", no "proprietary, non open-source component"; GPL fits]** | **Probably does not fit**: the Royalty-free licence is not OSI-approved, and SignPath's terms say "all components" must be OSI-licensed; not stated for a toolkit, so ask them **[see SignPath note]** | n/a |
| Work | change 2 files + notices | add About screen + badge | purchase |

Site licence line for B: *"Tara is MIT-licensed. Built with Slint (Royalty-free licence)."* with the official badge image. For A: *"Tara is licensed under the GNU GPL v3."*

## 3. How the other dependencies interact [V]

`cargo metadata --offline --filter-platform x86_64-pc-windows-msvc` on the Tara tree: **330 packages**, expressions by count:
- 165 `MIT OR Apache-2.0`, 42 `MIT`, 30 `Apache-2.0 OR MIT`, 27 `Unicode-3.0` (ICU/`zerovec` family), 11 `Apache-2.0`, 13 Slint triple (above), plus small numbers of `Zlib`, `BSD-2/3-Clause`, `ISC`, `Unlicense OR MIT`, `0BSD`, `CC0-1.0 OR Apache-2.0` (`imgref`), `BSL-1.0` (`clipboard-win`, `error-code`).
- **No** GPL/LGPL/AGPL/MPL/EPL crate other than Slint's own triple. **No** crate with a missing licence field.
- `windows` 0.58 and 0.62, `winit`, `wgpu`, `serde`, `chrono`, `image`: dual MIT/Apache-2.0 per the counts above (per-crate expression in the metadata; I did not print each).
- **Compatibility (from memory, **[D]**):** MIT, BSD, ISC, Zlib, Unicode-3.0, CC0, BSL-1.0 and Apache-2.0 are all compatible with GPL-3.0 (Apache-2.0 only with v3). So **A is not blocked by any dependency**, and **B is not blocked either**.
- **Obligation for every option:** reproduce each crate's copyright and licence notice (MIT/BSD/Apache/Unicode/BSL-1.0 require it). Generate with `cargo about` and ship `THIRD-PARTY-NOTICES.html` (not run; installed nowhere here).
- **Skia:** the Skia C++ code reaches the binary through prebuilt binaries fetched by `skia-bindings`, BSD-3-Clause **[D, unverified here]**; add its notice.
- **Fonts:** Geist, Geist Mono and Anton are SIL OFL 1.1 (from the font repos; texts in `tara-fonts-and-heroes.md` §3). OFL fonts may be bundled in an MIT or GPL app; ship each OFL.txt, don't sell the fonts alone, respect reserved names **[D]**.
- **Site libraries:** anime.js and three.js are MIT; GSAP "no charge" licence needs its own line if used (see `tara-site-copy.md`).

## 4. Actions by option

**If B (recommended):** (1) `LICENSE` stays MIT. (2) Dev 1 adds an About screen (version, MIT, `AboutSlint`, link to third-party notices) reachable from the TARA menu. (3) Designer adds the Slint badge image to the site's Get/footer area and the line above. (4) Dev 2: add `THIRD-PARTY-NOTICES.html` and the OFL files to the installer payload. (5) Keep a note to ask SignPath whether a Royalty-free Slint dependency is acceptable.

**If A:** replace `LICENSE` with GPL-3.0 (owner relicenses; no one else has contributed [unverified: check `git shortlog`]); set `license = "GPL-3.0-only"` in `Cargo.toml`; installer shows GPL text and source link; README and site line as above; drop the badge requirement.

## 5. Unverified

- Slint's current website terms (`slint.dev/pricing`) and whether SixtyFPS's wording differs from the bundled 1.19.1 texts; I read only the bundled files.
- Whether publishing Tara's MIT source alongside the Royalty-free binaries has any catch beyond s.3; the text does not restrict it, and the Slint FAQ said the licence doesn't restrict how you license your application (read earlier via a fetch agent).
- SignPath's acceptance of Royalty-free Slint.
- The Skia BSD-3 notice path and each crate's exact notice text.
- Any legal interpretation: ask a lawyer or the faculty advisor before relying on this.

## SignPath note (read 2026-12-31, answers the open question)
Source: https://signpath.org/terms (HTTP 200; page headed "Code of conduct", banner says it is a draft). Conditions for free OSS signing, quoted briefly:
- "The project must use an OSI-approved Open Source license without commercial dual-licensing for all components."
- "The project may not contain any proprietary, non open-source component" (System Libraries excepted; unsigned upstream OSS binaries may be included).
- "Your team must be the maintainers of all source code files and build scripts."
- It also asks for a project that is actively maintained, already released, with a "Code signing policy" page and the line "Free code signing provided by SignPath.io, certificate by SignPath Foundation". "We're under no obligation to accept your project."

**What it means for Tara:** the rule is about the project's components, not only its own licence. The text does **not** say how a non-OSI "Royalty-free" toolkit is treated, so the answer is not settled by the page. My reading: Slint under Royalty-free is a non-OSI component linked into the signed binary, so option B **probably fails**; option A (GPL-3.0) is OSI and fits. `https://about.signpath.io/product/open-source` failed to load and is unread.
**To settle it:** ask SignPath by email before choosing (CEO action; the question is "may a Rust app that uses Slint under its Royalty-free 2.0 licence qualify?"). Until they answer, signing is not available under B. If signing matters more than an MIT binary, choose A.
