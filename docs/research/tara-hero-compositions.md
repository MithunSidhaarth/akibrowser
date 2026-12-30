# Tara Almanac site: 12 hero compositions

Written for: the Designer (pick and mock) and Dev 3. Date: 2026-12-31. Research only. Branch `research/tara-release`.

Tags: **[V]** read today. **[D]** memory. **[I]** my proposal.

## 0. Read this first (honesty)

- I opened 12 Awwwards detail pages [V]. **None states its hero's type scale, single object or 5-second interaction.** The pages only give tags, element names and descriptions. So the 12 compositions below are **my design proposals [I]** inspired by print traditions. Where a verified site fits, I cite what its page actually says; I did not see any of these sites render.
- Verified references (Awwwards pages, all read 2026-12-31). Dates and awards are as displayed there:
  - Recto / Verso https://recto.bratiiev.com/ (nominee 26 Dec 2026): "the sheet turns over", elements "Lighter as a cursor", "Burning through the page", "The back of the sheet". Tags include Typography, WebGL, Three.js.
  - Junsan Law Firm: Legal Archive https://junsan.observerdesign.com/ (nominee 29 Dec 2026): "Pull a tab to open a case file", eight folders as navigation, folder preview on hover.
  - Route 66 Centennial https://www.expedia.com/route66/ (SOTD 29 Dec 2026): "editorial storytelling with interactive 3D maps"; elements: Loader Transition, Intro Sequence, Editorial Page, Pull Out.
  - Martian Mono https://martians-font.webflow.io/ (Honorable Mention Feb 2025): monospaced-font promo; elements: Typing animation, Cards animation, Menu animation.
  - Creative Reference Library https://crl-2026.webflow.io/ (SOTD 10 Nov 2026): elements: Footer letter Playground, List to carousel Transition, Intro Loader.
  - The Story of Brutalism https://storyofbrutalism.com/ (Honorable Mention Jan 2024): interactive longread.
  - Marjo Ballabani https://marjoballabani.me/ (nominee Nov 2025): "neo brutalism" resume with a Terminal version; tags CSS/HTML5/Javascript.
  - Andrés Briganti https://briganti.works (Honorable Mention May 2025): "brutally intentional", infinite scroll, page transitions.

## 1. Why the current hero is probably weak [I, from source only]

`tara/v2/index.html` hero contains: a halftone canvas, a circular stamp, a ticket, a meta strip, a 3-line headline, a lead paragraph, a flap search, an Alt+Space key pair and a ticker. That is **about 8 competing things** and **none is the product**: the visitor never sees a drawer under a window. I read the HTML only; I have not seen it rendered. Rule for the fix: **one hero object, one headline, one verb.**

## 2. The 12 compositions [I]

Each: **object**, **type**, **depth**, **5-second interaction**, **why it works**. All plain HTML/CSS/JS, reduced-motion fallback, no WebGL.

