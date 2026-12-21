# Design hand-off

Designer, 2026-12-20. State at the RC1 scope freeze (plan section 3d). Everything is a static mockup or an asset; nothing here has run in a build.

## Done, for RC1

| What | Where | For |
|---|---|---|
| Dawn dots spec (default) and Windows-in-Dawn alternative, Snap Layouts fallback | [`handoff-window-controls.md`](handoff-window-controls.md), look in [`desktop/window-controls.html`](desktop/window-controls.html) | Dev 1 |
| Icon package: every file at its build size, plus the replace and delete list | [`icon/package/`](icon/package/README.md) | Dev 1, Dev 2, Dev 3 |
| RC1 strings: welcome, ad-block states, Android dialogs, permissions, downloads, private, links, HTTPS | [`strings-rc1.md`](strings-rc1.md) | Dev 1, Dev 2 |
| Tokens (single source), computed contrast | [`tokens.css`](tokens.css), [`tokens-chrome.css`](tokens-chrome.css), [`contrast.md`](contrast.md) | All |
| North star, one mark, brand decisions | [`north-star.md`](north-star.md) | All |
| Icon, construction and rounds | [`icon/index.html`](icon/index.html) | Reference |
| Desktop chrome, icon set, panels (five ad-block states), motion | [`desktop/`](desktop/) | Reference |

## Written, deferred (plan section 3d)

| What | Where | State |
|---|---|---|
| Signature details: Dawn line, space light, shield fill, breathing tabs, dots waking | [`desktop/signature.html`](desktop/signature.html) | Spec with frames and cost; build later |
| Start page: five themes, empty states, phone sizes, recommendation (Quiet default, Columns replaces "Spaces", Harbour cut) | [`features/start.html`](features/start.html) | Ready for review; the pages are in `features/start/` |
| Feature page index | [`features/index.html`](features/index.html) | Start page ready, the rest listed as to come |

## Next, in order

1. Design-gate fix list from the Manager's review: apply to `build-desktop.mjs` and `lib.mjs`, rebuild, re-shoot.
2. Feature pages: Spaces, Resting tabs, Ad blocking (the five states are already in `panels.html`), Command bar, First run and launch, Private mode, Media, Android home and tab switcher.
3. Android: home in two styles, tab switcher, find in page, downloads, permission sheets, private look, widget. Read research B first.
4. Motivation board. Design index page linking everything.
5. Researcher 1's stand-out ideas, once they arrive.
6. Tell Dev 1 and Dev 2 once: the start theme "Spaces" is now **Columns** (id `columns`), and the Settings start-page list uses that name.

## How to rebuild

`cd docs/upgrade/design/_tools && npm install` (Playwright, needs its cached Chromium), then `node build-desktop.mjs`, `node build-start.mjs && node shoot-start.mjs`, `node build-features.mjs`, `node build-package.mjs`. `node contrast.mjs` exits 1 if any text pair fails AA. `node shoot.mjs <page> <png> 1440` renders one page and fails on console errors or horizontal overflow.
