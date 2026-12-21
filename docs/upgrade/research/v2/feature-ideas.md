# Aki v2.0: feature ideas (ranked)

Researcher 1, 2026-12-21. DRAFT for Manager review. Nothing here is built.
**Evidence quality:** the market research used search snippets only (no pages opened). Where a claim is only a snippet, it says so. Feasibility comes from reading the repo; no Gecko tree is here, so everything is UNVERIFIED until a build.

## The honest pitch

The evidence supports three real reasons to switch, and they are all boring:

1. **Switching works.** Import failures are the most common complaint when people try a new browser (Mozilla, Microsoft and Apple support threads: passwords half-imported, tabs not imported, "success" with missing data; snippet only).
2. **Nothing is lost.** Session restore that never loses tabs.
3. **Nothing is pushed.** Edge users are angry about forced Copilot, removed features and default-browser nags (ghacks, Windows Report, Tom's Guide; snippet only). Arc users are angry about the AI pivot and a shutdown on **22 Dec 2026** (TechCrunch). Chrome users leave over MV3 ad-blocking and RAM.

Aki's answer to all three is already half-true: uBlock Origin works, vertical tabs and spaces exist, nothing is sold. v2.0 should make the first two *provably* good and keep the third *provably* quiet.

Caution from the same research: Chrome 146 (Mar 2026) added native vertical tabs (SupaSidebar, snippet only), so "vertical tabs" alone is no longer a reason to switch. Arc's own numbers say 5.52% of daily users regularly used multiple Spaces (9to5mac). Spaces are a nice identity, not a pitch.

## Firmed evidence for ideas 1–2 (pages opened 2026-12-21)

- **Opened:** Microsoft Edge Insider thread "Importing Tabs and Settings from Chrome" (https://techcommunity.microsoft.com/discussions/edgeinsiderannouncements/importing-tabs-and-settings-from-chrome/1016041; posts 2019–2024). It says: "on Windows, you need to have Google Chrome closed to be able to import the browser tabs. Otherwise the import process isn't able to read the tab recovery data." A user with about 155 tabs and Chrome closed still got none; a 2023 user the same. Users describe silence, not error messages. Only Chrome stable is supported for passwords ("Chrome Beta" fails). A non-default Chrome data directory (Group Policy) hides Chrome from the import list. Workarounds that worked: close Chrome fully (check Task Manager), bookmark all tabs and re-import, or export passwords to a file or manager.
- **Not read:** the Mozilla support thread (blocked by a client challenge) and the Apple discussion (redirected to the Apple support root). Their earlier snippets stay snippet-only.
- **Arc critique** (dev.to, 2025-06-25): what the author misses is Spaces and vertical tabs, Easels, Boosts, command palette, live folders. It says nothing about exporting data out of Arc. So the Arc data format remains **unknown** and idea 2 stays a spike, not a promise.
- **Effect on the ideas:** idea 1 is strengthened (silent failure is the documented failure mode; "close Chrome first" and a non-default-profile hint are concrete report lines). Idea 2 is narrower than first stated: import tabs from Chrome/Edge with the browser closed, and offer a "bookmark all tabs" style fallback; Arc stays a spike.

## Ranked ideas

Effort: S under a week, M 1–3 weeks, L more. Rank = (switch impact × evidence) ÷ risk.

| # | Idea | User + moment | Why it beats rivals | Gecko feasibility (read from repo) | Effort |
|---|---|---|---|---|---|
| 1 | **Import report** | Chrome/Edge/Arc user, first run. | Rivals' wizards fail silently. Show per category: imported / skipped / why; the CSV fallback for passwords; "close Chrome first". | Stock migrators in `browser/components/migration`; Zen adds `src/zen/migration/`. Chrome 127+ app-bound encryption may block cookie/password import on Gecko 161: UNVERIFIED, must be tested on a real Windows Chrome profile. Fallback exists: `tools/chrome-compat/parse-chrome-bookmarks.mjs`. | M |
| 2 | **Open tabs, pins, folders import (Chrome, Edge, Arc)** | Arc user leaving this month; anyone with 50+ tabs. | Tab import is the least reliable step elsewhere (Microsoft forum, snippet only). Time-bound: Arc ends 22 Dec 2026. | Needs a spike on Chrome session files and Arc's JSON (format undocumented: inference). Land into Zen Spaces/Folders. | L |
| 3 | **"Everything restored" session guarantee** | Student with 4–8 GB laptop and a crash or forced update. | Zen has had restore bugs (snippet only). A visible last-session list plus tests beats a promise. | `prefs/zen/session-store.yaml`, `ZenSessionManager.sys.mjs`. Mostly a crash-test job. | M |
| 4 | **One AI off switch** | Edge/Dia refugee. | Edge Copilot cannot be removed; Dia's Chat button cannot be hidden (snippet only). One toggle that removes every AI surface, default per CEO decision. | Prefs + our own `src/zen/aki-ai/` gating. Firefox has its own AI controls: match at least that. | S |
| 5 | **Aki Bar (ideas.md S6)** | Keyboard user. | One bar: open tabs first (scoped to the space), then actions, then web. Honest shortcuts only. | Extend `ZenUBGlobalActions.sys.mjs`; do not add a second palette. | S–M |
| 6 | **Receipts (ideas.md S1)** | Anyone asking "is it blocking?" | A true count from uBO's badge, no invented "time saved". | uBO badge via observer; `nsITrackingDBService` for built-in blocks. | S |
| 7 | **Per-site link routing** | Person with several accounts. | Dia users still ask for this (snippet only). | Rules UI on Zen's existing external-link routing. | S |
| 8 | **Pulse (ideas.md S2)** | Low-RAM laptop. | Per-process memory, honest. | `ChromeUtils.requestProcInfo`: UNVERIFIED in 161. | S |
| 9 | **Extension permission view** | Ex-Chrome user wary of extensions. | A plain "can read all sites" list. | Stock `AddonManager` data. Overlaps expiring permissions: check first. | S–M |
| 10 | **Full-page translation, checked** | Student reading in another language. | Firefox Translations is on-device. | `browser.translations.*` exists; `prefs/privatefox/disablemozilla.yaml` might block model download: UNVERIFIED. | S |
| 11 | **Low-data mode (Android)** | Student on a metered plan. | Autoplay and image controls. No numbers promised. | GeckoView prefs. Evidence for India data cost: none found. | M |

## Not ranked: considered and dropped

- **Summarise a tab group (pure AI).** Dia's AI pivot is what drove Arc users away (TidBITS). Not a lead feature.
- **Per-space zoom/font defaults.** No evidence anyone wants it.
- **Own split view / tab groups.** Zen already ships both (`src/zen/split-view/`, folders). Fix Zen's if bad; do not build a third.
- **Own sync server.** A backend project. Firefox Sync on Mozilla's servers is a branding/terms question: UNVERIFIED.
- **Rewind, Page Watch, Beam, Side apps.** See `cut-and-keep.md`.

## Gaps in this research

No evidence collected for Brave, Vivaldi, Opera, Safari, or Indian student or data-cost behaviour. A second pass should open the Mozilla and Microsoft import threads and the dev.to Arc critique (all snippet-level here).

## Questions for the CEO

1. Is the Arc-leaver window (22 Dec) worth rushing ideas 1–2? Recommended default: yes for the import report (1), spike only for tabs (2).
2. AI off switch default: off (recommended). Matches "ad-free, quiet".
