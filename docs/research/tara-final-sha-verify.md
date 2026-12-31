# Final-sha check: README/About on `dev2/tara-rc2` @ 95b3b93 vs my public text (2026-12-31)

Build `work/tara-artifacts/95b3b933`: TaraSetup.exe sha256 `13f20f4a…06e7`, tara.exe `c9531fd5…22a0` (full values are in that folder's `.sha256` files; internal only, not for the notes). Source sha: **95b3b93 is the head of `dev2/tara-rc2`**, one commit on `cd9b274` (it changes only README.md and CHANGELOG.md, 8 lines). The exe contains: "Hide titles", "Start with Windows", "About & privacy", the Now playing sentence and the System widget/volume-label sentence, DuckDuckGo (string check only; not run).

## Fixed by Dev 2 since my diff (verified in the files)
Banned words gone from README/CHANGELOG ("never web results", "How it stays light", "tiny", "Small widgets"); no "Settings →" paths left; the "browser you pick in Settings" clause removed.

## Still open
| # | Where | Finding | Severity |
|---|---|---|---|
| 1 | README.md:19 | Groups still "Development, Study, ..." while the build shows Development, Creative, Social, Games, Web & Files, Utilities, More, Everything else. | Low |
| 2 | About text | Says the text goes "as the URL you typed or a DuckDuckGo search"; the README (correctly) says DuckDuckGo by default and a Firefox-family browser uses its own search. About is simpler than the code. | Low |
| 3 | CONTRIBUTING.md:20,23-24 | "Never"/"safe"/"free"/"fast" as rules, not claims. | None |

## Fixed in MY texts (found while comparing)
My FAQ, release body, ready notes, support reply, public text, CHANGELOG draft and About/pinned draft said "DuckDuckGo if no browser is found". The code and README say: a DuckDuckGo search by default, and a Firefox-family browser runs it through its own search engine. All now read "a DuckDuckGo search" (FAQ and reply: wording in full).

## Match
Now playing (in memory only, not saved or sent, hide option); System widget (battery, drive letters, volume labels, free and total space; "drive names" in mine); both widgets off until turned on; installed-app list and wallpaper once; UserAssist HKCU; config.json; "no networking code of its own"; hand-off; Alt + Space; licences (MIT, Slint royalty-free, OFL fonts). The exe has the strings; **not run, not seen on screen**.

**Correction (later, see `tara-handoff-review-011.md`):** the "Fixed in MY texts" paragraph above is superseded. In RC2 no UI sets a browser, so the hand-off always opens the OS default browser with a URL or a DuckDuckGo search URL. My texts now say "a DuckDuckGo search" (the Firefox-based wording was wrong for RC2), and the README/About "Firefox-family ... own search engine" sentence is the one that overstates.

> **Correction (2026-12-31):** the "Study" group-name finding in this file is WITHDRAWN. `Study` is a real category in `src/categorize.rs:22` of the build (Manager check). No README change needed for it.
