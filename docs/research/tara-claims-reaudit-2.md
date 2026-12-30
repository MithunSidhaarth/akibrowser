# Claims ledger re-audit #2 (2026-12-31)

Checked: assembled site `work/tara-site/site/index.html` (63,010 B, 03:07), `tara/v3/ember.html`, `tara/v3/themes.html`. The first ledger is `tara-site-claims-ledger.md`. Status key as there.

## Site: changes since the first ledger
| Item | Now | Status |
|---|---|---|
| "type three letters" | "type a few letters"; "By default, press Alt + Space" | Fixed |
| "small native program" | "a native program, written in Rust" | Fixed |
| "Nothing is blurred while Tara runs" | "The wallpaper is read once, at start-up" | Fixed. Nit: "at start-up" is in the sentence twice ("made once, at start-up" and "read once, at start-up") |
| Footer | "Licence: to be announced before release" | Honest placeholder |
| Pre-release | nav chip + marker + "Pre-release. Soon." | Fewer than before |

## Site: still open
| Claim | Problem | Fix |
|---|---|---|
| "Finds every app" (features strip, hero "keeps every app") | Indic names, UWP/Store apps and 150% DPI untested | "the apps in your Start menu" |
| "These are running: press, drag, scrub." | Reads as the real app, but these are page demos | "These are page demos: press, drag, scrub." |
| Loader and footer "Every app. Always on display." | Same "every app" gap; not in the copy deck | Match the hero tagline |
| "with sun, moon, stars and drifting clouds" (Sky) | Sky features unverified in the app; the site's Sky is a page demo | [CONFIRM] against `sky.rs` and a run build |
| "Swipe sideways to see the whole drawer" | UI hint on the page, not a product claim | OK |
| "Windows SmartScreen will probably warn" | Unverified | Keep "probably" |

## New claims from the Ember and Terminal drops (not on the site; they would reach the README or site if used)
| Claim (source) | Evidence | Status |
|---|---|---|
| Looks: Dawn / Ember / Terminal, "same layout, same widgets, same data" (themes.html) | Spec only; "nothing has been seen in a Slint build" | **U** |
| Top-right button reads "TARA", opens a picker with hover preview, Esc to cancel, saved in `config.json` | Dev 1 commit `b6fc684` renamed the button; the picker is not confirmed built | U |
| Terminal: "scanlines baked, static; Reduce-texture toggle; caret blinks in steps; no blink under reduced motion" | Spec only | U |
| Ember "no frost, no blur, no gradient" | Spec only | U |
| Contrast figures (16.0, 10.7, 15.3, 3.03; 13.24, 7.83, 5.25, 4.51, 5.34, 5.50) | Reviewer reproduced them in python for the mocks | V for the mock; the Slint render is unseen |
| Ember widgets: Most used, screen time ("Read on reveal, from existing OS data only; nothing is recorded by Tara") | Not seen in code. The mock says the data source is "existing OS data" without naming it | **U. Do not publish "nothing is recorded" until read in the code** |
| csage widget ("csage's local usage cache only; never credentials, OAuth tokens or keychain files; no network calls"; "hide account names" default ON) | Rule from the Manager; csage's store is `usage.json` with email in each row (`tara-csage-store.md`). Nothing built | **U** (the privacy line is a build condition, not a fact) |
| "Account names hidden by default" | A mock caption | U |
| Fonts: app ships Geist + Bricolage Condensed ExtraBold (90 KB) + Geist Mono | Geist Mono TTF not in `ui/fonts` at `2857b5c` (Reviewer pre-ship item) | U |
| Mock caveat: Dawn mock uses `backdrop-filter: blur(20px)`; shipped Dawn must be baked | The site claim "baked glass panes" fits; the mock would not | Watch: do not claim live blur |

## Rules for new claims
Mocks can't be quoted as the product. Anything about a look, the picker, screen time or csage stays out of the README and site until Dev 1 has built it and the Reviewer has run it. The csage and screen-time privacy lines are build conditions; promote them to claims only after a code read.
