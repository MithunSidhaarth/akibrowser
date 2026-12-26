# Aki site — v6 plan

Status: hero + footer are finished mocks; the other pages carry over from v5 until each is re-checked against the rules below.

## Copy rules (from the Manager, 2026-12-25)
- Every UI string must exist in the product. If it is not in `docs/aki-features.md` or the release notes, it does not go on the site.
- No "strict" wording. No MB figures (the old "~100 MB" is gone). No tracker counts.
- No "ad-free". Ad blocking is "on by default", with limits named on the Privacy page.
- Windows and Android only. No Mac/Linux promises. Download is labelled "preview"; no version or SHA.

## What changed from v5 (hero)
1. Removed "INSTALLER ~100 MB". Replaced with "AD BLOCKING ON BY DEFAULT" (matches the in-product line "Ad blocking is on").
2. Nav is real links (Features, Start pages, Privacy, About) plus a Download pill. Hover and keyboard focus (2px cyan ring) added.
3. "Now on Android" became "Aki for Android" (matches docs/aki-features.md §16).
4. Mobile: scroll cue hidden (it overlapped the lead). The nav keeps only Download.
5. Glass stays baked frost: no backdrop-filter or blur on the rotating slab.

## Footer
Four columns (brand, Product, Trust, Legal) and one dawn hairline. Carries the required credit ("Based on Zen Browser"), the independence line and the Firefox trademark line, and MPL 2.0.

## Still open
- Footer links "Source code", "License", "Third-party notices" need real URLs from the site devs.
- Download page: confirm the APK file names and the SmartScreen caveat.
- Hero 390 px: wide-tracked mono labels wrap to 3 lines; acceptable, review with the devs.
- Needs a real browser pass at 120 Hz for the pointer orbit; only static frames were checked here.
