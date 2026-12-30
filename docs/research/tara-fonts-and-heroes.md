# Tara: font shortlist check + hero references

Written for: the Master designer and the Manager. Date: 2026-12-31. Branch `research/tara-release`. Research only.
Tags: **[V]** read today (source named). **[D]** memory. **unverified** = not confirmed.

## 1. Fonts (Slint needs static TTF/OTF; variable and woff2 cannot be used)

**Biggest finding [V]:** `google/fonts` (ofl/) ships **variable-only** files for Geist, Geist Mono, Inter, IBM Plex Sans, Instrument Sans, Bricolage Grotesque, Archivo, Archivo Narrow and Big Shoulders Display. Static TTFs must come from each project's **upstream release**, whose files and byte sizes I did **not** verify. Only Anton and Bebas Neue are static in google/fonts.

Sizes seen [V, GitHub API on google/fonts]:

| Family | Licence | Static in google/fonts? | Size seen | Indic | Note |
|---|---|---|---|---|---|
| Geist / Geist Mono | OFL (Copyright 2024 The Geist Project Authors) | No (variable 169 KB / 172 KB) | n/a | None listed (Latin, Latin-ext, Cyrillic, Vietnamese) | **Tara already ships static Geist-400/500/600 at ~90 KB each** [V `ui/fonts`], so a static source exists; record where it came from. |
| Inter | OFL | No (variable 877 KB) | n/a | none (Latin/Greek/Cyrillic) | Large if you ship several weights; not in Tara today. |
| IBM Plex Sans | OFL (Copyright 2019 IBM Corp.) | No (variable 537 KB) | n/a | none | Upstream IBM repo has static files **[D]**. |
| Instrument Sans | OFL | No (variable 194 KB) | n/a | Latin only | static upstream **[D]**. |
| Bricolage Grotesque | OFL | No (variable 408 KB; opsz/wdth/wght) | n/a | Latin, Vietnamese | Condensed look comes from the width axis, which static files lose: **static instances are needed** (unverified). |
| Space Grotesk | OFL | METADATA names static files upstream, not in listing | not seen | Latin | |
| JetBrains Mono | OFL | METADATA names static files upstream, not in listing | not seen | Cyrillic/Greek | monospace, so tabular digits by nature. |
| **Anton** | OFL | **Yes**, Anton-Regular.ttf | **170,812 B** | Latin | single weight, heavy condensed display. |
| **Bebas Neue** | OFL | **Yes**, BebasNeue-Regular.ttf | **61,400 B** | Latin | single weight; caps-only look **[D]**. |
| Archivo Narrow | OFL | No (variable 93 KB, wght 400-700) | n/a | Latin | static upstream **[D]**. |
| Archivo (wdth 62-125) | OFL | No (variable 659 KB) | n/a | Latin | no separate "Condensed" family. |
| Big Shoulders Display | OFL | No (variable 220 KB) | n/a | Latin | `Text` variant: ofl path 404, not found. |

**Existing Tara files [V]:** Geist 400/500/600 = 90,344 + 90,372 + 90,432 B, Outfit 300/400 = 55,156 + 55,200 B. Total ~381 KB.

**Condensed bold display, recommended:** **Anton** (170 KB, static, OFL, strong poster numerals) or **Bebas Neue** (61 KB). Both are single-weight Latin and need no variable support, so both fit the 1.5 MB budget with Geist and a mono. Digit shapes for rank numerals: **not checked**; render "01 02 03" in each before choosing.

**Tabular figures:** Slint's Text has `letter-spacing` and `font-weight` but **no `font-features`** [V docs.slint.dev Text page, earlier sprint]. So `tnum` cannot be switched on. Use a monospace face for changing numbers (Geist Mono, JetBrains Mono) or verify the chosen sans has tabular default digits. Not stated on any page I read.

**Indic (Devanagari, Kannada, Tamil, Telugu):** none of the shortlisted families list those scripts in google/fonts subsets [V METADATA]. **Nirmala UI** is documented by Microsoft as supplied by Windows 11, 10, 8.1, 8 and 7, with script tags Deva, Knda, Taml and Telu [V learn.microsoft.com/en-us/typography/font-list/nirmala-ui]. So Windows has the glyphs. **Unverified and the real risk:** whether Slint's Skia text path **falls back to a system font** for glyphs missing from the embedded font. Test with an app named in Kannada (e.g. "ಕ್ಯಾಲ್ಕುಲೇಟರ್") in a build; if it shows tofu, Tara needs to name Nirmala UI explicitly in `font-family` fallback or embed Noto Sans (size cost).

