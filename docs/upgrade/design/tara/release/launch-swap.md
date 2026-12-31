# Launch-day swap: exactly which files change

## When Dev 3's new `shots/real-rc2/lib-day.png` lands
I do (one carry, 3 files):
1. `v4/real/lib-day.webp` replaced (converted from the PNG, 1600x1000, about 40 KB).
2. `v4/index.html`: `data-real-strip="off"` becomes `"on"` on the `<html>` tag; update the comment above the strip.
3. `v4/README.md`: one line that the strip is on.
Then Dev 3 re-runs Lighthouse (mobile performance 90 or more) and the 390 / 1440 scrollWidth check.

## When the RC2 About screenshot lands
I do (2 files; 3 if the delta is large):
1. `v3/settings-about.html`: apply the token delta to the mock (spacing, row titles, badge contrast) and re-render `v3/shots-settings-about.png`.
2. `v3/slint-tokens.md`: append the delta to the "About and licences" section (append only).
3. (Optional) `release/releases-captions.md`: update the About caption to what the real shot shows.
The About shot is not added to the public site; the site shows no Settings screens.

## Neither shot needed
`release/releases-header.*` and `release/readme-banner.*` are already RC2 and carried. No change.

## Not changing at launch (do not touch)
Download block (`v4/download-block.html`, held), the held hand-off/DuckDuckGo wording (comment in `v4/index.html`), `og:image` full https URL (set by whoever hosts; see `launch-day-checklist.md`).
