<!--
   - This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at http://mozilla.org/MPL/2.0/.
   -->

<p align="center">
  <img alt="Aki Browser. A calm, private browser." src="branding-src/4-aki-banner.png" width="100%">
</p>

<h1 align="center">Aki Browser</h1>

<p align="center">
  <b>The browser that gets out of your way.</b><br>
  Quiet tabs. No trackers following you. A start page you'll actually want to open.
</p>

<p align="center">
  <a href="https://github.com/MithunSidhaarth/akibrowser/releases"><b>Download</b></a> &nbsp;·&nbsp;
  <a href="https://akibrowser.tech"><b>akibrowser.tech</b></a> &nbsp;·&nbsp;
  <a href="docs/aki-features.md"><b>Every feature</b></a> &nbsp;·&nbsp;
  <a href="#build-and-run"><b>Build it</b></a>
</p>

<p align="center">
  <img alt="License: MPL 2.0" src="https://img.shields.io/badge/license-MPL%202.0-8d7bff?style=flat-square">
  <img alt="Engine: Gecko" src="https://img.shields.io/badge/engine-Gecko-ff7eb0?style=flat-square">
  <img alt="Platforms: Windows and Android" src="https://img.shields.io/badge/platforms-Windows%20%C2%B7%20Android-59d0ff?style=flat-square">
  <img alt="Status: preview" src="https://img.shields.io/badge/status-preview-ff9e7a?style=flat-square">
</p>

---

## Why Aki

*Aki* (暁) means **dawn**. The idea is a browser that feels like the first quiet hour of the day: nothing shouting at you, nothing slowing you down.

- **It rests what you're not using.** Idle tabs go to sleep to free memory, and a small note tells you how much came back.
- **It blocks what follows you around.** uBlock Origin ships built in with a large filter set. Strict Enhanced Tracking Protection is on by default and locked on, in normal and private windows, with Total Cookie Protection. Gecko's cryptominer, fingerprinter and social-tracker blocking are on too. The protection level is fixed to Strict, so a few sites may break.
- **It opens somewhere nice.** A fast, switchable start page with its own search box, quick tabs and spaces.
- **It tells you what it does.** One Aki panel lists the features, each with an on/off switch or a button that actually does something.
- **It's open.** MPL 2.0, built on Gecko, no account needed.

> **Honest status:** Aki 2.0.1 is a **preview**. Features are written and tested in CI, and the ones marked Verified below were checked on a real build. Expect rough edges. The status tables below say exactly what is verified and what isn't.

## What you get