**Next step to close this:** download the static TTFs from each upstream release, record exact file names and sizes, run `fc-scan`/fonttools for glyph coverage and digit width, and ship each OFL.txt. Not done.

## 2. Hero references

**Honest limit:** the listing pages show name, studio and award only. I verified by reading the Awwwards page text for 5 sites; **none** of them confirms a halftone, ASCII, old-OS or red-accent treatment. I did not open the live sites. The Designer must look at them before taking anything.

Verified: page read.
1. **The Fold** (OFF+BRAND), https://thefold.news , page https://www.awwwards.com/sites/the-fold , Nominee 5 Dec 2026. Text: "A newspaper about the words the web took from print: fold, web, markup, leading, cut and paste." Tags include Newspaper, WebGL, Three.js, Astro. Best fit for the broadsheet idea.
2. **Hearst Exhibit 2026** (OSMOS), https://www.hollywoodexhibit2026.com , page https://www.awwwards.com/sites/hearst-exhibit-2026 , SOTD 2 Aug 2026. Palette stated as #252525 and #E3E3E3; element "Paper Curl WebGL Interaction"; GSAP + WebGL.
3. **Ai in Design Report 2026** (++hellohello), https://stateofaidesign.com/ , page https://www.awwwards.com/sites/ai-in-design-report-2026 , SOTD 26 Aug 2026. "A research report transformed into an editorial digital experience." Tagged "Colorful", so mono only if it matches.
4. **White Desert** (Malvah), https://white-desert.com/ , SOTD 11 Sep 2026. Two-colour palette #1F2A44 and #E9E7E1; weak fit (navy, not mono).
5. **Red Blue Yellow Black Again** (Digital Da Vincis), https://davincis.digital/rbyba , Honorable Mention 20 Mar 2026. Inspired by Rodchenko photographs; colour use unconfirmed.

Unverified: from listing only: SYBIOSME https://sybiosme.com/en (HM Oct 2026, halftone listing); Pear https://pear.no/ (HM Aug 2026, halftone listing); Neutomni https://neutomni.com/ (SOTD Oct 2026, retro listing); aino.agency https://aino.agency (SOTD May 2026, ascii listing); Bohdan Ratiiev https://www.bratiiev.com/ (HM Nov 2026, ascii listing); Deep White Gallery https://www.deepwhite-gallery.com/ (HM Aug 2026, black-and-white listing); SavoirFaire https://www.savoirfaire.nyc/ (SOTD 2024, editorial listing).

**Best 6 to look at first (my pick, by fit to "broadsheet / print / mono + one accent"):** The Fold, Hearst Exhibit, then the halftone/ascii listings Pear, SYBIOSME, aino.agency, Bohdan Ratiiev. Only the first two have any page text support.

**What to borrow regardless of source [I]:** a hero that is a *printed object* (folded sheet, masthead, dateline, column rules) with one product image set into it; type does the heavy lifting; the red accent used only on the one thing that should be clicked. This matches the team brief's anti-slop rubric.

## 3. Font decision (added 2026-12-31)

Downloaded each TTF to a temp dir, recorded sizes, checked with fontTools, deleted the temp dir. Sources are raw GitHub files [V].

