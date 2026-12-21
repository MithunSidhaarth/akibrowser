# Harness baseline findings on `main` (sim layers 1-3)

Reviewer 1, 2026-12-20. From `node tools/aki/sim/run.mjs` on `main` @ 544dfbf.
These are **pre-existing** faults the harness records so a change that fixes them shows up, and a change that adds a new one fails. None is introduced by the upgrade work; they are the starting debt the plan already means to clear. Run output: 281 checks, 0 new faults, 18 known, 34 warn, 1 pending.

## Faults the developers should close (mapped to the plan)

| Sev | Where | Fault | Plan item |
|---|---|---|---|
| **High** | `src/aki/newtab/aki-live.js:201` | A `setInterval(…, 1000)` runs on **every** start page for its whole lifetime. Its body is a no-op unless a focus timer or media is running, but the timer still wakes once a second when the page is idle. Breaks quality-bar 3b "zero timers or polling when nothing is happening". The CEO explicitly asked for no lag. | Dev 1 item 5 (motion/perf) or item 8 (start themes). Fix: start the interval only when focus starts or media begins, clear it when both stop. |
| Medium | 38 non-compositor animations (`anim-noncompositor` in baseline.json), e.g. `aki-ai.css`, `aki-design.css`, theme HTML | Animate properties other than `transform`/`opacity` (height, border-radius, box-shadow, background-position, width). Breaks quality-bar 3. Many are in cut themes (go away on deletion); the ones in `aki-ai`, `aki-design`, `aki-welcome`, `aki-media` are kept. | Dev 1 item 5. |
| Medium | 12 infinite animations (`infinite-animation`), e.g. `aki-design.css:126` splash drift, `aki-welcome.css` float/shine, `aki-media.css:58` wave | `infinite` loops. Allowed only if they pause under reduced motion and are cheap; the splash drift and welcome float are decorative and run forever. | Dev 1 item 5; welcome/splash to review. |
| Medium | `aki-start-data.js:229`, `themes/launchpad.js:248`, Sleep Saver labels | Hard-coded "1.2 GB" / "0 MB" memory figures shown to people. Decision: no MB numbers unless measured (N2 via `requestProcInfo`, else no number). | Dev 1 item 3 (C-22). |
| Medium | `src/zen/aki-v2/AkiBeamServer.sys.mjs` (cleartext http, synchronous file input stream) | LAN http server + a sync `nsIFileInputStream`. **Beam is on the cut list**, so this goes with the deletion; flagged only so the deletion is verified. | Cut list (plan section 1). |

## Warnings (a human must read; the harness does not fail on these)
- `static:unbounded-heuristic`: 25 files with a `Map`/`Set` that is only added to, or listeners added and never removed. Most are page-lifetime (fine), but the kept window modules (`AkiMedia`, Sleep Saver, `aki-v2`) should prune on tab close / unload per quality-bar 3b. Worth one read each.
- `ads-wording`: every hit is a legitimate mention (e.g. "ad blocking"), none is a sponsored tile. Re-read on each change.
- `render:*:contrast`, `:sample-label`, `:cls`, `:overflow` on quiet/board/columns/launchpad: the render faults already in `android`-style baseline from the theme-matrix follow-up; all map to plan items 7 and 8.

## How the ratchet works (for the developers)
- A **new** hit of any rule fails the run. A hit that already exists on `main` is listed as KNOWN and does not fail, so you are never blocked by old debt you did not touch.
- If your change legitimately needs a flagged pattern, add it to `tools/aki/sim/allow.json` with a one-line reason (file `"*"` matches anywhere). The reviewer checks the reason.
- When you fix a baseline fault, the KNOWN entry simply disappears next run. The reviewer refreshes `baseline.json` with `node tools/aki/sim/run.mjs --layer=1 --update-baseline` and the git diff shows exactly which faults were cleared.

## Not covered here
See the "NOT simulated" block printed by `run.mjs` and `ci-smoke-design.md`: no Gecko engine, no Android compile, first paint is a Chromium proxy, fps and animation interruption are not measured, real data states are stubbed.
