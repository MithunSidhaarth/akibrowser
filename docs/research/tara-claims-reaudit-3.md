# Claims re-audit #3 (2026-12-31): Dev 2's features branch and the v4 site

Checked: `dev2/tara-features` (`1c2aca3`) README and commits; `work/tara-site/site/index.html` (66,651 B). Read-only, not run. Earlier rounds: `tara-site-claims-ledger.md`, `tara-claims-reaudit-2.md`, `tara-rc1-claims-check.md`.

## Dev 2, `dev2/tara-features`
- New commits since the last check: A-3 (Day arc end labels inside the pane), A-1 (Most used 2x2 grid inside the pane), fonts (Geist Mono added, Outfit dropped), A-2 (m:ss timer as one Text), and the browser hand-off (`1c2aca3`). The code commits make no new public claims.
- **README on this branch is older than RC1's and still holds every flagged line:** tagline "Every app, always on display"; "frosted-glass app drawer for **Windows 10 and 11**" (a Windows 10 claim, worse than rc1's wording); "one small native program"; "zero idle work"; "a few hundred apps take a few MB". The #7 disclosure and the hand-off disclosure (duckduckgo.com fallback) are not there yet. This is expected (Dev 2 said they would fold the fixes into a "friendly-defaults" commit), so no new drift, but the Windows 10 and 11 line must go before this branch merges.

## Site v4 (Dev 3's assembly)
Fixed since the last audit: "every app", "small", "These are running" are gone; no "free", "never", "Windows 10" or "Windows 11"; "Built with Slint" now appears; the footer licence line is still "to be announced"; a new section shows real captures with the honest line "an early build... some details are still being fixed".
| Item | Status | Fix |
|---|---|---|
| Loader "Always on display" and footer "Your apps, always on display" | "always" unverified (the apps sit under windows, and the sky timers rest when Tara isn't in front) | "Your apps, on display" or the plain hero line |
| "By default, press Alt + Space" | Implies a setting; the app has none | "press Alt + Space"; "no hotkey setting yet" under limits |
| New captures section: "Real capture... sample data · not a mockup" | Honest, but these are the af9a8fc shots that show the three known bugs, and the caption admits it. Make sure the bugs are fixed in the capture or keep the caption | Re-shoot from RC1 when available |
| No privacy text anywhere on the page | The README says Tara reads Windows launch counts (UserAssist, HKCU) and keeps them in config.json; the site doesn't say so, and "no web results" is the only privacy line | Add a short privacy block from `tara-text-for-dev2.md` §2 (UserAssist, config.json, searches go through your browser) |
| "Built with Slint" | Good; confirm the badge or credit matches Slint's rule (the badge on a public page, or the About screen) | Keep with the licence line once the CEO's choice is on the page |
| "Pre-release" (nav and marker) | Fine | none |
| "Windows SmartScreen will probably warn" | Hedged | Keep |
No "never" and no "nothing" absolutes found. Nothing in the site text claims "no network calls" (good: still on hold).
