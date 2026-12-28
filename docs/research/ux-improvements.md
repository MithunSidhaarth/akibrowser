# Aki UX improvements, ranked by user impact vs effort (research only)

Researcher, docs only. **Evidence is thin and dated:** the screenshots behind the first-run items are from the v1.2 build (Dec 21), documented in `docs/upgrade/research/v2/polish.md`; RC1 and the Designer's specs (`docs/upgrade/design/strings-rc1.md`, `sidebar-spec.md`) may already have fixed some. **Before work on any item, retake the screenshot with `tools/aki/qa/smoke.mjs` on the current build and mark it still-broken or fixed.** No competitor was run. Nothing below was run. Tags: **[V]** file or string read in this repo (branch `release/v2.0-next`); **[S]** seen in a v1.2 screenshot only; **[I]** inference.

Scoring: Impact 1-5 (how many users, how visible, how trust-relevant) / Effort S, M, L (S under half a day, M 1-2 days, L a week or more). Order = impact first, effort second.

## Top tier: do first (high impact, small effort)

| # | Improvement | Impact / Effort | Real file(s) and existing string | Why it matters |
|---|---|---|---|---|
| 1 | **Do not show a broken updater.** While the update host is dead, hide the update block or show "check on GitHub". | 5 / S | `src/zen/about/zen-about.js` `#initUpdater`; `ZenSettingsGeneral.mjs` `#initUpdates`; string `zen-about-update-checking-failed` ("Could not check for updates") in `zen-about.ftl:46` | Every user who opens About sees an error on a fresh install [I]. See `docs/research/auto-updates.md` Phase 0. |
| 2 | **Fix the "Update Complete!" sidebar card.** It still carries a donate link and a "Support { -brand-short-name }" label. | 4 / S | `src/zen/common/modules/ZenUpdates.mjs:36-50` links to the Aki repo as "donate"; strings `zen-sidebar-notification-donate-label` / `-tooltip` ("Donate to the project") in `zen-general.ftl:166-168` | We have no donation page; the label promises something that does not exist. Replace with "What's new" only, or a link to the release notes page. Matches the honesty rules in `strings-rc1.md`. |
| 3 | **Empty-state copy that tells you what to do.** "0 trackers blocked" and "Empty space / 0 TABS" read as failure. | 4 / S | `src/aki/newtab/themes/launchpad.html:88` ("0 trackers blocked"); `src/aki/newtab/aki-live-widgets.js:204` ("N rested today · N trackers blocked"); Designer line from polish rec 6 | First impression of a new user is always zeros. "Counting starts when you browse" is honest and calm. Must not show the sample 142 (`aki-start-data.js:229`, S1). |
| 4 | **Settings opens on Aki settings, sign-in last and not warning-coloured.** | 4 / S-M | Zen settings ordering in `src/zen/settings/` (find the default pane and the sync card; **file not located yet [?]**); strings "Sign in", "Sign in to your account to start syncing" [S] | A yellow warning on a fresh install implies something is wrong (polish rec 8). Check if still true in the current build first. |
| 5 | **One word in the private window.** "Incognito" vs "private" in the same sidebar card; widen the card or move it into the page. | 3 / S | `src/aki/private/AkiPrivate.mjs` (pill, banner, `aki.private.intro-seen`), `aki-private.css`; Designer spec `docs/upgrade/design/features/private.html` [S for the 10-line wrap] | Private mode is where trust is decided; inconsistent words and a cramped card look unfinished. Keep the "not private from sites/network" caveat (file header, honesty bar). |

## Second tier (high impact, medium effort)

