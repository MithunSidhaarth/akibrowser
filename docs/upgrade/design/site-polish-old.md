# akibrowser.tech: polish pass on the OLD look

Written for: Dev 3 (site). One day of work. **No redesign.** Keep the current layout, colours, type and components. This spec only fixes clarity, flow and consistency.

**What I could and could not check.** The site repo (`aki-website`) is not in my clone, and I have not seen the live site. This list is written against my earlier site mockups (`site/hero.html`, `features.html`, `download.html`, `site.css`), which the old look was built from. Every item below has a "check on the live site" step. If the live site already does it, skip it.
**Rules.** Only real screenshots (the smoke harness captures from a CI build). No mockup art presented as the product. Every string must exist in the product or in `docs/upgrade/release-notes-v2.0.md`. No version number or size until the release publishes it.

## 1. Hero clarity (highest impact)
1. One sentence that says what Aki is, above the buttons. Use: "A browser that blocks ads and trackers, rests idle tabs and opens to a calm start page." (all three are shipped: uBlock Origin, Sleep Saver, Quiet start page).
2. One primary button, "Download for Windows". The second button is a text link, "Android: not yet" (not a second filled button; Android is not available in preview 1).
3. Under the buttons one quiet line: "Preview build" . No MB figure, no tracker count, no "strict".
4. Product image: a real screenshot of the Quiet start page and sidebar from the build (light). If none is ready, leave the old image out rather than use a mockup.
Check: first screen at 1440x900 and 390x844 shows heading, sentence and the button without scrolling.

## 2. Download page flow
Order top to bottom, nothing else in between:
1. Heading "Aki 2.0 preview 1" (asset: `Aki-Setup-2.0.0-win64.exe`, as the Manager confirmed).
2. **Download installer** button. Under it: file name and size, shown only once the release publishes them. Until then show no size line at all (no placeholder text on a live page).
3. **Unsigned note**, amber, directly under the button: "The installer is not code-signed. Windows SmartScreen may warn you. Choose More info, then Run anyway."
4. **SHA-256** box with a Copy button, and the PowerShell line `Get-FileHash .\Aki-Setup-2.0.0-win64.exe -Algorithm SHA256`.
5. **Update line**: "Aki does not update itself yet. Download new builds from this page." (true while the update URL is a placeholder; remove when updates work).
6. Android card: disabled, tagged "Not yet". No APK link.
Check: the button, the unsigned note and the checksum are all visible on a 1366x768 laptop without scrolling past them.

## 3. Mobile nav
- Below 860 px: logo left, a single "Download" pill right, and a menu button (44x44 px tap target) that opens a simple full-width list: Features, Start pages, Privacy, About. No animation beyond a 140 ms opacity fade; no blur.
- Links must be real `<a>` elements, keyboard focus ring 2 px `#59d0ff`, offset 3 px.
- Check: tab through the header on desktop; open and close the menu at 390 px; nothing is clipped at 320 px.

## 4. Spacing and type consistency
- Spacing scale only: 4, 8, 12, 16, 24, 32, 48, 64. Section gap 64 on desktop, 48 on mobile. Card padding 24, gap 16.
- Type scale: body 17, lead 18, card meta 13, mono labels 11 with .2em tracking. Headings keep the old weights. One line-height for body (1.6).
- Mono labels: maximum two lines on mobile. Wide-tracked labels wrapped to three lines in my hero mock at 390 px; cut the label text rather than shrink the tracking.
- Buttons: one height (48), one radius per style (pill for primary).
- Check: grep the CSS for padding and margin values outside the scale and fix the outliers. Do not touch component structure.

## 5. Contrast (measured)
| Pair | Ratio | Verdict |
|---|---|---|
| Muted text `#8c82a0` on `#07050c` | 5.61 | passes AA, keep |
| Card meta `#9a92a8` on card `#1a1424` | 6.03 | passes |
| Dim text `#c3b8d4` on `#07050c` | 10.74 | passes |
| Button text `#1a1020` on coral `#ff9e7a` | 9.15 | passes |
| Button text `#1a1020` on violet `#9b7bff` | 5.86 | passes |
| Amber warning `#ffc879` on card | 11.79 | passes |
- Anything below 4.5:1 for body text fails. The old site's own values may differ from my mock; run the same check on the live CSS. Text over the glowing background needs a check at the brightest point (the pink bloom), not on the page colour.
- Focus rings visible on every link and button. Respect `prefers-reduced-motion`.

## 6. Ship order (a day)
1. Download page flow (2). 2. Hero sentence and buttons (1). 3. Mobile nav (3). 4. Spacing sweep (4). 5. Contrast and focus check (5). 6. Swap in real screenshots when the smoke harness has them.

## Not in this pass
A redesign, new pages, animation work, new claims. The footer needs real URLs for source, licence and notices (from the v6 footer mock).