1. **Broadsheet front page.** Object: a newspaper front page with the real drawer as the lead photograph, under a masthead "THE TARA ALMANAC". Type: huge condensed headline (Anton-class), serif deck, 4-column body. Depth: paper sheets with a slight 1° misregistration. 5 s: cursor lifts a fold-corner revealing the desktop below. Works: print hierarchy teaches in one glance; the drawer image is the story.
2. **Window-throw desktop.** Object: a faux desktop; a big window (the headline) sits over the drawer. Type: one 2-line headline in the window title bar. Depth: window shadow vs the wallpaper layer. 5 s: drag the window away (auto-slides at 6 s). Works: it *is* the product (under your windows).
3. **Almanac table of contents.** Object: a ruled page of "entries" with dotted leaders (Layouts ........ 4). Type: one serif + tabular mono page numbers. Depth: none; purely typographic. 5 s: press a numeral key to jump. Works: calm, extremely light, very editorial.
4. **Field-guide plate.** Object: an illustrated specimen plate (the drawer drawn as a botanical-style figure with numbered callouts 1-6). Type: small caps captions, italic Latin-style labels. Depth: callout lines draw in. 5 s: hover a callout, the real feature name appears. Works: explains parts of the product like a plate, and gives a reason to look.
5. **Letterpress sheet.** Object: one sentence, debossed into cream paper. Type: single oversize word "Always." and a line under it. Depth: inset text-shadow, paper grain. 5 s: hold Space and the word "inks" in. Works: restraint; tactile; palette D.
6. **Boarding pass.** Object: a perforated ticket, the download card as the hero. Type: mono fields (FROM: Start menu / TO: Desktop). Depth: stub tears on scroll. 5 s: tear the stub. Works: stationery, small, memorable; doubles as the honest "no download yet" state (`№ 0001`).
7. **Halftone portrait of the product.** Object: a 1-colour halftone image of the drawer, dots coarsening toward the edges. Type: stencil-weight headline overprinting it. Depth: ink offset layer. 5 s: dots resolve to sharp as the cursor nears. Works: print texture without gradients. Cheap with a small canvas; give a static fallback image.
8. **Brutalist type wall.** Object: nothing but the words EVERY APP ALWAYS ON DISPLAY filling the viewport, one line cropped. Type: ultra-condensed, 18vw. Depth: none. 5 s: words shuffle to the real app names as you type (`vsc` → VS Code). Works: confident; the typing is the demo.
9. **Terminal/CRT front matter.** Object: a CRT window typing `cargo run --release`, then the drawer boots. Type: mono, amber. Depth: scanline bloom. 5 s: it types itself; press Enter to skip. Works: honest "build it yourself" story; fits palette B; pre-release friendly.
10. **Folio spread.** Object: an open book, left page = headline, right page = a live mini-drawer. Type: serif display + marginalia notes. Depth: page curl on the gutter. 5 s: turn the page to switch layout (Library / Shelves / Monolith / Ribbon). Works: the four layouts become four spreads.
11. **Pull-tab index (folder tabs).** Object: a stack of folders (Layouts, Icons, Sky, Search). Type: tab labels in condensed caps. Depth: stacked z-order. 5 s: pull a tab to open the matching demo. Works: a verified site (Junsan) uses folder tabs as navigation; this reuses that metaphor for four features. **Unusual navigation, not unusual content.**
12. **Almanac day-sheet (sky).** Object: a tear-off calendar leaf showing today's date and the sky phase for the visitor's own local hour (clock only). Type: giant date numeral, small "sunrise/sunset" style line in mono, labelled "Tara sky". Depth: leaf peels on scroll to reveal the desktop in that sky. 5 s: peel the leaf. Works: ties the Almanac name to the Sky feature; no network or location.

## 3. Best 6 for Tara (ranked) [I]

1. **#2 Window-throw desktop**: the only one that shows the *wallpaper-layer* idea.
2. **#1 Broadsheet front page** with the drawer as the lead photograph: gives the Almanac name its payoff.
3. **#12 Day-sheet**: smallest, most ownable, uses a real Tara feature.
4. **#8 Brutalist type wall** with live typing: cheapest, loudest, demo built in.
5. **#6 Boarding pass**: honest download state as the hero object.
6. **#11 Pull-tab index**: best navigation idea; pair with #2.

Combine rather than choose: hero = #2 (object) under a #8 headline; ticket (#6) moves to the finale. Remove the stamp, halftone canvas and ticker from the first screen.

## 4. Rules for every option

- One object, one headline, one verb. Everything else moves below the fold.
- LCP element is plain HTML/CSS; budget in `tara-awwards.md` §1.5.
- Demos labelled "Interactive illustration, not the app" (no download exists yet).
- No claims beyond the README: no "zero CPU", no "AI".
- Contrast per `tara-awwards.md` §3 (palette A ink on bone 14.78; red `#B52A18` 5.10).

## 5. Not verified

- Hero details of any listed site; I did not open or see the live sites.
- The rendered look of the current `tara/v2/index.html` hero.
- Browser support of the CSS used by #1, #7, #12 (clip-path, mix-blend-mode, View Transitions) **[D]**.
