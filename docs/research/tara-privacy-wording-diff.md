# Dev 2's privacy edit (`dev2/tara-rc2` @ cd9b274: README Privacy, About text) vs my FAQ / release body / public text

**Match (no action):** the Now playing disclosure (in memory only, not saved or sent, "Hide titles"); the System widget disclosure (battery, fixed drives with letters and volume labels, free and total space, read once when it opens); both widgets off until turned on; installed-app list and wallpaper (once) in About; hand-off wording with DuckDuckGo; "no networking code of its own"; UserAssist under HKCU. My texts say "drive names", Dev 2 says "volume labels": same thing; mine is plainer, keep either, but use one term across the docs if the Designer copies from the README.

## Mismatches and banned words
| # | File:line (rc2) | Finding | Severity | Suggested fix |
|---|---|---|---|---|
| 1 | README.md:11 | "never web results in its own window": banned word "never". | Low | "It shows your installed apps; web results are not shown in its own window." |
| 2 | README.md:127 | Heading "How it stays light": "light" is a claim word (the section then makes unmeasured points). | Medium | "How it keeps idle work down" or "Idle behaviour". |
| 3 | README.md:129 | "a tiny blurred copy" (size word). | Low | "a reduced-size blurred copy". |
| 4 | CHANGELOG.md:15 | "Small widgets you can turn on": "small". | Low | "Widgets you can turn on". |
| 5 | README.md privacy, "or a browser you pick in Settings" | The rc2 UI has no browser picker (`config.rs:101-104` stores a chosen browser path, but `app.slint` has no chooser; the first-use chooser is not in rc2). Claim without a control. | Medium | Delete the clause for RC2, or add the chooser; keep "your default browser". |
| 6 | README.md settings list, About text | `config.json` also stores a **browser path** if one is chosen (`config.rs:104`); not listed. Moot if there is no chooser in RC2. | Low | List only if the chooser ships. |
| 7 | README.md:20 | Group names still "Study ... Office & Media"; the build shows Development, Creative, Social, Games, Web & Files, Utilities, More, Everything else. | Low | Match the build. |
| 8 | README.md Settings file section | "**Settings → When Tara opens**": the UI has no Settings screen; "When Tara opens" is a label in the TARA panel. Same for "Settings → Start with Windows" if it remains elsewhere. | Low | "TARA button, When Tara opens". |
| 9 | README.md:11 vs Privacy | "nothing animates while Tara is hidden": earlier code-read says clouds and clock pause when not in front; keep, but unproven on the exe. | Low | Reviewer's QA pass. |
| 10 | CONTRIBUTING.md:20,23-24 | "Never"/"safe"/"free"/"fast": used as rules and as the list of banned words, not as claims. | None | Fine. |

## Not banned, checked
"free" at README:24 ("leaving the middle free") and :103 ("free and total space") are ordinary words, not claims; "royalty-free" is the licence's name. No "safe", "fast" or "tiny" claims in About or the RC2 README Privacy section.

## My own texts
Checked FAQ, release body, public text, verify page, support replies for the same words: none of "never", "free", "safe", "light", "small", "fast" used as claims ("Safe to..." does not appear; FAQ 1 uses "safe" only to say we cannot promise it). Support reply 2 uses "turn the feature off only if you are comfortable". No change needed.

> **Correction (2026-12-31):** the "Study" group-name finding in this file is WITHDRAWN. `Study` is a real category in `src/categorize.rs:22` of the build (Manager check). No README change needed for it.
