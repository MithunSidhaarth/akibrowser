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
