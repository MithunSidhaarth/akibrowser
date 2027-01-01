# Post-release site delta (Tara 0.1.0 is live, pre-release) — READY TO APPLY

Release facts (from the Manager, verified after download): asset `TaraSetup.exe`; download URL `https://github.com/MithunSidhaarth/tara/releases/download/v0.1.0/TaraSetup.exe`; release page `https://github.com/MithunSidhaarth/tara/releases/tag/v0.1.0`. Site hosting and the final domain are still undecided: apply sections 1 to 4, 6 and 7 now; HOLD section 5 (canonical, og:url, absolute og:image).

For Dev 3, one pass over `v4/index.html` (+ `404.html` where noted), then rebuild, re-run layout and Lighthouse. Apply only when the release exists, the Reviewer has passed the exe, and the Manager says the release is live. The public build is RC3 (ce391b48), tag v0.1.0. Do not apply earlier. Do all of it in one commit so the site never says two things. Line numbers below were taken earlier and may have moved: find each string by its text.

## 1. Words "not ready to download" (every place, index.html unless noted)
| Where | Today | After release |
|---|---|---|
| meta description (line 2) and og:description (line 4) | "...Early version for Windows, not ready to download yet." | "...Early version for Windows. Download it from the releases page." |
| Nav pill, desktop (line 22) | "Early version · not ready to download" | "Early version · for Windows" |
| Nav pill, menu (line 25) | "Early version · not ready to download · for Windows" | "Early version · for Windows" |
| Hero fine print (line 33) | "Early version for Windows. Not ready to download yet." | "Early version for Windows." + a link "Download (pre-release, unsigned)" to the release page |
| Ticket top (line 115) | "Coming soon" / "For Windows" | "Pre-release" / "For Windows" |
| Ticket heading (line 116) | "Early version. Soon." | "Early version." (drop the "Soon.") |
| Ticket paragraph (line 117) | "...Not ready to download yet. When it is, you will find it here." | "Early version for Windows. Windows may warn about a new app it does not know yet." |
| Footer (line 127) | "Tara 0.1 · early version." | "Tara 0.1.0 · early version." |
| Footer licence (line 127) | "Licence: to be announced before release" | "Licence: MIT. Built with Slint (royalty-free licence)." CEO decision. Keep the existing "Built with Slint" credit link and the OFL fonts line; do not drop the Slint mention. |

## 2. Download block (from release/download-block.html, held until now)
- Put it in the ticket, above the two `<details>`. Button label: "Download pre-release (unsigned)", link = `https://github.com/MithunSidhaarth/tara/releases/download/v0.1.0/TaraSetup.exe` (one constant in site.js or one variable, used by the hero link and the ticket button). Remove `aria-disabled`.
- Only the exact asset name the release has. If the release has a portable zip instead, label it that way.
- Tap target at least 44 px on phones (the mobile block at the end of scenes.css already covers `.btn`-style links; check the new link).

## 3. SHA-256 box
- Published values (Manager, from SHA256SUMS.txt, verified after download):
  - `TaraSetup.exe` 4e0628e0c908f7d53d3d181c98012e101066621ab597cfe0e5790eb7ddb440f9
  - `tara.exe` 4ed4cf1d56673645634a80dbc0c5d097940de88af801850d34aa1fd08939661c
  Dev 3: open the release's SHA256SUMS.txt yourself and compare every character with the values above before shipping; show the TaraSetup.exe value in the box (the button downloads the installer). Mention tara.exe only if the release page lists it as a download.
- In "Check your download": replace "It will appear when the first build is published." with the real 64-hex value from the release's `SHA256SUMS.txt`, copied by hand, never retyped from memory.
- Copy button enabled; works with keyboard; test that the clipboard text equals the displayed value.
- Keep the plain line: "Windows may warn about a new app it does not know yet." and the `Get-FileHash` how-to (three calm lines). Do not say the warning is safe or unsafe.

## 4. Links
- "Source on GitHub" stays. Add "All releases" next to it, pointing to the repo's releases page.
- The hero link and ticket button go to the same release URL (one constant, so they cannot drift).

## 5. Head tags (HOLD: needs the final hosted address, still undecided)
- `og:image` and `twitter:image`: change `icons/og-image.png` to the full https URL on the final domain. Add `og:url` and `<link rel="canonical">` with the same domain.
- Check with a link preview (paste the URL in a chat or a social card validator) that the 1200x630 card shows.
- 404.html: same canonical is not needed (noindex); only confirm the host serves it for unknown paths.

## 6. Things that do NOT change
- No Windows 10 or 11 claim, no speed or memory figures, no "free", "safe", "never", "always".
- The held hand-off/DuckDuckGo and Start-with-Windows sentences go in only if the Reviewer confirmed them on the exe and the Manager releases them; they are separate from this pass.
- Screenshots: the site strip and the Releases images are the RC2 library shots. RC3 changed the panel and About layout only, so they stay unless Dev 3 sees a visible difference in the library screen; if so, re-shoot before changing captions.
- The panel and About shots on the Releases page wait for the RC3 shots and the captions in releases-captions.md (About is HOLD until it is checked against RC3).

## 7. After the pass
- `robots.txt` present (SEO), and not blocking the page.
- sync strips HTML comments; grep the output for `<!--`, "not ready to download", "Coming soon", "to be announced".
- Layout: scrollWidth equals clientWidth at 390/768/1280/1440/1920/2560/3440 and 404.
- Lighthouse mobile on a quiet host (performance 90 or more, accessibility 100). Tap targets 44 px on the new link and Copy.
- Open the live URL once on a real phone and click the download link end to end; check the downloaded file's SHA-256 against the box.
