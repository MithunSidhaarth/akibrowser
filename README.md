<!--
   - This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at http://mozilla.org/MPL/2.0/.
   -->

# AkiBrowser

AkiBrowser is a desktop web browser for **Windows and Linux**, built on the Gecko engine (Firefox) and based on [Zen Browser](https://github.com/zen-browser/desktop). It is an early-stage, independent project.

> **Status: work in progress.** This repository is a rebrand of Zen Browser. Everything Zen ships today is inherited from upstream. The Aki-specific features listed below are **planned and not built yet**.

## Planned features

| Feature | Status |
| --- | --- |
| Built-in ad blocking | Planned |
| RAM limiter (cap per-tab / per-browser memory use) | Planned |
| Aki voice assistant | Planned |

Nothing in this table is available in any build yet.

## Based on Zen Browser

AkiBrowser is based on [Zen Browser](https://github.com/zen-browser/desktop) (MPL 2.0) and its contributors, which is in turn built on [Mozilla Firefox](https://www.mozilla.org/firefox/) and the Gecko engine. AkiBrowser is not affiliated with or endorsed by the Zen Browser team or Mozilla. "Firefox" and "Mozilla" are trademarks of the Mozilla Foundation and are not used as the name of this product.

## Building

The build system is inherited from Zen and uses [Surfer](https://github.com/zen-browser/surfer) with the settings in `surfer.json`. For the general flow (download the Firefox source, apply the patches, build), follow the upstream guide and replace the Zen names with Aki:

- Zen documentation: <https://docs.zen-browser.app>

Expect rough edges: parts of the tree still use Zen naming internally (binary name, app ID, internal strings, icons) and have not been renamed yet.

## Contributing

Open an issue or pull request on [GitHub](https://github.com/MithunSidhaarth/akibrowser/issues). Keep changes focused, and keep the license headers on every source file you touch.

## License

AkiBrowser is licensed under the [Mozilla Public License 2.0](./LICENSE). Code from Zen Browser, Firefox and other upstream projects stays under its original license and copyright notices, which must be kept in the source files.
