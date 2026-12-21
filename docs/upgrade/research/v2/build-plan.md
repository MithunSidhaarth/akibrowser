# Aki v2.0 build plan (ordered)

Researcher 1, 2026-12-21. PLAN ONLY, no code started. v1.2 ships first. The CEO must see the Rail wireframe (`docs/upgrade/design/features/v2-layouts.html`) before W4 starts. Approved by the Manager: the CUT list, HIDE-behind-off-flags (add-on signature enforcement stays ON), Concept A "Rail", AI-off switch default OFF. Inputs: `feature-ideas.md`, `cut-and-keep.md`, `design-direction.md`.

Owner types: **Dev-D** desktop, **Dev-A** Android, **Designer**, **Reviewer**, **Researcher**. "Build" means it can only be verified in a CI build or on a device.

| # | Workstream | Owner | Depends on | Verify without a build | Needs a build / device |
|---|---|---|---|---|---|
| W0 | **First real CI build of the reduced set.** Everything after sha `d628691` has never been built. | Dev-D, Reviewer | v1.2 merged | Static checks only: `node --test` suites, pref YAML parse, `jar.inc.mn` entries resolve. | The build itself, `about:policies`, uBO enabled on first run. |
| W1 | **Cuts.** Delete Beam, Page Watch, Rewind, Side apps, typed-text rescue, cursor, F6, dev-port probe, GitHub/weather widgets, themes 4–17; remove every idle `setInterval` (list in `cut-and-keep.md`). | Dev-D | none (do first, shrinks the W0 surface) | `grep` shows no references left; each cut removes its jar/moz.build/pref entries; tests still green. | That startup still works with no dangling imports. |
| W2 | **Flag-off group.** Launch animation, dead-link rescue, Chrome Web Store installer, Recall/Tidy/Compare/TL;DR: default off. `xpinstall.signatures.required` set once, to enforce (true); fix the duplicate in `prefs/zen/chrome-webstore.yaml:18` vs `prefs/firefox/extensions.yaml:5`. | Dev-D | W1 | Pref YAML parses; one definition per pref. | That the off state is truly inert and the Web Store opt-in path still works. |
| W3 | **Import report** (idea 1). Per-category imported / skipped / why; CSV fallback for passwords; "close Chrome first". Spike on tab and pin import (idea 2) as a separate time-boxed task. | Dev-D; Researcher does the format spike | W0 | Unit tests for the report model and parsers (`tools/chrome-compat` pattern). | Real Windows Chrome/Edge profile import; Chrome 127+ app-bound encryption behaviour on Gecko 161. |
| W4 | **Session-restore guarantee** (idea 3). Visible "last session" list; crash-test script. | Dev-D | W0 | Logic tests for the list. | Kill-process and forced-update tests on a real build. |
| W5 | **The Rail** (Concept A, 56 px). Collapsible rail, spaces-only, title + domain in the URL, window-dot stack, 28 px drag fallback, `--space-edge` token, 1440 px breakpoint, remembered toggle. | Designer (tokens, CSS), Dev-D | CEO sees wireframe; W1; W0 | Contrast and token audits (`design/_tools`), static layout screenshots at 100/125/150%. | Windows drag regions and Snap Layouts, 1366×768 fit, hit targets ≥ 32 px via DOM walk, no dropped frames. Open: spaces-only vs tabs-in-rail (CEO). |
| W3b | **Start-theme validator + file import.** Fixed schema, clamp/reject rules, `aki-start-theme.json` import in Settings, `node --test` fuzz and rejection corpus. No ports. Pairs with the Designer for Settings wording. | Dev-D, Designer | none for the validator (can start before W0); import UI needs W0 | The validator and its tests run now with `node`. | Import UI, page applies values live, safe-mode reset. |
| W6 | **AI opt-in switch**: AI is DISABLED by default (Manager, 2026-12-21); a clean install shows no AI surface, one switch opts in. | Dev-D | W2 | Grep that every AI entry point checks the pref. | UI actually disappears; Android parity. |
| W7 | **Aki Bar + Receipts** (ideas S6, S1). Extend `ZenUBGlobalActions`, open tabs first scoped to the space; Receipts from uBO badge and `nsITrackingDBService`, no "time saved". | Dev-D | W5 (shares the bar), W0 | Unit tests for date math, unit conversion, IST fix, plural units. | Provider ranking and latency (< 100 ms open), badge reading. |
| W7b | **Start-theme MCP server (loopback).** Parent-process module on `nsIServerSocket`, `init` loopback-only, 4 tools, per-connection approval (default Allow once) + 128-bit token, Host/Origin checks, caps and rate limits, revocation list. Spec rules re-verified against the current MCP revision first (see `start-theme-mcp.md`). | Dev-D, Reviewer (security gate), Designer | W3b, W0 | Request-handling and auth logic via unit tests with fake sockets. | Real socket on Windows, a real MCP client, firewall behaviour, approval prompt. |
| W8 | **Android parity.** Same cuts, import guidance, AI-off switch, Receipts from `onContentBlocked` (section H of `F-verification.md`). | Dev-A | W1, W6 | Kotlin unit tests where no GeckoView is needed. | Everything GeckoView; device runs. |
| W9 | **Later, unscheduled.** Link routing, Pulse, extension-permission view, Download Guard phase 1, One dark mode, translation check. | any | W0 | n/a | n/a |

## Order and gates

1. W1 → W2 → W0 (build the reduced set), in parallel with design work on W5.
2. W3 and W4 after W0 is green; they need real profiles.
3. W5 only after the CEO approves the wireframe and W0 shows the sidebar/compact code still works.
4. Reviewer gate on every item: zero Blocker/High per `quality-bar.md`; any claim of in-browser behaviour stays "needs a build" until W0 proves it.

## Risks

- **W0 is the real risk.** Several weeks of work (the whole post-`d628691` set) has never been built. If it breaks, W3–W7 queue behind it.
- Chrome app-bound encryption may cap import fidelity; report what fails rather than promise.
- Tabs-in-rail is undecided; the Rail wireframe covers spaces only.

## Resolved

"AI-off switch": AI is disabled by default; one switch opts in (confirmed by the Manager).
