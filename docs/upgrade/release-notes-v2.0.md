<!-- DRAFT for the pre-release page. Researcher 1, 2026-12-21.
     Final candidate (per Manager, 2026-12-22): commit 220ecb4, shipping as 2.0.0. The Aki-panel, search-fallback,
     not-implemented and ~100 MB lines come from the Manager's message; I did not re-verify them in the code.
     Sources: git log v1.2.0-preview.1..origin/release/v2.0-next (tip f5cf506 when first drafted), prefs/zen/*.yaml on that branch,
     docs/aki-features.md, docs/upgrade/review/*.
     MANAGER: delete this comment before publishing. Three things to check first:
     1. The AI bullet is written for the OFF-by-default state (W6, Dev 2, feat/ai-off-default). It is NOT yet true on
        v2.0-next (tip f5cf506: aki.ai.enabled = true). Confirm W6 is in the build before publishing.
     2. The ad-block device test (docs/upgrade/review/adblock-test.md) is an empty form, so the YouTube wording is "not verified".
     3. Android Ink hex: Android aki_ink = #F3EFF8 (colors.xml); desktop dark Ink = #f0edf5 (review note). Only that pair was compared. -->

# Aki 2.0 (pre-release)

A privacy-first browser on Firefox's engine (Gecko), with a calmer look, fewer features and each one honest.
Version 2.0.0. This is a **pre-release**: please test it and report what breaks.

## What's new

- **Ad and tracker blocking built in.** uBlock Origin ships inside the installer, on by default, including in private windows. Strict tracking protection stays on as a second layer. It blocks ads and trackers by default. It does not promise "zero ads" (see Known limits).
- **A Settings > Appearance picker.** Pick a preset (it starts on Quiet), choose an accent (the default is violet), and adjust about a dozen dials, each with a Reset. The picker is keyboard-reachable, and the high-contrast preset keeps your light or dark scheme.
- **A calmer sidebar and start page.** The sidebar is paper/graphite with the Dawn colours as an accent, not a fill. The start page has a paper light surface and calmer empty states. The private-window banner is a single line that keeps the privacy caveat.
- **No Mozilla or Firefox branding on first-run surfaces.** The Settings fox is replaced by the Aki mark, and Firefox's default bookmarks are gone from a fresh profile. The "managed by your organization" banner is hidden for Aki's own settings.
- **Start-page themes you can safely change.** Theme settings are checked against a fixed schema before they are applied.
- **Android:** tabs restore after a restart (they load only when you first switch to one), with protection against restore crash loops.
- **An Aki panel** with toggles and "Open" rows for Aki's own features. It has a "Volume boost" control (no speed booster).
- **Search fallback.** If the default search engine can't be resolved, the start page uses DuckDuckGo.
- **Smaller and simpler.** We removed the Skip-silence video tool, the GitHub and weather start-page widgets, and the dev-server port scan.
- **Identity.** Aki 2.0.0, vendor "Aki". Not affiliated with Mozilla.

## Not in 2.0

These were planned or mocked up but are **not implemented**: Rewind, Page Watch, Capture studio, Ghost spaces, and a speed booster (only "Volume boost" ships).

## What's off by default

- **The Rail** (a slim 56 px sidebar with a gliding space highlight). Pref `aki.v2.rail`, default off. It stays off until a real build proves it.
- **The start-theme MCP server** (lets an AI assistant restyle the start page only, over a local-only connection). Pref `aki.newtab.mcp.enabled`, default off, and no network socket exists until you switch it on in Settings. Connections need your approval, a token, and the local address.
- **AI memory (Recall)**: off. It keeps a text index of pages on your disk, so you must opt in.
<!-- confirm W6 landed in the build before publishing (feat/ai-off-default). As of branch tip f5cf506 aki.ai.enabled was still true. If W6 is not in the build, this bullet is wrong: rewrite it. -->
- **AI features are off.** A clean install shows no AI menus, buttons or shortcuts. One switch (Settings > Appearance) turns them on. Once on, Ask this page, TL;DR, Tidy tabs and Compare run on your device and do nothing until you ask. Screenshot & ask, Rewrite and Send to open ChatGPT, Claude, Gemini or Perplexity in a tab, fill the message and wait for you to press Enter. Nothing is sent without you.

## Known limits

- **YouTube ads are not verified.** Ad blocking has not been tested on a real PC and phone yet. (See "Manual build checks" below.) Expect most ads on the web to be blocked. Ads inserted by the server, sponsored segments read by the creator, and the YouTube app are not covered.
- **The Rail is unproven in a real build.** That is why it is off.
- **The URL-bar frost can't be turned off from the picker.** The Blur dial controls only the sidebar. The address bar stays frosted (`zen.theme.acrylic-urlbar`, default on). Fix is planned.
- **The Android Ink colour differs slightly from desktop** (about #F3EFF8 vs #f0edf5 in dark).
- **uBlock Origin can't be turned off** (it is force-installed so it can't fail silently); you can pause it per site. Settings doesn't say so yet.
- **Not all of v2 has run on a real device.** v1.2 was checked in a real build. The v2 changes have passed reviewer checks and unit tests, and many of them (anything in the browser window) still need confirming in a build.
- **Auto-update is off.** The update address is a placeholder, so you install new versions by hand.

## Manual build checks (internal; remove before publishing)

- **NOT DONE:** Load a real ad-laden page in a headed build and eyeball blocked vs rendered slots (https://dp-testpages.adblockplus.org/en/index, or the root of https://canyoublockit.com/), and play a YouTube video with ads. No result is claimed here. Record the outcome in `docs/upgrade/review/adblock-test.md` before changing any ad-blocking wording.
- **NOT DONE:** confirm the AI-off-by-default change (W6) is in the build (see the comment in "What's off by default").

## Upgrading

Your profile is kept. Aki 2.0 uses the same profile folder as 1.2 (`%APPDATA%\aki` on Windows; the reviewer confirmed the old folder exists and a new one does not), so tabs, spaces and settings carry over. The appearance picker starts on Quiet for a fresh profile. Keep a copy of the profile folder before you try a pre-release.

## Install

- **Windows:** the installer is about 100 MB. Download it from the pre-release page on GitHub (`MithunSidhaarth/akibrowser`, Releases) and run it. *[Manager: confirm whether this build is code-signed; if not, add "Windows SmartScreen may warn you".]*
- **Android:** download the APK from the same page. *[Manager: confirm file names and links.]*

## Credits and licence

Aki is **Based on Zen Browser**, which is based on Firefox. Licensed under MPL 2.0; see `LICENSE`. "Firefox" and "Mozilla" are trademarks of their owners and are not part of the Aki name.
