<!-- This Source Code Form is subject to the terms of the Mozilla Public
     License, v. 2.0. If a copy of the MPL was not distributed with this
     file, You can obtain one at http://mozilla.org/MPL/2.0/. -->

# Plan: one `src/aki/` tree (v2 cleanup)

**Status: PLAN ONLY. No files moved. Do not run this without a CI build.**
Moving engine-registered paths breaks the build silently if unverified.
Read `src/aki/README.md` first — it describes the current layout.

## Goal
Fold the three stray parent-side folders under `src/zen/` into `src/aki/`, so
all Aki code lives in one tree. Window UI already lives in `src/aki/**`; only
the parent-side stores + actors are elsewhere.

## Key fact that makes this safe-ish
Served URIs come from `moz.build` install rules and `jar.inc.mn`, **not** from
the source path. `EXTRA_JS_MODULES.aki` serves at `resource:///modules/aki/…`
and `FINAL_TARGET_FILES.actors` at `resource:///actors/…` wherever the source
sits. So **`resource://` and `chrome://` URIs do not change** — no consumer
import of those URIs needs editing. Only *source paths*, *`moz.build` `DIRS`
wiring*, and *one on-disk relative import* change.

## Move map (old → new)

| Old path | New path |
|---|---|
| `src/zen/aki-ai/AkiRecallStore.sys.mjs` | `src/aki/ai/AkiRecallStore.sys.mjs` |
| `src/zen/aki-ai/actors/AkiAIChild.sys.mjs` | `src/aki/ai/actors/AkiAIChild.sys.mjs` |
| `src/zen/aki-ai/actors/AkiAIParent.sys.mjs` | `src/aki/ai/actors/AkiAIParent.sys.mjs` |
| `src/zen/aki-ai/moz.build` | merged into new `src/aki/ai/moz.build` |
| `src/zen/aki-v2/AkiStore.sys.mjs` | `src/aki/v2/AkiStore.sys.mjs` |
| `src/zen/aki-v2/actors/AkiPageChild.sys.mjs` | `src/aki/v2/actors/AkiPageChild.sys.mjs` |
| `src/zen/aki-v2/actors/AkiPageParent.sys.mjs` | `src/aki/v2/actors/AkiPageParent.sys.mjs` |
| `src/zen/aki-v2/moz.build` | merged into new `src/aki/v2/moz.build` |
| `src/zen/chrome-compat/AkiChromeConvert.sys.mjs` | `src/aki/chrome-compat/AkiChromeConvert.sys.mjs` |
| `src/zen/chrome-compat/moz.build` | `src/aki/chrome-compat/moz.build` (unchanged content) |

`src/aki/ai/` and `src/aki/v2/` already hold the window-UI half; the files
above join them. They do not collide (different filenames).

## Reference edits required

1. **`src/zen/moz.build`** — remove `"aki-ai"`, `"aki-v2"`, `"chrome-compat"`
   from `DIRS`.
2. **New `src/aki/moz.build`** —
   ```python
   DIRS += ["ai", "v2", "chrome-compat"]
   ```
3. **New `src/aki/ai/moz.build`** and **`src/aki/v2/moz.build`** — the current
   `src/zen/aki-ai/moz.build` / `src/zen/aki-v2/moz.build` content verbatim
   (`EXTRA_JS_MODULES.aki += [...]`, `FINAL_TARGET_FILES.actors += [...]`).
   These coexist with the chrome `jar.inc.mn` in the same folder — a folder may
   have both a `moz.build` (process modules) and a `jar.inc.mn` (chrome).
4. **`src/aki/chrome-compat/moz.build`** — move as-is.
5. **Register `src/aki` in the build.** `src/browser/base/moz-build.patch`
   currently adds `DIRS += ["../../zen"]`. Add a sibling line
   `DIRS += ["../../aki"]` (or append to the same list). **This is the one edit
   that can silently drop every Aki process module if wrong — the whole reason
   this needs a CI build.** If `src/aki` is not in a reachable `DIRS`, the new
   `src/aki/moz.build` is never read and `resource:///modules/aki/…` /
   `resource:///actors/…` stop shipping.
6. **`tools/chrome-compat/convert-crx.mjs:29`** — the only on-disk relative
   import:
   `../../src/zen/chrome-compat/AkiChromeConvert.sys.mjs` →
   `../../src/aki/chrome-compat/AkiChromeConvert.sys.mjs`.

## What does NOT change
- Any `resource:///modules/aki/…`, `resource:///actors/…`,
  `chrome://browser/content/aki/…` string anywhere (see README for the list of
  files that use them). The install rules keep the URIs identical.
- `jar.inc.mn` entries, `zen-assets.inc.xhtml`, `ZenPreloadedScripts.js`,
  prefs, and every window-UI import — all already point at `src/aki/**` or at
  URIs, not at `src/zen/aki-*`.

## Verification (required before merge)
1. `node --test "tools/aki/tests/*.test.mjs"` and
   `node --test "tools/chrome-compat/tests/*.test.mjs"` green (catches the
   `convert-crx.mjs` import).
2. `node tools/aki/sim/run.mjs --layer=1` — 0 new faults.
3. **CI Windows installer build** must succeed, then a smoke check that:
   - Aki AI Recall, the v2 page actors and the chrome-compat shim still load
     (they are `resource://` — a missing `DIRS` entry shows only at runtime);
   - the start page, design, sleep-saver and window UI still render (chrome://
     half, should be untouched).
4. Grep after the move: `grep -rn "src/zen/aki-\|zen/chrome-compat" src tools`
   returns nothing.

## Risk
Low surface, high blast radius on step 5. Do it as its own branch, one commit,
and do not merge until a CI build is green — an unverified `DIRS` miss does not
fail the build, it just stops shipping the modules, and the features fail only
when a user opens them.
