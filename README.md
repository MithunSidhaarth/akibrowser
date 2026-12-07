<!--
   - This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at http://mozilla.org/MPL/2.0/.
   -->

<p align="center">
  <img alt="Aki Browser. A calm, private browser." src="branding-src/4-aki-banner.png" width="100%">
</p>

<p align="center">
  <a href="https://akibrowser.tech"><b>akibrowser.tech</b></a> &nbsp;·&nbsp;
  <a href="https://github.com/MithunSidhaarth/akibrowser/releases/tag/v1.0.0-preview.1"><b>Download for Windows</b></a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MPL 2.0" src="https://img.shields.io/badge/license-MPL--2.0-5d4181?style=flat-square"></a>
  <img alt="Platform: Windows" src="https://img.shields.io/badge/platform-Windows-d880ab?style=flat-square">
  <img alt="Engine: Gecko" src="https://img.shields.io/badge/engine-Gecko-f3a39f?style=flat-square">
  <img alt="Status: preview" src="https://img.shields.io/badge/status-preview-2d2556?style=flat-square">
</p>

# Aki Browser

**A calm, private browser.** Aki rests the tabs you aren't using, blocks what follows you around, and opens to a start page you'll actually like.

Free and open source. Built on Gecko, the Firefox engine. Windows today.

## Download

