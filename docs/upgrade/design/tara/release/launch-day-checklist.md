# Tara site: launch-day visual checklist (one page)

Tick each box on the hosted URL, not on file://. Desktop 1440 and phone 390 unless noted.

## Before anything
- [ ] Hosted URL loads over https, no console errors, no mixed-content warnings.
- [ ] Fonts load (headline is condensed bold, not a system font). Licence line says SIL OFL.
- [ ] Held wording is in only if the Reviewer confirmed it on the RC2 exe (hand-off, DuckDuckGo, Start with Windows).

## Images
- [ ] `real/lib-dawn|day|dusk|night.webp` are RC2 shots, one crop, no username, path or email visible.
- [ ] Hero strip and "Screenshots" strip show them (`data-real-strip` on), captions read "Screenshot of the early version".
- [ ] Every `<img>` has alt text that says what is visible. Illustrations say "Illustration" or "A drawing of how Tara looks".
- [ ] Releases header image (1280x640) uses an RC2 shot, not RC1.
- [ ] README banner (1280x320) uses an RC2 shot, not RC1.

## Head tags
- [ ] Title: "Tara · your apps, right on your desktop".
- [ ] Meta description present, matches the hero, no "free", "safe", "always".
- [ ] `og:image` and `twitter:image` are full https URLs (not relative). Paste the URL into a link preview and see the 1200x630 card.
- [ ] `og:title`, `og:description`, `og:type` present. Theme colour #0f0e0c.
- [ ] Canonical URL set if the site has a final address.

## Icons
- [ ] Favicon shows in the tab: SVG, 32 px PNG fallback, apple-touch-icon 180, icon-512.
- [ ] Legible at 16 px in a browser tab (light and dark tab bars).

## 404
- [ ] A made-up URL shows the Tara 404 page (host serves `404.html`), has noindex, links home, favicon present.

## Text and claims
- [ ] Says "Windows" only. No Windows 10 or 11 claim until the Reviewer records it.
- [ ] No Download button until a build is published. If added: "Download pre-release (unsigned)", SHA-256 shown, Copy works.
- [ ] No hotkey-setting, Look picker, extra looks, or deferred widgets mentioned. Widgets line says they are off until turned on.
- [ ] No "no network calls", "free", "safe", "never", CPU/RAM/speed figures.
- [ ] Footer: Microsoft trademark line, "Built with Slint", licence line is current.
- [ ] Aki is not named anywhere on the Tara site.

## Phone (390)
- [ ] No sideways scroll. Every button, toggle, slider and link is at least 44 px tall.
- [ ] Menu opens, closes with Esc, focus returns to the Menu button.

## Motion and access
- [ ] Reduced motion on: no hero 3D, no running animations, text readable.
- [ ] Tab through the page: visible focus ring on every stop.
- [ ] Lighthouse mobile: performance 90 or more, accessibility 100.