Status of each is in the [Status](#status) table: some are verified on a real build, others are built and awaiting that check.

| | |
| --- | --- |
| **Sleep Saver** | Rests idle tabs, shows "N tabs resting" and lets you undo it. |
| **Built-in ad and tracker blocking** | uBlock Origin bundled and on by default, plus strict Enhanced Tracking Protection (locked on) — Total Cookie Protection and Gecko's cryptominer/fingerprinter/social-tracker blocking. Blocks the ad-network requests we tested. See [what is not verified](#status). |
| **Spaces and vertical tabs** | Job, Work and Home spaces out of the box, with a clean sidebar that stays readable in dark and light. |
| **Start page themes** | Switch the look from Settings. Real data: quick tabs, spaces, recent sites. |
| **Aki panel** | One place for the privacy switches and quick actions: media hub, shelf, space snapshots, volume boost. |
| **Privacy by default** | Clean links (tracking parameters stripped), cookie-banner hiding, expiring permissions, safe downloads, password health. |
| **Chrome extensions** | Compatibility tooling (manifest check and CRX convert). |
| **Aki AI (optional, off by default)** | Ask about a page, summaries, tidy tabs. Nothing is sent anywhere until you turn it on and use it. |
| **Aki for Android** | The same calm browser on GeckoView, with uBlock Origin. |

## Download

Windows installer and Android APKs are on the [Releases page](https://github.com/MithunSidhaarth/akibrowser/releases).

- **Windows:** the branded **Aki setup** (a small Dawn-themed installer).
- **Android:** the **arm64** APK for any modern phone.

Builds are previews. The Windows installer is not code-signed yet, so Windows SmartScreen can warn; choose More info, then Run anyway. See [Code signing policy](#code-signing-policy).

### Uninstall (Windows)

1. Open Windows **Settings > Apps > Installed apps**, find **AkiBrowser** and choose **Uninstall**.
2. Your bookmarks, passwords and settings stay on the PC in case you reinstall. To remove them too, delete the `aki` folders in `%APPDATA%` and `%LOCALAPPDATA%`. This cannot be undone.

Setup also installs the **Mozilla Maintenance Service**, the update helper Firefox uses. Uninstalling Aki removes it when no other browser on the PC uses it.

## Status

Three levels, stated plainly:

- **Verified:** checked running in a real build.
- **Built:** written, in CI, compiles and packages, but not yet confirmed running.
- **Planned:** designed, not built.

| Area | Status |
| --- | --- |
| Rebrand, build identity, dead update URL (no auto-update from Zen infra) | Verified |
| Windows installer builds on CI (release, en-US, about 100 MB) | Verified |
| Android APK builds on CI (version 2.0.0) | Verified (not yet run on a device) |
| Readable sidebar in OS dark and light | Verified on test builds |
| uBlock Origin active, 400k+ network filters, blocks ad-network requests | Verified on test builds |
| Strict Enhanced Tracking Protection on by default and locked (normal + private windows); Total Cookie Protection; fresh and upgraded profiles both land on strict | Verified on build (CI run 51802416479, SHA 7c8c928) |
| Aki 2.0.1: version reads 2.0.1; the daily update check contacts only api.github.com and shows no popup; private windows show none of the normal profile's tiles, pins or quick list; no Donate button remains | Verified on build (CI run 52283508080, SHA 1f8f110; headless run, not yet tried by a person on a real desktop) |
| YouTube video ads | **Not verified** |
| Start page search box | Fixed, needs the final build to confirm |
| Sleep Saver actually resting tabs | Built, needs the final build to confirm |
| Aki panel, space switcher, window controls | Built |
| Aki AI | Built, off by default |
| Rewind, Page Watch, Capture studio, Ghost spaces, a speed "Booster" | **Not implemented** |
| User-set RAM/CPU cap, voice agent | Planned |

The full feature list with file maps is in [docs/aki-features.md](docs/aki-features.md).

## Open source

Aki is licensed under the [Mozilla Public License 2.0](./LICENSE). It is based on [Zen Browser](https://github.com/zen-browser/desktop), which is built on Mozilla Firefox. See [Credits and license](#credits-and-license).

## Contents

- [Why Aki](#why-aki)
- [What you get](#what-you-get)
- [Download](#download)
- [Status](#status)
- [Architecture](#architecture)
- [Build and run](#build-and-run)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [FAQ](#faq)
- [Code signing policy](#code-signing-policy)
- [Credits and license](#credits-and-license)

## Architecture

- **Engine:** Gecko, the Firefox engine, downloaded and built by [Surfer](https://github.com/zen-browser/surfer), the tool Zen uses to manage a Firefox fork.
- **This repository does not contain Firefox itself.** It holds the patches, branding, preferences, locale files and scripts that Surfer applies on top of a downloaded Firefox source tree.
- **Android** lives in [`android/`](android/README.md): a GeckoView app with its own build.
- **Changes versus upstream Zen:** all user-visible branding, the build identity (binary `aki`, profile folder `aki`, vendor Aki), update URLs pointed at a non-resolving `.invalid` host, the Aki "a" mark and wordmark, privacy defaults (Total Cookie Protection), bundled uBlock Origin, the start page, Sleep Saver, the Aki panel and the v2 privacy and media tools. Internal code names (`src/zen`, `zen.*` preferences, `Zen*` classes) are kept on purpose, so fixes from upstream Zen still merge cleanly.
- **Brand:** the mark is a single-story lowercase "a" in a sunrise gradient. See [docs/brand.md](docs/brand.md).

## Build and run

The local steps below are inherited from Zen; the local `npm run build`/`start`
flow has not been re-verified under the Aki name, so check the
[Zen docs](https://docs.zen-browser.app) if something differs. The cloud path is
further along: the **Windows installer builds successfully on CI** (the "Windows
installer (manual build)" GitHub Actions workflow; see
[docs/build-windows.md](docs/build-windows.md)), producing a release, en-US,
~100 MB installer.

**Requirements:** Git, Node.js and npm (see `.nvmrc`), Python 3 (see `.python-version`), and a Rust toolchain (see `rust-toolchain.toml`). A Firefox build needs a lot of disk space (tens of GB) and time.

**Linux**

```sh
git clone https://github.com/MithunSidhaarth/akibrowser.git
cd akibrowser
npm install
npm run init     # download Firefox source, import patches, bootstrap build deps
npm run build
npm start        # run the built browser
```

**Windows**

Use [MozillaBuild](https://firefox-source-docs.mozilla.org/setup/windows_build.html) and run the same commands from the MozillaBuild shell. Follow Mozilla's Windows build requirements first (Visual Studio build tools).

Other useful scripts: `npm run package` (create a distributable) and `npm run lint`. See `package.json` for the full list.

## Project structure

Directory names follow the upstream Zen layout:

| Path | What it is |
| --- | --- |
| `src/` | Source changes and patches applied to Firefox |
| `configs/` | Per-platform build configuration and branding |
| `prefs/` | Default browser preferences |
| `locales/` | Translation files |
| `scripts/`, `tools/` | Build and maintenance helpers |
| `docs/` | Developer docs: Aki features, rebrand, Chrome-compat, build/CI notes (plus some inherited from Zen) |
| `surfer.json` | Brand names, Firefox version and build options |
| `LICENSE` | Mozilla Public License 2.0 |

## Contributing

1. Open an issue first for anything large, so the direction can be agreed.
2. Fork the repository, make a branch, and keep each pull request focused.
3. Keep the license header on every source file you touch, and add it to new files.
4. Run `npm run lint` before opening a pull request.
5. Say how you tested the change, including the OS you tested on.

Issues and pull requests: <https://github.com/MithunSidhaarth/akibrowser>

## FAQ

**Is Aki usable today?**
It is a preview. The Windows installer and the Android app build on CI and we check them on real builds, but treat it as early software and keep your main browser around.

**Does it block ads?**
It blocks ads and trackers by default, using uBlock Origin, with strict Enhanced Tracking Protection (locked on, Total Cookie Protection included) as a second layer. We verified it blocks the ad-network requests we tested. We have **not** verified YouTube video ads, so we don't claim they're gone.

**Does it limit RAM?**
It rests idle tabs under memory pressure. A user-set hard RAM/CPU cap is Planned.

**Does it send my data anywhere?**
Aki talks to the sites you visit and to services a browser needs, such as safe-browsing lists and extension updates. Once a day Aki also asks GitHub whether a newer version exists (it installs nothing; turn it off in Settings). Optional features such as Aki AI only send something when you turn them on and use them. The default search engine is the one in your Settings.

**Which platforms?**
Windows and Android. Linux builds are a target. macOS is not a goal at the moment.

**Why base it on Zen instead of starting from scratch?**
Building a browser engine is not realistic for a small project. Zen already solves the Firefox integration and build pipeline.

**Is it affiliated with Zen or Mozilla?**
No. See [NOTICE](./NOTICE) and the credits below.

## Code signing policy

The Windows installer is not code-signed yet, so Windows SmartScreen warns on first run; choose More info, then Run anyway. Every release is built by GitHub Actions from this repository.

Free signing through the [SignPath Foundation](https://signpath.org) is being set up. Nothing is signed yet, and this section will say so when that changes. Once it is on, a person approves every signing request (approver: [Mithun Sidhaarth](https://github.com/MithunSidhaarth)).

Privacy: Aki connects to the sites you visit and to the services a browser needs to work safely, such as safe-browsing lists and extension updates. Once a day Aki also asks GitHub whether a newer version exists (it installs nothing; turn it off in Settings). Optional features that send anything elsewhere, such as Aki AI, only do so when you use them. Like Firefox, Aki also downloads two video plugins by itself after install: Widevine from Google (closed source, for streaming sites that need DRM; the DRM switch in Settings turns it off) and OpenH264 from Cisco. See the [privacy policy](https://akibrowser.tech/privacy).

## Credits and license

AkiBrowser is based on [Zen Browser](https://github.com/zen-browser/desktop) and its contributors, which is built on [Mozilla Firefox](https://www.mozilla.org/firefox/) and the Gecko engine.

Licensed under the [Mozilla Public License 2.0](./LICENSE). Upstream code keeps its original copyright and license notices.

AkiBrowser is not affiliated with or endorsed by the Zen Browser team or Mozilla. "Firefox" and "Mozilla" are trademarks of the Mozilla Foundation and are not used as the name of this product.
