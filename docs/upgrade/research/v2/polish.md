# Polish: first run and empty states (v1.2 real build vs the best browsers)

Written by Researcher 1, 2026-12-21. Research only; no product code touched.

**Evidence basis.** Our side: 8 screenshots plus `facts.json` from a real v1.2 build (buildID 20261221080831), in
`...\scratchpad\qa-v12\` (01-start-1500ms, 02-start-6500ms, 03-newtab, 04-theme-quiet, 04-theme-launchpad,
05-scheme-light, 06-settings, 07-private). I looked at each of them. Their opened-tab list shows `about:blank` plus the Aki start page.
Competitor side: **thin**. I could not run any competitor browser. Each source is labelled READ (page opened) or
SNIPPET (search-result text only). Nothing below is a claim about pixels in a competitor's UI.

## A. What the real build shows (READ, our screenshots)

| # | Observation | Screenshot |
|---|---|---|
| a | Start page shortcuts are **Mozilla** and **Support**, with the Firefox logo. Same two appear as "Favorites" in the command palette. | 01, 03, 04, 05 |
| b | Settings shows a **fox mascot** with "Psst, Aki isn't your default", a Mozilla "m" on the Account card, and the banner "Your browser is being managed by your organization." | 06 |
| c | Settings opens on **Account and sync**, not Aki settings. "Sign in" and "Sign in to your account to start syncing" (with a warning icon) are the first things seen. | 06 |
| d | **Corrected (Manager, 2026-12-21):** first launch shows one "+ New Tab" button and ONE tab row (01, 02). It is not a duplicate: the `about:blank` tab in `facts.json` is hidden (`display:none`, the `zen-empty-tab` attribute), and the second "New Tab" row in 03/04/05 is a tab the QA script opened. My first reading was wrong. What remains: the tab icon is a blank grey square on the start-page tab. | 01, 02, 03, `facts.json` |
| e | The window is **pink/light chrome around a near-black start page**. Light mode (05) gives a cream canvas with a floating palette and no start page. | 01, 05 |
| f | Space switcher labels are truncated ("J..", "Wo", "Ho"), with dots overlapping the icons. Only "Job" appears above the tab list. | 01 |
| g | "quiet" theme: logo + search + 2 tiles, then ~50% blank. "launchpad": "0 trackers blocked", three "Empty space / 0 TABS" cards. | 01, 04 |
| h | Private window: the "Private tabs" explainer wraps to ~10 lines in a 150px column. Label says "Incognito", copy says "private". | 07 |
| i | `facts.json`: `welcomeStage: null`, `firstPaint: null`. Frames at 1.5 s and 6.5 s are identical, so no welcome or launch animation was captured. I can't tell from this whether it's off, skipped or missed. | `facts.json`, 01, 02 |

## B. What the best browsers do on first launch

| Browser | What they do | Status |
|---|---|---|
| Vivaldi | Setup picks a **theme**, **tab-bar position** (top/left/right/bottom) and a **Start Page background**. Import is a separate step. Start Page ships pre-filled with bookmarks, not empty. Post is from 2018, so may be dated. | READ: [vivaldi.com/blog/how-to-switch-to-vivaldi](https://vivaldi.com/blog/how-to-switch-to-vivaldi/) |
| Safari | Start page has a **Background Image** option and an ordered, draggable set of sections (Favorites, Frequently Visited, Privacy Report...). Customised, not first-run. | READ: [Apple, Customize a start page](https://support.apple.com/en-us/guide/safari/ibrw01514823/16.0/mac/11.0) |
| Edge | Import step in first run; new-tab "Page settings" gear lets you pick layout (incl. a minimal "Focused"), background and content. Default layout is set by policy. | SNIPPET: [Microsoft support](https://support.microsoft.com/edge/make-the-switch-to-microsoft-edge), [HideFirstRunExperience policy](https://learn.microsoft.com/et-ee/DeployEdge/microsoft-edge-policies/hidefirstrunexperience). Windows Report page returned 403. |
| Zen | Reviews describe a welcome flow: accent colour, light/dark/system, layout, optional import, search engine, default-browser prompt. No official Zen doc found. | SNIPPET: [It's FOSS](https://itsfoss.com/news/zen-browser/), [SlashGear](https://www.slashgear.com/1957695/why-people-are-switching-to-zen-web-browser) |
| Arc | Account, optional import from Safari/Chrome/Firefox, default search engine, default-browser prompt; a "membership card" at the end. Sign-in requirement is disputed between sources. Arc is in maintenance mode (Dia is the new product). | SNIPPET: [allthings.how](https://allthings.how/how-to-use-the-arc-browser), [Windows Central](https://www.windowscentral.com/software-apps/windows-11/how-to-get-started-with-arc-browser-on-windows-11). The SaaSUI Arc page was opened and had screenshots only, no text. |
| Opera GX | **No evidence of a first-run wizard.** Customising is via Easy Setup / GX Mods after install. A forum post asks for a "Personalize your GX" first-run step. | SNIPPET: [Opera forum](https://forums.opera.com/post/408533) |

**Pattern across the ones with evidence:** first launch asks 2-4 *cheap, visual, reversible* questions (look, layout, import),
then lands on a start page that is not empty. We ask none and land on a mostly empty page with someone else's brand on it.

## C. Ten polish recommendations, in order

1. **Remove every Mozilla/Firefox trace from first-run surfaces.** Replace the Mozilla/Support tiles (and palette Favorites) with something Aki-owned or nothing; replace the fox mascot; fix the "m" account icon and the About icon. *Why premium:* a fork that shows another brand's mascot in its own Settings reads as unfinished on second 5. Also a standing rule (no Mozilla/Firefox marks as the product). (a, b)
2. **Remove "Your browser is being managed by your organization."** Find the policy that triggers it and drop it unless it's truly required. *Why:* it makes a personal browser look locked down by an employer. Needs a build to confirm cause. (b)
3. **Give the start-page tab a favicon (and optionally a title).** There is no duplicate-tab bug (see row d). *Why:* a blank grey square is the first icon in the sidebar. (d)
4. **[Designer punch-list, not research] Make the start page and chrome agree.** Pick one tonal family for first run: either a dark chrome when the page is dark, or a pale page in light scheme. Also fix light mode (05) so a start page renders, not a blank cream canvas. *Why:* pink chrome around black reads as two products. (e)
5. **First-run questions: evidence only, OUT OF SCOPE for this build.** The Designer owns first-run design (`firstrun.html`). Evidence for them: Vivaldi (READ, 2018) asks theme, tab-bar position and Start Page background; Zen (SNIPPET) asks accent, light/dark, layout, import, search engine. Both ask 2-4 visual, reversible questions. No new scope proposed here. (B, i)
6. **Give empty states a job.** Replace "Empty space / 0 TABS" ×3 and "0 trackers blocked" with one line each of what to do ("Drop a tab here", "Counting starts when you browse"); collapse to one card when all spaces are empty. Fill the bottom half of "quiet" with one quiet prompt (e.g. "Import your tabs") or leave it fully clean. *Why:* Vivaldi ships a pre-filled start page; we ship zeros. (g)
7. **[Designer punch-list, not research] Fix the space switcher.** Don't truncate to "J.. Wo Ho"; show icon + colour dot with full name on hover, or only icons. Show all spaces in the list too. *Why:* the truncation is the most visible layout flaw in every screenshot. (f)
8. **Make Settings open on Aki settings, not Sync/Account.** Put the Aki group first, sign-in last and not warning-coloured ("Sign in to your account to start syncing" has a yellow warning icon). *Why:* a yellow warning on a fresh install implies something is broken. (c)
9. **Fix the private-window card.** Widen it or move it into the page; one word ("Private") everywhere. *Why:* ten wrapped lines in a narrow sidebar column looks like a bug. (h)
10. **Verify the first-run animation and welcome flow actually run.** Identical frames at 1.5 s and 6.5 s, `welcomeStage: null`. Either confirm they're intentionally off in the flag-off group, or capture a first-launch recording. *Why:* we can't polish what we can't see; this is also the only item that needs a build to even diagnose. (i)

## D. Not checked
- No competitor browser was run; no pixel comparison, spacing or contrast measured.
- Windows Report (Edge OOBE test) 403; SaaSUI Arc page had images only.
- Zen/Arc/Edge/Opera first-run detail is snippet-only. Vivaldi's page is from 2018.
- I did not look at 04-theme-columns / workbench, 05-scheme-dark.
- Items 1-4 and 6-9 are static from screenshots; causes (policy for item 2, why two tabs for item 3) need the code or a build.