Get the Windows installer from the [latest release](https://github.com/MithunSidhaarth/akibrowser/releases/tag/v1.0.0-preview.1), or visit [akibrowser.tech](https://akibrowser.tech). This is a preview, so expect rough edges.

## What it does

- **Calm:** unused background tabs are rested to free memory, with a note showing how much.
- **Private:** strict tracker blocking is on by default.
- **A start page you'll like:** nine switchable themes, chosen in Settings.
- **Vertical tabs and workspaces, and split view,** inherited from the Zen base.
- **Extensions:** Chrome extension compatibility tooling and an "Add from Chrome Web Store" flow.

Several of these are written and build in CI but have not been click-through verified in a running build yet. The [Roadmap](#roadmap) shows exactly which.

## Open source

Aki is licensed under the [Mozilla Public License 2.0](./LICENSE). It is based on [Zen Browser](https://github.com/zen-browser/desktop), which is built on Mozilla Firefox. See [Credits and license](#credits-and-license).

## Contents

- [Vision](#vision)
- [Roadmap](#roadmap)
- [The Aki assistant (concept)](#the-aki-assistant-concept)
- [Architecture](#architecture)
- [Build and run](#build-and-run)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [FAQ](#faq)
- [Code signing policy](#code-signing-policy)
- [Credits and license](#credits-and-license)

## Vision

Most browsers treat memory use, ads and automation as add-ons. AkiBrowser aims to build three things in from the start:

1. **Less clutter:** strong built-in tracker/ad blocking on by default (cosmetic ad-hiding is Planned).
2. **Less bloat:** automatic tab unloading today; a user-set RAM/CPU limiter is Planned.
3. **An assistant you control (Planned):** an optional AI agent that can act on pages, with you approving what it does.

The project starts from Zen Browser because Zen already provides a polished Firefox-based browser and a working build system, so the work can go into the features above instead of the basics.

The name comes from *aki* (暁), "dawn". The mark is a single-story lowercase "a"
in a sunrise gradient; see [docs/brand.md](docs/brand.md). The browser ships
with this identity, though it is still early software.

## Roadmap
..
Status is stated honestly, with three levels:
- **Done** — in the repository and working (or, for plumbing, verified by tests/CI).
- **Built\*** — written and in the repository, and it compiles/packages in a
  successful build, **but has not been verified running in the browser yet**.
- **Working** — inherited from the Zen base and known to work.
- **Planned** — designed or intended, not built.

| Item | Status |
| --- | --- |
| Standalone repository, single clean history, MPL 2.0 license kept | Done |
| Rebrand user-visible text, docs and CI to AkiBrowser | Done |
| Rename build identity: binary `aki`, app id `aki`, profile `~/.aki`, vendor, Flatpak id | Done |
| Update URLs point away from Zen (`.invalid` host + release links) | Done |
| Aki "Dawn arc" icons and logo | Done |
| Rename internal code names (`src/zen`, `zen.*` prefs, `Zen*` classes) | Not planned (kept for upstream merges) |
| Windows installer builds on CI under the Aki name (release, en-US, ~108 MB) | Done |
| Verified Windows/Linux builds run correctly under the Aki name (click-through QA) | Planned |
| Vertical tabs + workspaces (from Zen base) | Working |
| Split-screen browsing (from Zen base) | Working |
| Privacy: strict built-in tracker blocking (ETP strict + Total Cookie Protection, defaults on) | Built\* |
| Privacy: cosmetic ad element-hiding (uBlock/Brave style) | Planned |
| Performance: auto-unload background tabs (defaults on) | Built\* |
| Performance: "Sleep Saver" — resting-tab states + "N tabs resting · ~X freed" note | Built\* |
| Start page: 9 switchable themes + Settings → Appearance picker | Built\* |
| Design distinction: dawn time-of-day accent, floating canvas, tinted space pills, spring motion | Built\* |
| Mac-style traffic-light window controls | Built\* |
| Chrome extensions: compatibility tooling + "Add from Chrome Web Store" flow | Built\* |
| Performance: user-set hard RAM/CPU cap + dashboard | Planned |
| Optional AI research/automation agent | Planned |

**\* Built** items are the key caveat: they are real code in this repo and a
successful CI build (run `47339049412`) compiled and packaged all of them, but
they still need a human to run the installer and confirm they behave as intended.
See [docs/build-verification.md](docs/build-verification.md) for the exact
confirmed-vs-needs-testing list.

## The Aki assistant (concept)

This is a design idea, not a feature. None of it is implemented.

- **Voice:** you speak a request and Aki acts on it.
- **Page actions:** Aki could read the current page and perform steps such as filling a form or navigating, using the browser's own APIs.
- **Approvals:** Aki would ask before anything with side effects (sending, buying, submitting, deleting). You stay in control, and read-only help would not need approval.
- **Privacy:** details such as what runs locally and what leaves the device are undecided and will be written down before any build ships.

## Architecture

- **Engine:** Gecko, the Firefox engine, downloaded and built by [Surfer](https://github.com/zen-browser/surfer), the tool Zen uses to manage a Firefox fork.
- **This repository does not contain Firefox itself.** It holds the patches, branding, preferences, locale files and scripts that Surfer applies on top of a downloaded Firefox source tree.
- **Changes versus upstream Zen, so far:** all user-visible branding (window and About names, locale strings, installer and desktop entry), the build identity (binary name, app id, profile folder, vendor, distribution id, Flatpak id), update and release-notes URLs (pointed at a non-resolving `.invalid` host and this repo), the "Dawn arc" icons and logo, and CI (renamed, with Zen's scheduled jobs paused and its publish jobs repo-gated off). Internal code names (`src/zen`, `zen.*` preferences, `Zen*` JavaScript classes) are deliberately kept so fixes from upstream Zen still merge cleanly.
- **New Aki features in the repository** (all **Built\***, i.e. they compile and package but are not yet click-through verified — see the Roadmap and [docs/aki-features.md](docs/aki-features.md)): strict privacy defaults and tab auto-unload; a 9-theme start page with a Settings picker; the "Sleep Saver" resting-tab experience; design-distinction touches (dawn time-of-day accent, floating content canvas, tinted space pills, one spring-motion curve); Mac-style window controls; and Chrome-extension compatibility tooling plus an "Add from Chrome Web Store" install flow ([docs/chrome-extensions.md](docs/chrome-extensions.md)). Beyond these, the browser's behaviour is still upstream Zen.

## Build and run

The local steps below are inherited from Zen; the local `npm run build`/`start`
flow has not been re-verified under the Aki name, so check the
[Zen docs](https://docs.zen-browser.app) if something differs. The cloud path is
further along: the **Windows installer builds successfully on CI** (the "Windows
installer (manual build)" GitHub Actions workflow; see
[docs/build-windows.md](docs/build-windows.md)), producing a release, en-US,
~108 MB installer.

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

**Is AkiBrowser usable today?**
Not as a finished product yet. It is a rebrand of Zen Browser with a growing set
of Aki-specific features in the repo (see the Roadmap). A Windows installer
builds on CI under the Aki name, but the Aki features have not yet been
click-through tested in a running build, so treat it as pre-release.

**Does it block ads or limit RAM now?**
Partly. AkiBrowser turns on Gecko's strict built-in tracking protection by
default, which blocks trackers, tracking ads, cryptominers and fingerprinters,
and it auto-unloads background tabs under memory pressure. Full cosmetic ad
blocking (hiding ad elements, like uBlock) and a user-set hard RAM/CPU cap are
still Planned — see [docs/product-roadmap.md](docs/product-roadmap.md).

**Which platforms?**
Windows and Linux are the targets. macOS is not a goal at the moment.

**Why base it on Zen instead of starting from scratch?**
Building a browser engine is not realistic for a small project. Zen already solves the Firefox integration and build pipeline.

**Is it affiliated with Zen or Mozilla?**
No. See [NOTICE](./NOTICE) and the credits below.

## Code signing policy

Free code signing for the Windows installer is provided by [SignPath.io](https://about.signpath.io), with a certificate by the [SignPath Foundation](https://signpath.org). Setup: [docs/code-signing.md](docs/code-signing.md).

- Committers and reviewers: Mithun Sidhaarth
- Approvers: Mithun Sidhaarth

Every release is built by GitHub Actions from this repository, and each signing request is approved by hand.

Privacy: Aki connects to the sites you visit and to the services a browser needs to work safely, such as safe-browsing lists and extension updates. Optional features that send anything elsewhere, such as Aki AI, only do so when you use them. See the [privacy policy](https://aki-website-murex.vercel.app/privacy.html).

## Credits and license

AkiBrowser is based on [Zen Browser](https://github.com/zen-browser/desktop) and its contributors, which is built on [Mozilla Firefox](https://www.mozilla.org/firefox/) and the Gecko engine.

Licensed under the [Mozilla Public License 2.0](./LICENSE). Upstream code keeps its original copyright and license notices.

AkiBrowser is not affiliated with or endorsed by the Zen Browser team or Mozilla. "Firefox" and "Mozilla" are trademarks of the Mozilla Foundation and are not used as the name of this product.
