<!--
   - This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at http://mozilla.org/MPL/2.0/.
   -->

<p align="center">
  <img src="docs/assets/akibrowser-wordmark.svg" alt="AkiBrowser" height="88">
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="branding-src/aki-wordmark-white.svg">
    <img alt="AkiBrowser" src="branding-src/aki-wordmark.svg" width="520">
  </picture>
</p>

# AkiBrowser

A productivity-focused desktop browser for Windows and Linux, built on Gecko (Firefox).

> **Early stage.** Today the browser's behaviour comes from its upstream base. The Aki-specific features below are plans, not shipped work.

## Contents

- [Vision](#vision)
- [Roadmap](#roadmap)
- [The Aki assistant (concept)](#the-aki-assistant-concept)
- [Architecture](#architecture)
- [Build and run](#build-and-run)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [FAQ](#faq)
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

Status is stated honestly. "Done" means it is in this repository today.

| Item | Status |
| --- | --- |
| Standalone repository, single clean history, MPL 2.0 license kept | Done |
| Rebrand user-visible text, docs and CI to AkiBrowser | Done |
| Rename build identity: binary `aki`, app id `aki`, profile `~/.aki`, vendor, Flatpak id | Done |
| Update URLs point away from Zen (`.invalid` host + release links) | Done |
| Real Aki icons and logo ("Dawn arc" mark) | Done |
| Rename internal code names (`src/zen`, `zen.*` prefs, `Zen*` classes) | Not planned (kept for upstream merges) |
| Verified Windows and Linux builds under the Aki name | Planned |
| Vertical tabs + workspaces (from Zen base) | Working |
| Split-screen browsing (from Zen base) | Working |
| Privacy: strict built-in tracker/ad blocking (ETP, defaults on) | Partial |
| Privacy: cosmetic ad element-hiding (uBlock/Brave style) | Planned |
| Performance: auto-unload background tabs (defaults on) | Partial |
| Performance: user-set hard RAM/CPU cap + dashboard | Planned |
| Optional AI research/automation agent | Planned |

Nothing is marked "In progress" yet.

## The Aki assistant (concept)

This is a design idea, not a feature. None of it is implemented.

- **Voice:** you speak a request and Aki acts on it.
- **Page actions:** Aki could read the current page and perform steps such as filling a form or navigating, using the browser's own APIs.
- **Approvals:** Aki would ask before anything with side effects (sending, buying, submitting, deleting). You stay in control, and read-only help would not need approval.
- **Privacy:** details such as what runs locally and what leaves the device are undecided and will be written down before any build ships.

## Architecture

- **Engine:** Gecko, the Firefox engine, downloaded and built by [Surfer](https://github.com/zen-browser/surfer), the tool Zen uses to manage a Firefox fork.
- **This repository does not contain Firefox itself.** It holds the patches, branding, preferences, locale files and scripts that Surfer applies on top of a downloaded Firefox source tree.
- **Changes versus upstream Zen, so far:** all user-visible branding (window and About names, locale strings, installer and desktop entry), the build identity (binary name, app id, profile folder, vendor, distribution id, Flatpak id), update and release-notes URLs (pointed at a non-resolving `.invalid` host and this repo), placeholder icons, and CI (renamed, with Zen's scheduled jobs paused). Internal code names (`src/zen`, `zen.*` preferences, `Zen*` JavaScript classes) are deliberately kept so fixes from upstream Zen still merge cleanly. The browser's behaviour is otherwise upstream Zen.

## Build and run

These steps are inherited from Zen and have not yet been verified under the Aki name. Check the [Zen docs](https://docs.zen-browser.app) if something differs.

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
| `docs/` | Developer docs inherited from Zen |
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
Not as its own product yet. It is a rebrand of Zen Browser, and the build has not been verified under the Aki name.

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

## Credits and license

AkiBrowser is based on [Zen Browser](https://github.com/zen-browser/desktop) and its contributors, which is built on [Mozilla Firefox](https://www.mozilla.org/firefox/) and the Gecko engine.

Licensed under the [Mozilla Public License 2.0](./LICENSE). Upstream code keeps its original copyright and license notices.

AkiBrowser is not affiliated with or endorsed by the Zen Browser team or Mozilla. "Firefox" and "Mozilla" are trademarks of the Mozilla Foundation and are not used as the name of this product.
