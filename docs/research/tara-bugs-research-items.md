# Items from the Reviewer's tara-bugs.md that need a research answer
Read from `origin/research/tara-bugs` (`docs/research/tara-bugs.md`, last updated 2026-12-31).

| # | Item (bugs file) | Research answer | Status |
|---|---|---|---|
| 1 | Pre-ship: add the **Geist Mono TTF** to the build fonts (only woff2 exists in `v2/fonts`) | Upstream static `GeistMono-Regular.ttf` is 149,284 B (my earlier check, github.com/vercel/geist-font). Slint needs TTF. Same OFL as Geist: add its licence text. Do not convert the woff2 yourself; fetch upstream and record the commit | Answered; Dev 1 to add |
| 2 | Pre-ship: Indic fallback unverified | Source analysis and a test are in `tara-indic-fallback.md` and `tara-indic-checklist.md`. Needs a build | Waiting on an exe |
| 3 | Pre-ship: **Bricolage reserved-font-name** check | Checked: the copy in Dev 1's `ui/fonts/OFL-bricolagegrotesque.txt` has the header "Copyright 2022 The Bricolage Grotesque Project Authors" and **no Reserved Font Name** clause (only the definition in the body). A trimmed or instanced build may keep the name. Record how the 90 KB file was made | Answered; provenance still unrecorded |
| 4 | csage privacy: grep that it only opens a local cache, no credential, token or network path | I know nothing about csage's storage layout. A research question: what files does csage read, where, and does any hold credentials? Needs the tool's source or docs, and the Manager to say which csage this is | **OPEN, need the name or URL** |
| 5 | Day-arc, moon sprite, overlap bugs; Slint theming | Build/design items, not research | none |
| 6 | Site S-2: three.js / anime.js loaded but unused | Sizes measured by Dev 3 (121,837 B and 7,118 B gzip); the 400 KB cap is gzip. Lazy-loading three only for the hero is sound | Answered earlier |
| 7 | Low: `NaiveDate` overflow on huge `month_off` | chrono's `Duration::days` panics on overflow. Use `checked_add_signed` or clamp the step | Answered; Low |
| 8 | New: SignPath and Slint Royalty-free | See the SignPath note in `tara-licence-decision.md`: B probably blocks free signing; SignPath must confirm | Answered, needs CEO email |
