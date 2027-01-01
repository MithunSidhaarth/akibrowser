# Geist Mono in a Tara binary: licence check

Written for: the Manager and Dev 2 (what ships, what the About line must say). Source-read only on `dev2/tara-rc3-layout`; not legal advice, and I did not run the exe.

## Answer
Geist Mono can ship in Tara under MIT + Slint Royalty-free 2.0. It is already bundled and already covered. A Terminal look that uses Geist Mono needs **no new licence entry**.

## Facts (from the repo, `dev2/tara-rc3-layout`)
- Font licence: SIL Open Font License 1.1. `ui/fonts/OFL-GeistMono.txt` starts "Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git)" and says it is OFL 1.1.
- It is already in the build: `ui/fonts/GeistMono-600.ttf`, imported at `ui/widgets.slint:23`, used at `widgets.slint:239` (fixed-width digits for the timer).
- It is already credited: `THIRD-PARTY-LICENSES.txt` lines 29-37 (Geist, Geist Mono, Bricolage Grotesque; no Reserved Font Name declared in the OFL copyright line), README "bundled fonts" line, and the About text in `ui/app.slint:1392` ("Bundled fonts — Geist, Geist Mono and Bricolage Grotesque — under the SIL Open Font License 1.1").
- The installer copies `ui\fonts\OFL-*.txt` and `THIRD-PARTY-LICENSES.txt` to `{app}\licenses` (`installer/tara.iss:83-88`).

## What OFL 1.1 requires (plain)
1. Keep the copyright notice and the licence text with the font when you redistribute it. Here: the OFL file ships in `{app}\licenses`, and the text is in THIRD-PARTY-LICENSES.txt.
2. Do not sell the font on its own. Bundling it inside an app is allowed.
3. Reserved Font Names: none declared, so no rename rule applies to a trimmed or instanced copy.
4. The font stays under OFL. It does not change Tara's MIT licence, and OFL does not conflict with Slint's licence.

## Gaps to know about
- **Low-Medium:** `tara.exe` on its own (no installer) carries the fonts inside the binary, but the OFL text does not travel with it. Fix without code: the release notes already link THIRD-PARTY-LICENSES.txt, and the About screen names the licence. Optional: add the OFL link to the About line or the release body ("Fonts: SIL OFL 1.1, texts in THIRD-PARTY-LICENSES.txt").
- **Low:** if the Terminal look adds a different mono font (not Geist Mono), it needs its own OFL file, a THIRD-PARTY entry and a name in the About line. A different weight of Geist Mono needs nothing new.
- **Low:** the installer README (`installer/README.md:96-120`) still mentions "Geist + Outfit added"; Outfit was dropped. Stale note, no user impact.

## Wording (no change needed)
About: keep "Bundled fonts — Geist, Geist Mono and Bricolage Grotesque — under the SIL Open Font License 1.1." Do not add a Terminal-look-specific line unless a new font file is added.
