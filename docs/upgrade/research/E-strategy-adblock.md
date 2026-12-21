# Slice E: strategy, ad-blocking, features, positioning, website honesty

Researcher 1, slice E. Date: 2026-12-20. Research only: no product code, no website repo touched.
Convention: **[V]** = verified from a cited source or repo line; **UNVERIFIED** = needs a build/device or I could not confirm. Repo cites are `file:line`.

## 1. Summary (top findings first)

1. **Desktop ad blocking is not shipped as a product feature today.** uBO is installed once, from the network, 8 s after first window, as a normal user add-on that is **not allowed in private windows**, can be removed, and is skipped if offline (`src/aki/v2/aki-privacy.mjs:83-107`). No `policies.json`/`distribution/` exists in the Windows build (only a Linux AppDir stub that disables updates: `build/AppDir/distribution/policies.json:1-8`). README/FAQ still say cosmetic ad blocking is "Planned" (`README.md:93,187-192`).
2. **Welcome "block ads? NO" is overridden.** If a user picks NO (`ZenWelcome.mjs:1186-1196`), `aki-privacy.mjs` still installs uBO anyway (pref default true, `aki-v2.yaml:56`). Two uncoordinated install paths.
3. **"Zero ads incl. YouTube" cannot be promised, only pursued.** uBO on Firefox is still the strongest option (Mozilla keeps MV2 + blockingWebRequest, no end date), but YouTube anti-adblock is an arms race: the uAssets "Quick fixes" list expires every 8 h and carries Firefox-only scriptlet rules; the pinned YouTube thread is active as of 2026-12-20. Honest ceilings: server-side ad insertion, the YouTube app, sponsored segments.
4. **Android has uBO bundled and installed as a normal extension (good, `AkiApp.kt:87-129`) but never calls `update()`**, and GeckoView will not update extensions unless the embedder asks. YouTube fixes live in the extension's scriptlet code, so the bundled version will rot. First-run race (pages load before uBO is ready) is likely. UNVERIFIED on device.
5. **Biggest switching blocker: no way to update.** Update host is a dead `.invalid` (`surfer.json:56`). Users on 1.0 preview can never receive a security fix. The Windows build is unsigned (SmartScreen warning, stated on the site). Plan in section 8.
6. **Timing hook is real:** Arc stops working on Mac/Windows on **22 Dec 2026** (TechCrunch, 2026-10-22). The site already uses it. Dia launched on Windows in Oct 2026 and is the company's only recommended path; Orion dropped Windows/Linux (Oct 2026).
7. **Retention heroes:** ad-free web, Spaces, one great start page (Launchpad), Sleep Saver (with measured, not estimated, memory), privacy-by-default pack. **Cut/hide** 15 of 18 start themes, Beam, Rewind, Capture studio, Look variants, cursor, Mac window buttons (default off), and the Web Store flow until verified (it turns off add-on signature enforcement).
8. **Website vs product:** 12 gaps in section 9. Worst: privacy page says "nothing runs until you ask" while Recall indexes every page by default (`prefs/zen/aki-ai.yaml:22-23`); Rewind, Page Watch, Beam and Quad9-by-default DNS are not disclosed; release tag `d7271e4` is not the commit of the uploaded exe (asset created 4 days after the tag).
9. **Target user:** evidence is thin. India desktop Chrome is ~92% (StatCounter, 2026); "college students/devs" is a hypothesis to test with BMSCE users, not a finding.
10. **New features worth building:** ad-block health/self-heal, measured per-tab memory, class-timetable spaces, on-device ML summaries via Gecko's own runtime, localhost dock for devs.

## 2. Why people switch to and stay with niche browsers

Evidence quality: mostly vendor surveys, tech press and forum threads. **No retention or churn data found for any of these browsers.** Treat as sentiment.