| Role | Pick | Static file | Bytes | Licence file |
|---|---|---|---|---|
| UI sans | **Geist** (Regular/Medium/SemiBold) | already in `ui/fonts`: 90,344 / 90,372 / 90,432. Upstream `vercel/geist-font/fonts/Geist/ttf/Geist-Regular.ttf` is 126,048 B (so Tara's copy is a trimmed build; same 975 glyphs and digit widths; record its origin) | ~271 KB for 3 | `vercel/geist-font/LICENSE.txt` (4,368 B) |
| Condensed display | **Anton** | `google/fonts/ofl/anton/Anton-Regular.ttf` | 170,812 | `google/fonts/ofl/anton/OFL.txt` (4,484 B) |
| Small mono | **Geist Mono** Regular | `vercel/geist-font/fonts/GeistMono/ttf/GeistMono-Regular.ttf` | 149,284 | same repo LICENSE.txt |
| (alternative mono) | JetBrains Mono | `JetBrains/JetBrainsMono/fonts/ttf/JetBrainsMono-Regular.ttf` / `-Bold` | 270,224 / 274,096 | `JetBrains/JetBrainsMono/OFL.txt` (4,399 B) |

Payload for Geist x3 + Anton + Geist Mono: about 0.59 MB (under the 1.5 MB cap). Drop Outfit (110 KB) if unused. Geist Mono Medium/Bold sizes not fetched.

**Digit facts [V, fontTools]:** Geist digit advance widths are **proportional** (384 to 663 of 1000); it has a `tnum` feature but Slint cannot enable it. Geist Mono and JetBrains Mono digits are all 600 (tabular). Anton's digits use two widths (677 and 1012 of 2048): near-tabular, one digit differs; check which before using it for a counting rank. **Rule: anything that changes (clock, timers, counts) uses the mono face.**

**Coverage [V, fontTools]:** none of Geist, Geist Mono, JetBrains Mono, Anton has Kannada (U+0C95), Devanagari (U+0915), Tamil (U+0B95) or Telugu (U+0C15).

**Indic fallback, from Slint v1.19.1 source:**
- Slint uses **fontique/parley** for font selection; Skia only rasterises (`internal/renderers/skia/font_cache.rs`).
- The family list is the requested family plus `FALLBACK_FAMILIES = [SystemUi, SansSerif]` (`internal/common/sharedfontique.rs`; `FontRequest::query_fontique` in `internal/core/graphics.rs`), and parley does per-character fallback. Imported fonts are registered into the same collection as system fonts.
- **Not verified:** whether fontique's Windows backend picks Nirmala UI for Kannada, Devanagari, Tamil or Telugu. (`fontique/src/fallback.rs` and `backend/*` were not read.) SystemUi on Windows is Segoe UI, which has no Indic scripts **[D]**, so the outcome hinges on that per-script fallback.
- **So the question stays open until a build test** with a Kannada app name. If it shows tofu: name "Nirmala UI" in the `font-family` fallback or embed a Noto Indic face (size cost, not measured). The Slint docs say system fonts are "automatically picked up" (`docs/astro/src/content/docs/guide/development/fonts.mdx`).
- Slint 1.19.1 has no `register_font_from_path`; fonts come from `.slint` `import` or the unstable `fontique_012` API.

## 4. Three hero references (added 2026-12-31; text read from the live pages, no screenshots)

Only page text was readable (the fetch returned extracted text, not CSS), so **no colours or CSS are verified**.
1. **The Fold** (https://thefold.news): server-rendered; masthead "The Fold", dateline "Thursday 10 December 2026 / First edition", hero "Papers go on sale folded, and editors notice what shows". The page copy says its faces are Pavilion (masthead), Atelier Fleur (headlines), Newsreader (text), Britti Sans (small print) (claimed in text, not checked in CSS); it mentions halftone and a dark "Night edition". The strongest fit: a real printed-paper hero built with type. Look at it yourself.
2. **storyofbrutalism.com** (Awwwards listing: Honorable Mention, 15 Jan 2024): **unverified**, listing only.
3. **dazed100.dazed.me** (Dazed MENA 100, seen on an Awwwards listing with no award shown): **unverified**, listing only.
Dropped after reading: **Pear** (pear.no; an SEO agency page, no editorial treatment in its text) and **Hearst Exhibit** (the live page is almost empty text, so nothing to verify).

### 4a. The Fold: CSS verified (2026-12-31)

Fetched the page HTML directly (179,918 bytes) and read its inline CSS (107,573 bytes); no screenshots were taken. `<title>`: "The Fold. Every story true. None of it new."
- **Palette (CSS custom properties):** paper `#eeeae3`, paper shade `#e1dcd3`, newsprint `#ceccc6`, ink `#2d2926`, soft ink `#58544e`, rule `#92908b`; process inks cyan `#2295b7`, magenta `#c45f86`, yellow `#d4c14f` (with darker "ink" variants `#1e617d`, `#903d58`); `--overprint: multiply`. So it is a **printed CMYK overprint look on warm paper**, not mono with one red accent. What to borrow: warm paper + dark warm ink + multiply-blended spot colours, not its palette.
- **Fonts (named in CSS):** Pavilion (masthead), Atelier Fleur (headlines), Newsreader Variable (text; self-hosted woff2 variable), Britti Sans (small print), IBM Plex Mono (mono). Licences of Pavilion, Atelier Fleur and Britti Sans **not checked**; do not copy them without checking. Newsreader is OFL **[D]**.
- **Vertical rhythm:** a `--line: 1.375rem` baseline unit.
- Still unseen: the actual layout, halftone rendering and motion (needs a real browser).
Keep The Fold as a reference for **overprint on paper and baseline-grid editorial structure**, not for colour. For the CEO's mono-plus-one-red taste, the same technique works with ink `#2d2926`, paper `#eeeae3` and a single `multiply` red.
