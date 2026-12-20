<!-- This Source Code Form is subject to the terms of the Mozilla Public
     License, v. 2.0. If a copy of the MPL was not distributed with this
     file, You can obtain one at http://mozilla.org/MPL/2.0/. -->

# Aki source tree

This documents the Aki-specific code **as it is laid out today**. It is a map,
not a plan — nothing here changes paths. The planned cleanup into one tree is
`docs/upgrade/research/v2/folder-consolidation.md` (do not act on it without a
CI build).

Aki is a fork of Zen (a fork of Firefox/Gecko). Surfer copies everything under
`src/**` (except `.patch` files) onto a fetched Firefox tree, preserving the
path, then builds. So Aki code lives in two places for one reason: **how the
engine registers it.**

## The two halves of Aki

### 1. Window UI — `src/aki/**`
Per-window chrome: scripts, stylesheets and pages that run inside a browser
window. Served at **`chrome://browser/content/aki/…`** through
[`jar.inc.mn`](jar.inc.mn) (and [`newtab/jar.inc.mn`](newtab/jar.inc.mn)), both
`#include`d from `src/browser/base/content/zen-assets.jar.inc.mn`. Window
modules are loaded per window from `src/zen/common/ZenPreloadedScripts.js`;
stylesheets are linked in `src/browser/base/content/zen-assets.inc.xhtml`.

`src/aki/` has **no `moz.build`** — it is pure chrome, not engine modules.

| Folder | Purpose |
|---|---|
| `ai/` | Aki AI window UI: the AI panel/compose glue (`AkiAI.mjs`), text helpers. |
| `design/` | Design features 1/2/4 + space light: dawn accent, floating canvas, spring, `AkiDesign.mjs`, `aki-design.css`. |
| `launch/` | First-window launch reveal (Dawn mark). Motion/player/CSS, pure-logic motion unit-tested in `tools/aki/tests/launch-motion.test.mjs`. |
| `media/` | Media hub window UI. |
| `newtab/` | Start page: 9 themes, live-data bridge, thumbnails, its own `jar.inc.mn`. The largest folder. |
| `sidebar/` | Clean sidebar + space switcher CSS (`aki-sidebar.css`). |
| `sleep-saver/` | Sleep Saver window UI + the pure `aki-sleep-stats.mjs` (tested). |
| `v2/` | Aki v2 window UI: booster, shield, privacy, looks, tools, library, spaces-plus, and the pure `aki-v2-logic.mjs` (tested). |
| `welcome/` | Welcome-screen splash script + CSS. |
| `window-controls/` | Mac-style / Dawn window-control CSS. |

### 2. Process & parent-side — `src/zen/aki-*` and `src/zen/chrome-compat`
Profile stores and JSActors that run in the parent process, **not** per window.
Each folder has a `moz.build` and is listed in `src/zen/moz.build` `DIRS`.
Served at **`resource:///modules/aki/…`** (`EXTRA_JS_MODULES.aki`) and
**`resource:///actors/…`** (`FINAL_TARGET_FILES.actors`).

| Folder | `moz.build` ships | Serves as |
|---|---|---|
| `src/zen/aki-ai/` | `AkiRecallStore.sys.mjs`; actors `AkiAIChild/Parent.sys.mjs` | `resource:///modules/aki/`, `resource:///actors/` |
| `src/zen/aki-v2/` | `AkiStore.sys.mjs`; actors `AkiPageChild/Parent.sys.mjs` | same |
| `src/zen/chrome-compat/` | `AkiChromeConvert.sys.mjs` (also used by `tools/chrome-compat/`) | `resource:///modules/aki/` |

## Why the duplicate names
`src/aki/ai` ↔ `src/zen/aki-ai` and `src/aki/v2` ↔ `src/zen/aki-v2` are **not**
copies. They are the two halves of one feature: the `src/aki/*` half is the
window UI (chrome://), the `src/zen/aki-*` half is the parent-side store +
actors (resource://). They are split only because the engine registers chrome
and process modules through different mechanisms.

## Prefs
Aki prefs are YAML under `prefs/zen/aki-*.yaml`, compiled recursively by
`tools/ffprefs/`. Not part of this tree, but they gate most of the above.

## Verifiable here vs needs a build
Pure logic (`aki-v2-logic.mjs`, `aki-sleep-stats.mjs`, launch motion) is unit-
tested with `node --test "tools/aki/tests/*.test.mjs"` and linted by the sim
(`node tools/aki/sim/run.mjs --layer=1`). Everything that needs `chrome://` /
`resource://` serving, actors or prefs applied can only be verified in a real
build (CLAUDE.md §6, §8).
