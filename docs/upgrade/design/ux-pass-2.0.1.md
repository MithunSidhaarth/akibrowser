# UX pass for 2.0.1, ranked by user impact

Written for: the Manager and Dev 1 / Dev 2, to pick what goes into 2.0.1. Mock: `features/ux-201.html` (shot `features/shots/ux-201.png`), top 3 only. Sample data. Everything needs a build to verify.
Rules kept: v5/v6 and sidebar v3, baked colours (no blur), transform and opacity motion, no new popups or modals, strings must exist in the product. Where a string does not exist yet it is marked **NEW** and needs the Manager's OK.

## What the evidence says
- The only real-build evidence I have is the 31d60fa smoke run (3 of 11 screenshots read, plus `facts.json`). It reports `sessionRestored` at 36,947 ms and no first-paint time. That was a headless run on a throwaway profile under a harness, so it is **not** a user-facing number; but it is the only datum, and nobody has measured start-up on real hardware. Item 1 starts with measuring.
- The 2.0.1 UI gaps already sent (dots, private cue, Quiet empty state) are in `v201-spec.md`. They are not repeated here.

## Ranked list

| # | Area | Change | Impact | Cost | Strings |
|---|---|---|---|---|---|
| 1 | Perceived speed | Paint the window before the session is back: sidebar, address field and start page appear first; restoring tabs show as quiet placeholder rows (no spinner, no text), each replaced by its real row. Launch animation stays <= 1.2 s and skippable. Measure first-paint on real hardware before and after. | Highest. Every launch. | Medium, chrome CSS + a state class | none |
| 2 | Updates | A small badge on the Aki mark, never a popup. Click opens the Aki panel with one row. Because there is no update server yet (dead `.invalid` URL), the badge ships dormant and only lights when a real newer version is known. | High once updates exist; zero risk before | Low | **NEW** x3 |
| 3 | Settings | Open on the Aki pane, with the three things people ask about on top as plain switch rows: ad blocking, AI (off), start page. Same strings as today. | High: removes the hunt | Low | existing |
| 4 | First run | After the last step, land on the Quiet page with focus in the search field. Do not add a tour or a checklist. | Medium | Low | none |
| 5 | Start page | Keep Quiet empty: search + "Ad blocking is on" + the "+ Add" tile. Tracker phrase only when the weekly count is real. | Medium | Done in v201 | existing |
| 6 | Sidebar | Ship v3 as written; the build still shows icon-only footer without the 16% pill and 2 px edge. Fix that before adding anything. | Medium | Low | none |
| 7 | Private window | Ship the v201 pill, banner and night line. The banner is shown once, with a close button. | Medium | In v201 | **NEW** (private window copy) |
| 8 | Settings | Search box inside Settings already exists in Gecko; make sure Aki rows are indexed so "ads" and "private" find them. | Medium | Low | existing |
| 9 | Perceived speed | Tab switch: keep the 140 ms fade only; drop any extra transition on the content area. | Low-medium | Low | none |
| 10 | Errors | Check that failed page loads show the existing error pages in Aki colours, not unstyled. Audit only. | Low | Audit | existing |

Not proposed: a tour, tips, a "what's new" popup, a rating prompt, any progress counter that estimates things. All of these are what the brand rules out.

## Top 3 in detail

### 1. Window first, session second
- Sequence: window and sidebar frame at t0; start page at the same time; restored tabs fill in as placeholders (32 px rows, `--aki-surface`, opacity .6) and swap to real rows with a 140 ms opacity fade as each tab's title is known. No layout shift: placeholders are the same height as real rows.
- No shimmer. A static placeholder is calmer and costs nothing.
- Reduced motion: no fade, swap instantly.
- Test: record first paint and "all tabs listed" on a mid laptop, before and after. Do not claim a time until measured.

### 2. Quiet update badge
- A 8 px dot in `--aki-dawn-cyan` at the top-right of the Aki mark button. No count, no pulse, no sound.
- Tooltip: **NEW** "Update available".
- Panel row (inside the existing Aki panel): **NEW** "A new version of Aki is available." and a link **NEW** "Download". Opens the download page in a tab; Aki does not install anything itself.
- Dormant until the version check has a real answer. Until update infrastructure exists nothing shows.

### 3. Settings opens on the Aki pane
- Three rows, existing strings: "Block ads and trackers" (switch; helper line from strings-rc1 §2), the AI switch with its existing label, and the start-page picker. Nothing new, just ordered by what people look for.

## What I could not check
Start-up time, the real tab-restore order, and whether the Aki panel can host the update row. All need a build.