| # | Improvement | Impact / Effort | Real file(s) / string | Why |
|---|---|---|---|---|
| 6 | **A start-page tab with a favicon and a title.** Blank grey square is the first sidebar icon. | 4 / M | `src/aki/newtab/aki-newtab.html` (`<title>`, `<link rel=icon>`); `aki-mark.svg` exists [V] | First thing in the sidebar. The about:blank row seen in v1.2 is a hidden tab, not a duplicate (polish row d, corrected). |
| 7 | **Space switcher shows full names or icons only, never "J.. Wo Ho".** | 4 / M | `src/aki/sidebar/aki-sidebar.css`; `docs/upgrade/design/sidebar-spec.md` [S] | Most visible layout flaw in every v1.2 screenshot. Designer-owned: do the CSS only after the spec is final. |
| 8 | **First-run flow actually runs and finishes in under a minute.** Four cards: ad-block yes/no (strings already rewritten), look, import, default browser. | 5 / M-L | `src/zen/welcome/ZenWelcome.mjs`, `zen-welcome.ftl` keys `zen-welcome-block-ads-*` [V]; plan: `docs/upgrade/plan.md:129` lists the unverified parts (import-failed state, mochitest, 125/150% layouts) | The biggest single lever for first impression. `welcomeStage: null` in the v1.2 facts means nobody has seen it run [S]; verify before polishing. |
| 9 | **A real "what Aki blocked" line, not a fake zero.** Two honest numbers: trackers blocked by Aki's protection, requests blocked by extensions. | 4 / M | `docs/research/extension-block-count-design.md` (new); `AkiSleepSaver.mjs` tracker reader; S1 in `docs/upgrade/ideas.md` | It is the pillar made visible. Never sum the two, never label as "ads". |
| 10 | **Quiet update badge instead of nothing.** Notify-only check, badge on the menu, one click. | 4 / M | `docs/research/auto-updates.md` Phase 1; `browser/skin/classic/browser/update-badge.svg` exists [V] | Users on a pre-1.0-style fork stay on old, insecure builds without it. |

## Third tier (nice, smaller or riskier)

| # | Improvement | Impact / Effort | Real file(s) / string | Why |
|---|---|---|---|---|
| 11 | **Performance feel: make the launch animation never delay the page.** Cap and skip already exist (1.2 s, `aki.launch.enabled`); measure first paint with and without. | 3 / S | `src/aki/launch/AkiLaunch.mjs`, `prefs/zen/aki-launch.yaml` (`aki.launch.enabled`, `aki.launch.every-window`); `tools/aki/qa/smoke.mjs` records startup | "Feels fast" is mostly time to first usable input. Keep every-window animation off (verify the default). |
| 12 | **Session restore and tab sleep that users can see working.** The batch note "N tabs resting · ~X freed · Undo" exists; make sure it never fires during typing and that Undo is a keyboard key. | 3 / M | `src/aki/sleep-saver/AkiSleepSaver.mjs`; docs `aki-features.md` §2 | Trust in auto-unload comes from a visible undo. The ~100 MB per tab is an estimate: say "about". |
| 13 | **Teach the command bar once.** One hint line, not a tour. | 3 / S | `src/aki/urlbar/AkiCommandBar.mjs`, `aki-commandbar.css` | Discoverability of the one fast path. Gate on a pref like `aki.private.intro-seen` so it shows once. |
| 14 | **Light mode start page.** Cream canvas with no start page [S]. | 3 / M | `src/aki/newtab/aki-theme-init.js`, `aki-tokens.css`; Designer owns the tonal family (polish rec 4) | Half of users are in light mode. |
| 15 | **Non-en-US strings for new Settings entries.** Fallback to en-US today. | 2 / M | `locales/*/browser/browser/zen-settings.ftl` for `aki-settings-startpage-*` (en-US at line 267-278 [V]) | Indian-language users are a real audience (Hindi, Kannada). Cheap win for the college context if the Designer's strings are frozen. |
| 16 | **Fox mascot and "Psst, Aki isn't your default" copy.** | 3 / S-M | v1.2 settings screenshot [S]; sources in `docs/aki-features.md` §10 (de-Mozilla-ing marked verified in the runner, copy not) | Verify in the current build first; the asset swap was verified in the v1.2 runner. |

## What I would do in the next two days
1. Items 1, 2, 3 and 5 (all small, all strings and a few lines, none needs the Designer).
2. Retake screenshots on the current build for items 4, 6, 7, 8, 14 and 16 so we stop guessing; a Dev can run `smoke.mjs` once and share the folder.
3. Phase 1 of updates (item 10) and the tracker line (item 9) together, because both change the same Settings and start-page surfaces and both touch the privacy text.

## Not checked
- No competitor browser run; no usability test with real users; no timing measured; no accessibility pass (contrast, keyboard, screen-reader) done here.
- Items marked [S] depend on a 4-day-old build; later commits may have fixed them.
- Effort sizes are my estimates, not measured.
