# v2 Rail — review record (QA-1 Blocker → resolved)

Reviewer 1. Feature: the folding sidebar "rail" (`src/aki/v2/aki-rail.mjs`,
`aki-rail.css`, `aki-rail-columns.css`) + its QA harness (`tools/aki/qa/`).
Default **OFF** (`aki.v2.rail=false`). In the build at SHA `4e6bc1f`.

## Verdict trail

First pass: **HOLD** — 1 Blocker + 4 High. All were either flag-off-safe (the
rail ships OFF) or dev-only tooling (the QA harness is not in the binary), so
none could reach a user in this build; they were fixed before merge anyway.

| ID | Sev | Finding | Fixed by |
|----|-----|---------|----------|
| QA-1 | Blocker | Ad-block smoke exited 0 even with ad-blocking broken (false green) | `eacd08d` + `e944241` — smoke now asserts the 5 ad-block conditions and exits nonzero on any miss; `adblock-verdict.mjs` is a pure module with 16 self-tests |
| QA-2 | High | Filter-count only WARNed | folded into the QA-1 assert set (`eacd08d`) |
| QA-3 | High | 2 of 5 ad-block conditions unimplemented in smoke | implemented in the QA-1 assert set (`eacd08d`) |
| F1 | High | `setPref` unexported from `aki-v2-ui.mjs` → dead rail toggle | `476f0f8` (verified in source) |
| RAIL-01 | High | Clean-sidebar grid overrode the folded rail → 56px overlap | `7a3c940` — folded rail rules made `!important` |

My own follow-up findings (rail-polish, all fixed in `5ab4738` + siblings):
F2 fold choice now per-window (`5ab4738`); RAIL-02 load-line draw snapped to the
360ms band (`266344e`); RAIL-03 raw hex → dawn tokens (`27af909`); RAIL-04 3px
space edge AA-clamped ≥3:1 (`c2e0baf`).

## Ad-block gate

The QA-1 fix closes the one gate-relevant hole: the smoke harness can no longer
report green while ad-blocking is broken. The harness is dev tooling, not in the
shipped binary — the real gate is still the owner's-device test
(`adblock-test.md`). No ad-block condition was lowered.

## Build-verify (cannot be checked here)

- Rail fold/unfold at 1440px, manual fold persistence per-window.
- RAIL-01: folded rail actually wins over the clean-sidebar grid at 56px in a
  real window.
- The Marionette QA script (`742b55a`) against a real build.

Flag is OFF by default, so none of the above gates this build's shippability.
