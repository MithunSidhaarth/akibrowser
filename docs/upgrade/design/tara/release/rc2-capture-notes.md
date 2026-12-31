# RC2 capture notes for the site (Designer, for Dev 3 to shoot)

Rule: the public site shows only what RC2 really has. Real captures from the release build, never mock art, with the caption "Screenshot of the early version". Nothing from later versions (no Look picker, no other looks, no Claude usage, Screen time, Favourites, no key-change screen).

## Shots to take (1600x1000, WebP about 50 KB, Dawn look, Windows 11 test machine only if the Reviewer's Windows 11 pass is recorded, otherwise just "Windows")
| # | Screen | Where on the site | Notes |
|---|---|---|---|
| 1 | Library (apps in folders) over the wallpaper, dawn | Hero strip and Releases header | No personal apps visible: use a clean test profile. No real names, no email |
| 2 | Same screen at day, dusk, night (4 phases) | "Real capture" strip (flip `data-real-strip` to on) | Same crop in all four. Time of day only from the PC clock |
| 3 | Search open with a few letters typed ("ph") and results | "Press. Type. Enter." scene | Real results from the clean profile. No web results shown unless hand-off ships and is confirmed |
| 4 | Widgets that exist in RC2 (Now playing, Day arc, Most used, Clock, Month, Focus or Countdown, whichever RC2 has) | Widgets scene reference | Shoot only the ones the build has. Show real data or label "example information" |
| 5 | First run card with Alt + Space | Optional, below the fold | Only the one-card version (no change-keys link) |
| 6 | Settings: Startup toggle (off by default) | "How it works" or FAQ | Shows the toggle off |
| 7 | About and Licences | "How it works" | Shows the Slint credit row. Check no path or username in the shot |

## Do not shoot or use
- Anything with an email, username, folder path with a username, or real contacts.
- Ember, Terminal or any non-Dawn look; the Look picker; the keys screen; csage, screen time, favourites.
- Light mode (not built).
- Mock art labelled as a screenshot.

## Handling
- Crop and compress with the same settings as v4/real/lib-*.webp. Add alt text that says what is visible.
- Swap them into v4/real/ and tell me; I will update the hero, the strip and the Releases header, and Dev 3 re-runs Lighthouse (target mobile perf at least 90).
- Browser hand-off and DuckDuckGo wording go back in only after the Reviewer confirms the RC2 text.
