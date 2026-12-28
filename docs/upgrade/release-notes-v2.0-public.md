# Aki 2.0.1 (pre-release)

A privacy-first browser on Firefox's engine (Gecko), with a calmer look, fewer features and each one honest.
Version 2.0.1. 2.0.1 is a version-identity fix over 2.0.0 (the build now reports 2.0.1, so the new update check compares against the right version), plus the changes listed under "What changed in 2.0.1" below. This is a **pre-release**: please test it and report what breaks.

## What's new

- **Ad and tracker blocking built in.** uBlock Origin ships inside the installer, on by default, including in private windows. Strict Enhanced Tracking Protection is on by default and locked on, in normal and private windows — Total Cookie Protection, plus cryptominer, fingerprinter and social-tracker blocking. It blocks ads and trackers by default. It does not promise "zero ads" (see Known limits).
- **A Settings > Appearance picker.** Pick a preset (it starts on Quiet), choose an accent (the default is violet), and adjust about a dozen dials, each with a Reset. The picker is keyboard-reachable, and the high-contrast preset keeps your light or dark scheme.
- **A calmer sidebar and start page.** The sidebar is paper/graphite with the Dawn colours as an accent, not a fill. The start page has a paper light surface and calmer empty states. The private-window banner is a single line that keeps the privacy caveat.
- **No Mozilla or Firefox branding on first-run surfaces.** The Settings fox is replaced by the Aki mark, and Firefox's default bookmarks are gone from a fresh profile. The "managed by your organization" banner is hidden for Aki's own settings.
- **Start-page themes you can safely change.** Theme settings are checked against a fixed schema before they are applied.
- **Android:** tabs restore after a restart (they load only when you first switch to one), with protection against restore crash loops.
- **An Aki panel** with toggles and "Open" rows for Aki's own features. It has a "Volume boost" control (no speed booster).
- **Search fallback.** If the default search engine can't be resolved, the start page uses DuckDuckGo.
- **Smaller and simpler.** We removed the Skip-silence video tool, the GitHub and weather start-page widgets, and the dev-server port scan.
- **Identity.** Aki 2.0.1, vendor "Aki". Not affiliated with Mozilla.

## Not in 2.0

These were planned or mocked up but are **not implemented**: Rewind, Page Watch, Capture studio, Ghost spaces, and a speed booster (only "Volume boost" ships).

## What's off by default

- **The Rail** (a slim 56 px sidebar with a gliding space highlight). Pref `aki.v2.rail`, default off. It stays off until a real build proves it.
- **The start-theme MCP server** (lets an AI assistant restyle the start page only, over a local-only connection). Pref `aki.newtab.mcp.enabled`, default off, and no network socket exists until you switch it on in Settings. Connections need your approval, a token, and the local address.
- **AI memory (Recall)**: off. It keeps a text index of pages on your disk, so you must opt in.
- **AI features are off.** A clean install shows no AI menus, buttons or shortcuts. One switch (Settings > Appearance) turns them on. Once on, Ask this page, TL;DR, Tidy tabs and Compare run on your device and do nothing until you ask. Screenshot & ask, Rewrite and Send to open ChatGPT, Claude, Gemini or Perplexity in a tab, fill the message and wait for you to press Enter. Nothing is sent without you.

## Known limits

- **YouTube ads are not verified.** Ad blocking has not been confirmed on a real PC and phone yet. Expect most ads on the web to be blocked. Ads inserted by the server, sponsored segments read by the creator, and the YouTube app are not covered.
- **The Rail is unproven in a real build.** That is why it is off.
- **The URL-bar frost can't be turned off from the picker.** The Blur dial controls only the sidebar. The address bar stays frosted (`zen.theme.acrylic-urlbar`, default on). Fix is planned.
- **The Android Ink colour differs slightly from desktop** (about #F3EFF8 vs #f0edf5 in dark).
- **uBlock Origin can't be turned off** (it is force-installed so it can't fail silently); you can pause it per site. Settings doesn't say so yet.
- **Protection level is fixed to Strict.** Tracking protection can't be lowered in Settings; Strict can break a few sites. (You can still pause uBlock Origin per site.)
- **The installer is not code-signed yet.** Windows SmartScreen may warn the first time — choose "More info" > "Run anyway".
- **Not all of v2 has run on a real device.** A v2 build (7c8c928) confirmed strict Enhanced Tracking Protection is locked on, the "managed by your organization" banner is hidden, private windows don't leak normal-profile history, uBlock Origin is bundled, and the installer builds. The rest — the Rail, YouTube ad-blocking, Android on a real device, and most in-browser v2 features — has passed reviewer checks and unit tests but still needs confirming in a build.
- **Aki does not update itself.** The built-in updater is hidden (its address is a placeholder). A daily check tells you when a newer release exists; you download and run the installer yourself.

## Upgrading

Your profile is kept. Aki 2.0 uses the same profile folder as 1.2 (`%APPDATA%\aki` on Windows), so tabs, spaces and settings carry over. The appearance picker starts on Quiet for a fresh profile. Keep a copy of the profile folder before you try a pre-release.

## Install

- **Windows:** the installer is about 100 MB. Download it from the pre-release page on GitHub (`MithunSidhaarth/akibrowser`, Releases) and run it. This pre-release is not code-signed yet, so Windows SmartScreen may warn you the first time — choose "More info" > "Run anyway".
- **Android:** download the APK from the same page and allow installing from this source when prompted.

## Credits and licence

Aki is **Based on Zen Browser**, which is based on Firefox. Licensed under MPL 2.0; see `LICENSE`. "Firefox" and "Mozilla" are trademarks of their owners and are not part of the Aki name.