| Browser | What happened (2026-12-20) | Why people came | Why they stay/leave | Source |
|---|---|---|---|---|
| Arc | Maintenance mode since May 2025; **stops working on Mac+Windows 22 Dec 2026**; accounts deactivated, data deleted within 30 days; company's stated reason: cost of keeping a browser secure | Sidebar/Spaces, polish | Leaving because it dies, not because of a rival's pull. Atlassian bought The Browser Company for $610M (Sep 2025) | [TechCrunch](https://techcrunch.com/2026/10/22/arc-browser-sunsets-december-22-as-the-browser-company-doubles-down-on-dia/), [Engadget](https://www.engadget.com/big-tech/atlassian-is-buying-arc-maker-the-browser-company-for-610-million-145236236.html) |
| Dia | AI-first, Mac first; Windows 1.0 reported 2026-10-06/07, "early build"; Arc features free in Dia | Company funnel from Arc | No user numbers or reviews found. Press says agentic features still to come | [PiunikaWeb](https://piunikaweb.com/2026/10/07/dia-browser-windows-launch/), [Digital Trends](https://www.digitaltrends.com/computing/after-a-long-wait-dia-browser-is-finally-coming-to-windows/) (secondary) |
| Zen | Firefox/Gecko, open source; est. 500k users Jun 2026 (team Reddit post, an estimate) | Arc-like vertical tabs/workspaces, open source, no sign-in, "more stable on Windows" (forum anecdotes) | Complaints: lacks Arc's subtleties, no AI. Space Routing, Live Folders, Boosts are its recent hooks | [PiunikaWeb](https://piunikaweb.com/2026/06/11/zen-indie-browser-500000-users/), [HN thread](https://news.ycombinator.com/item?id=50197601), [Wikipedia](https://en.wikipedia.org/wiki/Zen_Browser) |
| Brave | ~133M monthly users (Dec 2026 headline, third-party) | Built-in blocking by default, Chromium compat | Blocks by default is the draw; Brave publishes its own engine (adblock-rust, MPL-2.0) | [PiunikaWeb](https://piunikaweb.com/2026/12/05/brave-monthly-users-133-million-growth-accelerates-november-2026/), [adblock-rust](https://github.com/brave/adblock-rust) |
| Vivaldi | Built-in blocker only; UI warns MV2 uBO is unsupported on Chromium 150-line; says built-in blocker will be improved | Power-user customisation | Forum users say built-in blocker lacks uBO power (cosmetic/scriptlets) | [PiunikaWeb](https://piunikaweb.com/2026/07/13/vivaldi-ublock-origin-mv2-extensions-clarification/), [Vivaldi](https://vivaldi.com/features/ad-blocker/) |
| Orion (Kagi) | Kagi **ended Linux/Windows development Oct 2026**, open-sourced it; focusing on macOS/iOS | Privacy, no AI | A niche browser's roadmap can vanish: a trust lesson for Aki | [AlternativeTo](https://alternativeto.net/news/2026/10/kagi-ends-development-of-orion-for-linux-and-windows-open-sources-code-to-community/), [OMG!Ubuntu](https://www.omgubuntu.co.uk/2026/10/orion-linux-browser-development-ended) |
| Comet | Free for everyone since Oct 2025; Plus $5/mo; no 2026 adoption numbers found | AI assistant | Company claim only: more questions asked day one | [TechCrunch](https://techcrunch.com/2025/10/02/perplexitys-comet-ai-browser-now-free-max-users-get-new-background-assistant/) |

**What creates a real switching reason (vs novelty):**

| Real reason (measurable, felt weekly) | Novelty (wears off in days) |
|---|---|
| Something is **removed from your day**: ads, banners, trackers, a slow laptop (Opera survey, 925 US adults, Nov 2026: slow 27%, better privacy 26%, security worries 24%; 16% of mainstream users did not know they could switch) [PiunikaWeb](https://piunikaweb.com/2026/11/23/opera-report-gen-z-multiple-browsers-default-choice/) | Animated welcome, WebGL splash, launch animation, cursor, 18 start themes |
| **Your workflow survives**: extensions, logins, import, sync | Sounds, window-button styles, "looks" |
| **Forced move**: your browser is dying (Arc, Orion Win/Linux) | AI buttons that open a chatbot |
| **Trust**: updates arrive, signed, from a team that stays | |

Caveat: Opera and Shift are interested parties; none of these surveys asked about ad blocking specifically. **No survey on ad-blocking as a switching driver found.**

## 3. Ad blocking done properly

### 3.1 Facts established

| Question | Answer | Source |
|---|---|---|
| Is MV2 + blocking webRequest still supported by Firefox? | Yes. Mozilla (25 Feb 2025): "Firefox is keeping it alongside Manifest V3" and "will continue supporting both blockingWebRequest and declarativeNetRequest". **No end date.** A 2026 secondary report cites a Firefox X post "support for uBlock Origin is not going anywhere" | [Mozilla blog](https://blog.mozilla.org/en/firefox/firefox-manifest-v3-adblockers/); [BetaNews](https://betanews.com/article/firefox-brave-ublock-origin-chrome-edge/) (secondary) |
| Current uBO | 1.77.4 stable (27 Nov 2026); 1.77.5rc4 (19 Dec) raises min Firefox to 128. AMO: GPL-3.0-only, Firefox and Android min 115, ~11.86M daily users | [GitHub releases](https://github.com/gorhill/uBlock/releases), [AMO API](https://addons.mozilla.org/api/v5/addons/addon/ublock-origin/) |
| Aki's Gecko | Firefox 161.0.1 (`surfer.json:8`), so uBO min versions are met | repo |
| Can policy force-install + allow private? | `ExtensionSettings`: `installation_mode` (`allowed/blocked/force_installed/normal_installed`), `install_url`, **`private_browsing` (Firefox 136)**, `updates_disabled`. `force_installed` "prevents it from being removed by the user"; force-installed extensions auto-update (152+); `install_url` optional from 153 | [Firefox admin docs](https://firefox-admin-docs.mozilla.org/reference/policies/extensionsettings/) |
| Where does policies.json go (Windows)? | A `distribution` directory next to the exe | [policy-templates](https://mozilla.github.io/policy-templates/) |
| Do uBO lists auto-update independent of app releases? | Yes, built into uBO: auto-update on by default; per-list expiry (uBlock filters ~5 h via diff-expires, else list header, else 5 days); first session 105 s after launch | [uBO wiki: Filter lists](https://github.com/gorhill/uBlock/wiki/Dashboard:-Filter-lists) |
| YouTube-specific filter cadence | `quick-fixes.txt` header: **"Expires: 8 hours"**; carries Firefox-only (`env_firefox`) YouTube rules using `json-prune` and `trusted-*` scriptlets, so adblock-rust/network-only engines cannot replace it | [quick-fixes.txt](https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/quick-fixes.txt) |
| YouTube status on Firefox desktop, Dec 2026 | Pinned thread #30157 active through 2026-12-20 (fake buffering fix: "uBlock filters – Experimental" list; force-update Quick fixes; need uBO ≥ 1.77.4). Many new reports auto-closed "not planned/duplicate" by bot; a Dec 1 report was uBO **Lite** on Firefox 161. Secondary reviews say anti-adblock popups are resolved within hours via list updates (one vendor review, unverified) | [#30157](https://github.com/uBlockOrigin/uAssets/issues/30157), [#35611](https://github.com/uBlockOrigin/uAssets/issues/35611), [#35436](https://github.com/uBlockOrigin/uAssets/issues/35436) |
| YouTube on Firefox for Android / GeckoView | **No current primary evidence found.** AMO lists uBO for Android. Treat parity with desktop as UNVERIFIED (needs device test) | [AMO](https://addons.mozilla.org/en-US/addon/ublock-origin/) |
| Firefox's own native blocker | Firefox 149 (Mar 2026) ships Brave's adblock-rust, **off by default**, no UI, no bundled lists; prefs `privacy.trackingprotection.content.protection.enabled` + `...protection.test_list_urls` (pipe-separated URLs). Bug 2013888. Ad slots stay in layout. Cosmetic filtering in Firefox's integration unconfirmed | [Privacy Guides](https://www.privacyguides.org/news/2026/04/24/firefox-quietly-adds-braves-rust-based-adblocker/), [It's FOSS](https://itsfoss.com/news/firefox-ships-brave-adblock-engine) |
| How others do it | **Brave**: native adblock-rust, procedural cosmetic filtering (1.73), scriptlets, element blocking on Android (1.78) [Brave](https://brave.com/privacy-updates/). **Mullvad Browser**: uBO pre-installed, two extra lists, user must tick "run in private windows" [Mullvad](https://mullvad.net/help/mullvad-browser-extension). **LibreWolf**: ships uBO with customised lists (settings via policies.json/cfg, per downstream packaging; exact entries not confirmed) [LibreWolf](https://librewolf.net/docs/addons/). **Waterfox**: native blocker using EasyList/uBO/AdGuard lists on adblock-rust 0.13.x; browser offers to disable other blockers [Waterfox notes](https://www.waterfox.com/releases/6.6.11/). **Vivaldi**: built-in list blocker, weaker than uBO per forum users | as linked |
| SSAI honest ceiling | Server-side ad insertion makes ads "indistinguishable from the video"; no foolproof remedy. 2024 sources, no 2026 update found | [AdGuard](https://adguard.com/en/blog/youtube-server-side-ad-insertion.html), [TechRadar](https://techradar.com/pro/youtubes-server-side-ad-insertion-complicates-ad-blocking-efforts) |
| GeckoView extension rules | `install()` = regular, signed, prompts; `installBuiltIn()` accepts only `resource://` URIs and skips signature checks; **"Gecko will not update any extension or blocklist state without the embedder's input"**; embedder calls `update()` | [GeckoView docs](https://source.firefox.dev/docs/mobile/android/geckoview/design/managing-extensions.html) |

### 3.2 What Aki does today

| Item | Where | Verdict |
|---|---|---|
| ETP strict + TCP (not an ad blocker; blocks Disconnect-list trackers) | `prefs/zen/aki-features.yaml:13-30` | Good privacy; says nothing about YouTube/first-party ads |
| Desktop uBO install: AMO `latest.xpi`, once, 8 s after first window, network needed; pref cleared only on success | `aki-privacy.mjs:81-107`, `aki-v2.yaml:54-57` | **Insufficient.** Offline = none; private windows = off (no `private_browsing`/permission grant); user can uninstall; not pinned; no YouTube list config |
| Welcome page "Block ads?" offers the same add-on, skipped when AMO lookup fails | `ZenWelcome.mjs:33-57,1159-1198` | Conflicts with the above (NO is ignored) |
| Signature pref | `prefs/firefox/extensions.yaml:5` = `true`; `prefs/zen/chrome-webstore.yaml:18` = `false`. Which wins depends on load order. UNVERIFIED (needs a build) | If `false` wins, the browser accepts unsigned add-ons globally: a security regression for a "private" browser |
| Windows `distribution/policies.json` | none in `src/`, `configs/`, CI (grep). Only `build/AppDir/distribution/policies.json` (Linux AppImage; `DisableAppUpdate: true`) | Missing |
| Android: signed uBO xpi bundled by CI, installed via `controller.install("resource://android/assets/extensions/ublock.xpi")` with AMO fallback, enabled, `setAllowedInPrivateBrowsing(true)`, prompt delegate auto-allows only uBO's id | `AkiApp.kt:87-129`, `.github/workflows/android.yml:61-68`, commit `544dfbf` (2026-12-11) | **Right approach.** Gaps: no `update()` anywhere (grep `\.update(` in `android/`: none), no readiness gate (`AkiApp.kt:41,75-77`), `resource://` URI via `install()` UNVERIFIED on device; status text only |
| Android Gecko content blocking: strict + AD/ANALYTIC/SOCIAL/CONTENT/CRYPTO/FP | `AkiApp.kt:55-67` | Good fallback layer |
| README/roadmap | `README.md:93,187-192`, `docs/product-roadmap.md:36-40,52` | Stale ("cosmetic blocking Planned") while code installs uBO |

### 3.3 Recommended design: desktop

| # | Layer | Design | Why / status |
|---|---|---|---|
| D1 | **Bundle** | CI downloads the AMO-signed uBO xpi at build time (same step already exists for Android) and pins version + SHA-256 in the repo. Ship it unmodified inside the installer. Candidate locations: `distribution/extensions/uBlock0@raymondhill.net.xpi`, or `install_url` pointing at it | Offline-safe first run. Whether `distribution/extensions` installs as non-removable "app" scope in a Surfer build: **UNVERIFIED (needs a build)** |
| D2 | **Policy** | Ship `distribution/policies.json` (CI step into the install dir before 7z; **UNVERIFIED** how Surfer packages `distribution/`) with `ExtensionSettings` for `uBlock0@raymondhill.net`: `installation_mode: "force_installed"` (or `normal_installed` if you want users able to remove it), `install_url` AMO latest, **`private_browsing: true`** (Firefox 136+, we are on 161) | Gives: on by default, in private windows, auto-update from AMO (152+). Pick `force_installed` only if the owner accepts "can't uninstall"; `normal_installed` is kinder and still defaults on |
| D3 | **Remove** the one-shot installer in `aki-privacy.mjs:81-107` and the duplicate in welcome (keep the welcome page only as an "ads: on/off" switch that *disables* uBO if the user picks NO) | One source of truth. Respects NO |
| D4 | **Lists** | Defaults enable uBlock filters and Quick fixes (the pinned thread says to force-update Quick fixes, which implies it is a default list: confirm in a build). Add "Annoyances" via managed storage (`toOverwrite.filterLists`, documented keys: [uBO config wiki](https://github.com/uBlockOrigin/uBlock-issues/wiki/Deploying-uBlock-Origin:-configuration)); wiring Firefox policy `3rdparty` to uBO's `storage.managed` is not shown on that page: **UNVERIFIED**. **Do not** pre-enable "Experimental" for everyone (maintainers recommend it only for the fake-buffering bug) | List updates need no Aki release: uBO does it (Quick fixes every 8 h) |
| D5 | **Extension updates** | AMO auto-update (policy) so scriptlet/engine fixes arrive. Add a visible "Ad blocker: v1.77.x, lists updated 3 h ago" row in Settings | uBO engine fixes ship via AMO, not via Aki |
| D6 | **Fallback layers** (ordered) | 1) ETP strict (already) 2) Firefox's native adblock-rust prefs as an *experimental* network-only backup if uBO is disabled (no scriptlets, so no YouTube; **UNVERIFIED in the 161 build**) 3) DNS: current Quad9 DoH blocks malware, not ads; an optional ad-blocking DNS (AdGuard DNS/NextDNS/ControlD) is a user choice, never a silent default (third party sees all hostnames) | Honest: layers 2-3 do not stop YouTube ads |
| D7 | **Watchdog** (new feature N1) | On start, check uBO installed/enabled/allowed in private windows, version vs AMO; repair or show a banner | Fixes the silent failure mode that kills "zero ads" |
| D8 | **Docs/claims** | Say "uBlock Origin is built in" only once D1-D3 are verified in a build. Never claim "zero ads on YouTube" | Section 9 |

Private-window grant from chrome code, if the policy route is not available: `ExtensionPermissions.add(id, {permissions: ["internal:privateBrowsingAllowed"], origins: []})` is how Firefox stores the user's "Run in Private Windows" choice. From memory, **UNVERIFIED**.

### 3.4 Recommended design: Android

| # | Change | Where | Status |
|---|---|---|---|
| A1 | Keep bundled signed xpi + AMO fallback | `AkiApp.kt:102-119` | Keep |
| A2 | **Call `controller.update(ext)`** at app start and at most every ~12-24 h (foreground check or WorkManager), return `ALLOW` from `onUpdatePrompt` only for uBO (already coded: `AkiApp.kt:97-100`) | new, `AkiApp.kt` | Required: Gecko never updates on its own (docs above). Without this, the shipped version is frozen at build time |
| A3 | **Readiness gate**: do not load the first page (and never YouTube) until `ready()` finished; otherwise reload the tab once uBO reports ready | `AkiApp.kt:41,75`, `Browser.kt` | UNVERIFIED race (needs a device). Cheap to fix |
| A4 | Keep YouTube links in-browser: do not hand `youtube.com`/`youtu.be` to the YouTube app (ads return there) | `Browser.kt` navigation delegate (no intent handling found by grep) | UNVERIFIED |
| A5 | Show real status: version, "lists updated", private-tab OK | `Settings.kt:126`, `Root.kt:420` | Replace "on (version)" with checks |
| A6 | Verify uBO works inside Aki's per-space cookie containers (`contextId`) and in private tabs | `Browser.kt` | UNVERIFIED |
| A7 | Fallback: Gecko content blocking categories already on (`AkiApp.kt:55-67`) | | Keep |
| A8 | Play Store: an extension that blocks ads is allowed in a browser, but review risk exists; sideload/GitHub path is already live | | UNVERIFIED policy check before Play submission |

### 3.5 What is NOT feasible (say so on the site)

| Ceiling | Why |
|---|---|
| Server-side ad insertion (ads stitched into the video stream) | Indistinguishable from content; no filter can separate them (AdGuard, TechRadar above). YouTube has been testing it since 2024 |
| YouTube app, other native apps | Aki is a browser; links must stay in-browser (A4) |
| Sponsored segments inside a video | Needs crowd data (SponsorBlock-type). Offer as an **opt-in** AMO add-on, not bundled: it sends video IDs to a third party |
| Permanent "zero" | Anti-adblock is an arms race; expect hours-to-days of leakage after YouTube changes until the 8 h Quick-fixes cycle catches up |
| First-party sponsored posts (Reddit promoted, Instagram) | Same-origin, mostly in feeds; partial at best |

### 3.6 Licence, signing, trademark (my reading, not legal advice)

| Topic | Position |
|---|---|
| GPLv3 + MPL-2.0 | uBO is GPL-3.0 ([AMO API](https://addons.mozilla.org/api/v5/addons/addon/ublock-origin/), [repo](https://github.com/gorhill/uBlock)). Shipping the **unmodified** AMO-signed xpi next to an MPL browser is a separate work distributed together (GPLv3 §5 "aggregate"), not a combined program. Do: include the GPLv3 text and source link in the installer/About, keep it a separate file, **never edit or re-sign it**. If you ever patch uBO you must publish the changes and change its ID (AMO signature breaks). Get a real legal read before the store release |
| Filter lists | uAssets repo is GPL-3.0 (GitHub API `license.spdx_id`). Lists are downloaded by uBO at runtime from the project, not redistributed by Aki |
| AMO-signed route | AMO signing means Firefox accepts it with signature enforcement ON. This is why we should not need `xpinstall.signatures.required=false` for uBO |
| Trademark | uBO's README states no name-usage rules (checked). Be nominative ("uBlock Origin is built in"), do not rename, do not imply endorsement. Do not use the logo as Aki's. Mozilla/Firefox marks: already handled (`CLAUDE.md` rule 3) |

## 4. Existing Aki features: ranking by retention value and honest usefulness

Scale: Retention (R) 1-5 = would a user miss it after a month. Honest (H) 1-5 = does it do what it says. All **needs a build to verify**; ranks are judgement from `docs/aki-features.md`.

| Rank | Feature (section) | R | H | Note |
|---|---|---|---|---|
| 1 | **Ad blocking (uBO)** (S2, Android) | 5 | 3 | Not shipped properly yet (section 3) |
| 2 | **Spaces Job/Work/Home + clean sidebar** (§4; Android spaces) | 5 | 4 | Arc/Zen switching hook; per-space containers on Android are real isolation |
| 3 | **Launchpad start page** (§1) | 4 | 4 | Command bar + quick tabs + focus is real utility. Needs one polished default |
| 4 | **Sleep Saver** (§2) | 4 | 3 | Real unload (`unloadOnLowMemory`), but "~100 MB" is a constant (`AkiSleepSaver.mjs`, `ESTIMATED_MB_PER_TAB`). Fix with N2 |
| 5 | **Strict privacy pack**: ETP strict, TCP, clean links (S6), cookie banners (S7), HTTPS-only | 4 | 4 | Cheap prefs. Quad9 DoH default must be disclosed |
| 6 | Media: waveform tab, pill, media hub, volume booster, video speed (§6, S1, F1, F7) | 3 | 4 | Students/lectures use this. Keep waveform + booster + speed |
| 7 | Expiring permissions, safe downloads (S5, S8) | 3 | 4 | Small, honest |
| 8 | Chrome Web Store install (docs/chrome-extensions.md) | 4 if works | 2 | Real switching blocker remover, but untested and tied to unsigned add-ons |
| 9 | Dead-link rescue, Page Watch, Shelf, Highlights | 2 | 3 | Niche |
| 10 | Aki AI: Ask this page, TL;DR, Screenshot & ask (§9) | 2 | 3 | Extractive "TL;DR" is weak; "Screenshot & ask" is a shortcut to another site |
| 11 | Tidy / Compare tabs (§9) | 1 | 2 | Regex-based (price, battery...) will fail on real pages |
| 12 | Locked spaces, Ghost spaces (S3, S4) | 2 | 2 | Lock hides tabs but "History/passwords are not hidden" (`aki-features.md:416`): false comfort |
| 13 | Rewind, Recall (R1, §9) | 1 | 2 | Privacy-negative: page screenshots/text stored on disk by default |
| 14 | Beam (R4) | 1 | 2 | LAN HTTP server, plain HTTP, "not end-to-end encrypted" (`aki-features.md:433`) |
| 15 | Capture studio (F4), Dark everywhere (F6), Side apps (F2) | 1 | 2 | Firefox has screenshots; invert-filter dark is hacky |
| 16 | 15+ other start themes, Look variants, X1-X4, Aki cursor, Mac window buttons, welcome splash, launch animation | 1 | 3 | Novelty. Launch intro holds up to 4.5 s (`aki-features.md:374-375`) |

### 4.1 Five hero features

| # | Hero | One-line promise |
|---|---|---|
| H1 | **Ad-free web**: uBO built in on desktop + Android, private windows included, visible health | "Ads are gone, and you can see it working" |
| H2 | **Spaces** (Job/Work/Home; phone has real isolation + auto-switching) | "Three lives, one browser, nothing leaks between them" |
| H3 | **Launchpad** (single default start page) | "Every new tab is useful" |
| H4 | **Sleep Saver with measured memory** | "Fifty tabs on an 8 GB laptop" |
| H5 | **Private by default pack** (strict ETP/TCP, HTTPS-only, clean links, no cookie banners) | "Nothing follows you, and we show who tried" |

### 4.2 Cut / hide list

| Action | Items | Reason |
|---|---|---|
| **Cut** (remove from shipping build) | Beam, Rewind, Recall-on-by-default, Capture studio, Dark everywhere, Side apps, Tidy/Compare, Look variants (keep one), X1-X4 sounds, Aki cursor, 15 of 18 start themes (keep Launchpad + 2), launch animation hold | Unverified, risky or gimmick; each is test and support cost |
| **Hide behind "Labs" and default off** | Locked/Ghost spaces, Page Watch, Highlights, Space snapshots, Chrome Web Store installer, Ask/Rewrite selection | Needs verification before it can be a promise |
| **Fix before keeping** | Recall: opt-in. Mac window buttons: default off (non-native, a11y). Rewind: remove. Web Store flow: stop disabling signature enforcement globally |  |

## 5. New features (max 5)

| # | Feature | User problem | How it works | Gecko/GeckoView feasibility | Privacy | Effort | Risks |
|---|---|---|---|---|---|---|---|
| N1 | **Ad-block health + self-heal** | Blocker silently off/outdated = ads return, user blames Aki | On start and daily: check uBO installed, enabled, allowed in private windows, version vs AMO; repair or show a one-line banner; optional "Report a YouTube ad" button opens a *pre-filled* uAssets issue the user submits | Desktop: `AddonManager.getAddonByID`, `addon.enable()`, `ExtensionPermissions` (UNVERIFIED). Android: `WebExtensionController.list()/enable()/update()` (documented) | All local. The report is user-initiated | S-M | uBO exposes no API for list state; the "lists updated" age may need reading its storage: UNVERIFIED |
| N2 | **Measured memory per tab** | "Saved ~100 MB" is made up; students want to see what is heavy | Read per-process memory before discarding a tab; show "Heaviest tabs" with one-click sleep; Sleep Saver note uses real bytes | `ChromeUtils.requestProcInfo()` (the data behind `about:processes`): UNVERIFIED in the Aki build | Local only | S | Process-per-site grouping means one process can serve several tabs: attribute carefully |
| N3 | **Class mode (timetable spaces)** | Indian college day is timetable-driven; link-juggling between Meet/Teams, notes, LMS | Import a timetable (ICS/CSV) on device; before each slot, switch to the "Study" space, open the slot's saved links, mute Home space, start a focus timer. Android already has schedule + focus lock (`Browser.applySchedule`, `FocusRow`); extend and mirror on desktop | Pure app logic on `gZenWorkspaces`/space APIs and the existing Android scheduler; no new engine APIs | ICS never leaves the device | M | Assumption that this is a felt problem is **untested**: interview 10 BMSCE students first |
| N4 | **On-device summaries + smart tab groups via Gecko's own ML runtime** | Current TL;DR is extractive sentences; Tidy is regex | Use Firefox's built-in on-device inference (`browser.ml.*` / Firefox AI runtime) for summaries and tab grouping, always showing source quotes | Firefox ships this runtime on desktop (I recall link previews and Smart Tab Groups in 2025): **UNVERIFIED that it exists and is enabled in the Aki 161 build**. Not available on GeckoView: UNVERIFIED | Model download needs consent + size shown; inference local; nothing leaves device | M-L | Model size (hundreds of MB), accuracy, low-RAM laptops. Keep optional |
| N5 | **Localhost dock for developers** | Dev themes say "shown on a build" because the probe was never written (`CLAUDE.md` §6.5) | Parent-side probe of common dev ports on 127.0.0.1 (3000, 5173, 8000, 8080...); start page lists live servers with title; one click opens; optional GitHub PRs via user token | `nsISocketTransportService` connect probe in parent process; no extra permissions | Loopback only; token stays local | S-M | Port scan on loopback only; never a LAN scan |

Not proposed: Arc/Dia-style autonomous agents, cloud sync server (no infra, and Handoff is already blocked on one).
Tactical note: an **"Import from Arc"** (pinned tabs + spaces) would be a strong, time-boxed hook after 22 Dec. Arc's current export format and the migration paths were not verified (TechCrunch says only passwords, bookmarks, extensions, history move to Dia).

## 6. Positioning

**One-sentence promise (proposal):** *Aki is the browser where ads and trackers are gone before you see them, and your tabs stay organised in Job, Work and Home.*
Do not use "calm" alone as the promise: it is the current line, it is untestable, and nothing competitors sell is "calm".

**Three pillars:** (1) **Clean web**: uBO built in, strict privacy, shown live. (2) **Spaces that stay**: Job/Work/Home with real isolation. (3) **Light**: Sleep Saver with measured memory; ~90 MB installer.

| vs | Why Aki | Honest counter |
|---|---|---|
| **Zen** | Same base. Aki adds uBO-by-default, Android app, Launchpad, privacy pack. Zen's own welcome offers uBO as a choice (`ZenWelcome.mjs:1159`) | Zen has ~500k users, a real team and working updates. Aki is one person + agents, unsigned, no updates |
| **Arc** | Arc is shutting down 22 Dec 2026. Spaces/sidebar are familiar; open source; no account | Arc's polish is hard to match; Aki lacks Arc's data import (N-tactical) |
| **Vivaldi** | Full uBO (Vivaldi's built-in is weaker per its own forum; MV2 uBO unsupported on Chromium-based Vivaldi) | Vivaldi has far more features, sync, mature updates |
| **Brave** | Aki does not run on Chromium; extensions are Firefox-class; uBO gives scriptlets Brave also has (adblock-rust) | Brave has ~133M MAU, native blocker, sync, Android maturity. Aki cannot match without D1-D7 |
| **Firefox** | Firefox keeps blocking off by default (adblock-rust prototype is off, no lists), no spaces, no vertical tabs UI of Zen's quality | Firefox is signed, updated, trusted, free. Aki's switching cost is trust, not features |

**Target user (honest):** unproven. Evidence for: Arc refugees (devs/designers) now looking for a home; ad blocking is the universal pain; 8 GB laptops benefit from Sleep Saver; Android-first usage in India (mobile figures not retrieved). Evidence against: India browser share is Chrome ~89-92% (all-platform and desktop, mid-2026); Firefox 0.68% (Jun 2026); Brave 0.36% on mobile in one table ([StatCounter India](https://gs.statcounter.com/browser-market-share/india)), so the alternative-browser pool is tiny. Working hypothesis: **BMSCE/college devs and Arc/Zen-curious power users, Windows first, Android second.** Validate with 10-20 interviews before buying anything.

## 7. Distribution and trust blockers

| Blocker | Facts | Plan |
|---|---|---|
| **No update path** | `updateHostname: updates.akibrowser.invalid` (`surfer.json:56`); site: "No auto-update yet. It's off on purpose." Security fixes (Gecko 161 base) cannot reach users | See section 8 |
| **Unsigned installer / SmartScreen** | Site tells users to click "More info, Run anyway". SignPath Foundation free signing: OSI licence, public repo, automated builds, no proprietary parts, MFA, attribution line, not automatic approval ([signpath.org/terms](https://signpath.org/terms)). README already states it is being set up (`README.md:203-212`); "Approvers: Mithun Sidhaarth" is also the sole committer, which a reviewer may question: add a second person | Apply now; until approved keep SHA256SUMS (exists). Even after signing, reputation may take time to build: UNVERIFIED |
| **Binary/tag mismatch** | Release `v1.0.0-preview.1` tag targets `d7271e4` (2026-12-07 04:11) but exe asset was created 2026-12-11 19:50; Windows CI runs on 2026-12-11 (`56c8cdc`) and several on Dec 7 exist (`gh run list`). Which commit produced the exe is not recorded | Record commit SHA in release notes; tag the build, not an older commit |
| **Android sideload only** | APK on GitHub releases, `arm64` 101 MB, `arm32` 98 MB | Obtainium/F-Droid-style update checks, then Play (needs signing secrets, `README` android) |
| **Single maintainer risk** (Orion lesson) | Kagi dropped Windows/Linux builds | Publish a maintenance promise only if you can keep it |

## 8. Update infrastructure plan

| Phase | What | Effort | Notes |
|---|---|---|---|
| 0 (now, no infra) | In-app **"New version available"** notice reading the GitHub Releases API on user request or once a day with a clear opt-out; link to download; verify SHA-256 in notes | S | Honest and small. Must be disclosed in the privacy page |
| 1 | **winget** manifest for Windows; Obtainium/IzzyOnDroid/F-Droid listing for Android | S-M | Gives users a package-manager upgrade without owning an update server. Acceptance rules UNVERIFIED |
| 2 | **Gecko's own updater**: static `update.xml` + signed MAR files on an HTTPS host you control (GitHub Pages/Cloudflare R2 under your domain), `updateHostname` set to it, remove `DisableAppUpdate` from any policy | M-L | `build/windows/mar.exe`, `build/windows/firefox_update.ps1`, `build/signing/public_key.der` exist (Zen's tooling), so MAR creation is likely wired; whether Aki's CI emits MARs and a signing key exists: **UNVERIFIED**. Keep the host dead (`CLAUDE.md` rule 4) until this works |
| 3 | Play Store (Android) with AAB workflow already written | M | Needs upload key secrets |

## 9. Website vs product honesty gaps

Method: akibrowser.tech is a React single-page app (initial HTML is an empty `<div id="root">`). I read the public page shells, JS bundles and the GitHub release API (read-only, nothing executed): pages `/`, `/download`, `/features`, `/start-pages`, `/about`, `/privacy` (sitemap lists the same six). Every claim below is quoted from those bundles. Download buttons build URLs to `github.com/MithunSidhaarth/akibrowser/releases/download/<tag>/<file>`; exe sha256 on the page (`75bb8336…bf596`) matches the GitHub asset digest [V].

| # | Site claim (page) | Repo/reality | Status |
|---|---|---|---|
| 1 | "Sixteen/16 start pages/designs" (all pages) | `src/aki/newtab/themes/` has 18 html files; README says 9; docs say 9 + Launchpad + 8 (`aki-features.md:12-30,285-300`); two dev themes show "shown on a build" placeholders | **Count inconsistent; unverified in build** |
| 2 | "Mac-style traffic lights, everywhere" / "on every system" (home, features) | `aki-features.md:129-170`: Windows/Linux only; macOS keeps native; no macOS build exists ("macOS and Linux later") | **Untrue as worded** |
| 3 | "AI that never sends on its own … No assistant reading along" (home); privacy: "Nothing runs and nothing is sent until you ask" | `aki.ai.recall.enabled: true` by default, indexes title + ~2500 chars of every page you visit into `<profile>/aki-recall.json` (`aki-ai.yaml:19-23`). The privacy page does mention Recall, but "nothing runs until you ask" is false for Recall | **Contradiction** |
| 4 | Privacy page omits: **Rewind** (page screenshots on disk, 7 days, on by default `aki-v2.yaml:131-132`), **Page Watch** (re-fetches watched pages every 30 min, `aki.watch.minutes`), **Beam** (LAN HTTP server), **encrypted DNS to Quad9 by default** (`aki-v2.yaml:23-28`) | Quad9 sees every hostname unless the user changes it; policy says only "services a browser needs to work safely" | **Undisclosed data flows** |
| 5 | "Strict tracking protection … on from the very first launch" | Prefs exist (`aki-features.yaml:13-30`); never run in a build | **Unverified (needs a build)** |
| 6 | "Install Chrome extensions from the Chrome Web Store" listed under "In this preview" (download) | `CLAUDE.md` §4: written, needs a build; works only with signature enforcement off (`chrome-webstore.yaml:18`) | **Unverified; security trade-off not disclosed** |
| 7 | Android: "uBlock Origin, built in. Full-strength ad blocking from the first launch" (home band, privacy) | Code present (`AkiApp.kt`); fix landed 2026-12-11 (`544dfbf`, release tag matches); never run on a device by me; first-run race; no updates (`update()` missing) | **Unverified; "first launch" at risk** |
| 8 | Features page "Every tile works. Play with it" | These are site simulations of features, not the browser. Banner says "some of this is still being checked" | **Misleading framing: label as "demo"** |
| 9 | "Sixteen start pages, Spaces, Sleep Saver, Aki AI, Now playing" "in this preview" (download); date "7 December 2026" | Release tag → `d7271e4` (Dec 7); asset created Dec 11. `CLAUDE.md` says every commit after `d628691` (Dec 5) "has not been through a CI build yet" (stale note: runs on Dec 7 and 11 passed). **Which commit built the exe is unknown** | **Unshippable claim until the exe's commit is recorded** |
| 10 | "Estimated back per resting tab ~100 MB", "300 MB rested" demo | Constant (`ESTIMATED_MB_PER_TAB = 100`, `aki-features.md:119`) | **Labelled as estimate: OK; fix with N2** |
| 11 | "Pages float on soft chrome … a cursor of our own" etc. | Written, unverified (`aki-features.md` §5,8,10) | **Unverified** |
| 12 | "Free code signing … Once it is approved, every release is signed. This first preview is unsigned" | Honest. Code signing policy block is on the page; README repeats it | OK |
| 13 | "Arc closes on 22 December; Aki keeps going" | Arc date confirmed by TechCrunch [V] | OK, **time-limited**; "Aki keeps going" is a promise to keep |
| 14 | "Telemetry and studies are off … locked" | `prefs/privatefox/privacy.yaml:5-26` `locked: true` | Plausible; needs a build to confirm the pref compiles in |
| 15 | "no analytics, no cookies … on the site" | Not checked beyond bundle strings | UNVERIFIED |
| 16 | Download "90 MB installer" | exe 94,204,851 bytes ≈ 89.8 MiB / 94.2 MB; Android arm64 101,463,401 B, arm32 98,479,017 B; site says "about 100 MB" and "97" in a table | OK (MiB) |
| 17 | `softwareVersion: "1.0 preview 1"`; OS "Windows 10, Windows 11, Android 8+" | Android `minSdk = 26` = Android 8 [V]; Windows 10 never tested | OK for Android; **Windows 10 unverified** |

Repo-side stale docs (not website): `README.md:93,187-192` and `docs/product-roadmap.md` say cosmetic ad blocking is Planned; `CLAUDE.md` §5-6 omit uBO.

## 10. Sources

- Arc sunset: https://techcrunch.com/2026/10/22/arc-browser-sunsets-december-22-as-the-browser-company-doubles-down-on-dia/
- Atlassian/Browser Company: https://www.engadget.com/big-tech/atlassian-is-buying-arc-maker-the-browser-company-for-610-million-145236236.html
- Dia Windows: https://piunikaweb.com/2026/10/07/dia-browser-windows-launch/ , https://www.digitaltrends.com/computing/after-a-long-wait-dia-browser-is-finally-coming-to-windows/
- Zen: https://piunikaweb.com/2026/06/11/zen-indie-browser-500000-users/ , https://news.ycombinator.com/item?id=50197601
- Brave users: https://piunikaweb.com/2026/12/05/brave-monthly-users-133-million-growth-accelerates-november-2026/ ; Brave privacy updates: https://brave.com/privacy-updates/ ; adblock-rust: https://github.com/brave/adblock-rust
- Vivaldi: https://vivaldi.com/features/ad-blocker/ , https://piunikaweb.com/2026/07/13/vivaldi-ublock-origin-mv2-extensions-clarification/
- Orion: https://alternativeto.net/news/2026/10/kagi-ends-development-of-orion-for-linux-and-windows-open-sources-code-to-community/ , https://www.omgubuntu.co.uk/2026/10/orion-linux-browser-development-ended
- Comet: https://techcrunch.com/2025/10/02/perplexitys-comet-ai-browser-now-free-max-users-get-new-background-assistant/
- Opera survey summary: https://piunikaweb.com/2026/11/23/opera-report-gen-z-multiple-browsers-default-choice/
- StatCounter India: https://gs.statcounter.com/browser-market-share/india
- Mozilla MV2/blockingWebRequest: https://blog.mozilla.org/en/firefox/firefox-manifest-v3-adblockers/ ; BetaNews: https://betanews.com/article/firefox-brave-ublock-origin-chrome-edge/
- Firefox policies: https://firefox-admin-docs.mozilla.org/reference/policies/extensionsettings/ , https://mozilla.github.io/policy-templates/
- uBO: https://github.com/gorhill/uBlock/releases , https://github.com/gorhill/uBlock/wiki/Dashboard:-Filter-lists , https://github.com/uBlockOrigin/uBlock-issues/wiki/Deploying-uBlock-Origin:-configuration , https://addons.mozilla.org/api/v5/addons/addon/ublock-origin/
- uAssets: https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/quick-fixes.txt , https://github.com/uBlockOrigin/uAssets/issues/30157 , /35611 , /35436
- Firefox adblock-rust: https://www.privacyguides.org/news/2026/04/24/firefox-quietly-adds-braves-rust-based-adblocker/ , https://itsfoss.com/news/firefox-ships-brave-adblock-engine
- GeckoView extensions: https://source.firefox.dev/docs/mobile/android/geckoview/design/managing-extensions.html
- Mullvad: https://mullvad.net/help/mullvad-browser-extension ; LibreWolf: https://librewolf.net/docs/addons/ ; Waterfox: https://www.waterfox.com/releases/6.6.11/
- SSAI: https://adguard.com/en/blog/youtube-server-side-ad-insertion.html , https://techradar.com/pro/youtubes-server-side-ad-insertion-complicates-ad-blocking-efforts
- SignPath: https://signpath.org/terms
- Website bundles read: https://akibrowser.tech/assets/{main-BgjO6hSJ,download-CZAa235i,features-BE20iLMg,about-DvUsOjQh,privacy-BhTCVlNZ,startPages-D8X2CwpG,AndroidBand-DBXB5jN2,useLightNav-DH19cHxK}.js
- GitHub release API for `MithunSidhaarth/akibrowser` (`v1.0.0-preview.1`, `android-v1.0.0-preview.1`) via `gh`.

## 11. UNVERIFIED list (needs a build, device or primary source)

1. Everything in `docs/aki-features.md` (no build ran it here).
2. Whether `distribution/extensions/` or `distribution/policies.json` is honoured and packaged in a Surfer-built Aki install; how to place `distribution/` in the 7z payload.
3. uBO force-installed + `private_browsing: true` actually working on the 161 build; whether `normal_installed` vs `force_installed` is the right owner choice.
4. Which signature-pref wins (`extensions.yaml:5` vs `chrome-webstore.yaml:18`).
5. Whether uBO's "Quick fixes" list is on by default; policy `3rdparty` → uBO managed storage keys.
6. YouTube ad blocking on **Firefox for Android/GeckoView** in 2026 (no primary source found).
7. `controller.install("resource://android/assets/extensions/ublock.xpi")` works on devices (`AkiApp.kt:105`); uBO inside per-space containers and private tabs; first-run race; Play Store policy for built-in ad blocking.
8. Gecko's adblock-rust prefs in the Aki 161 build; cosmetic support there.
9. `ChromeUtils.requestProcInfo` per-tab memory (N2); Gecko `browser.ml` runtime availability and size (N4).
10. MAR/update pipeline output and signing key (section 8); winget/Obtainium acceptance.
11. SmartScreen reputation after SignPath signing.
12. Which commit built the uploaded 2026-12-11 `Aki-Setup-1.0-preview-win64.exe`.
13. Dia/Comet/Zen/Brave user numbers are press or third-party; retention numbers do not exist in my sources.
14. Arc export format and migration paths beyond TechCrunch's one-line summary.
15. Waterfox/LibreWolf exact uBO defaults (docs did not state them).
16. Legal reading of GPLv3 aggregation and uBO name use (not legal advice).
