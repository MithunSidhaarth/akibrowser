# Review: android/p0-1-adblock (Dev 2, Android P0 item 1)

Reviewer 1, 2026-12-20. Branch is local only, 5 commits on 544dfbf:
e4ff91e (CI unit tests), 7661830 (AdBlocker + ReadyGate + update), 2e9c855 (B15 shield copy), c03ad72 (B14 batched counter), dd285f1 (one-time reload after a late uBO).

**Verdict: NOT signed off. 1 Blocker, 0 High, 2 Medium, 5 Low.** Exit rule (zero Blocker/High) not met.

## Files read (every changed line)
`.github/workflows/android.yml`, `android/app/build.gradle.kts`, `AkiApp.kt`, `MainActivity.kt`, `adblock/AdBlockLogic.kt`, `adblock/AdBlocker.kt`, `browser/Browser.kt`, `data/Store.kt`, `ui/Root.kt`, `ui/Settings.kt`, `test/.../AdBlockLogicTest.kt`. I also read `Browser.kt` around `revive()` and `onContentBlocked` for context, and grepped every `loadUri`/`reload` call on the branch.

## Faults

| # | Sev | File:line | Rule broken | Fault | Fix |
|---|---|---|---|---|---|
| 1 | **Blocker** | `adblock/AdBlocker.kt` `ready()`: `if (!x.metaData.allowedInPrivateBrowsing) controller.setAllowedInPrivateBrowsing(x, true)` | plan.md ad-block gate condition 1 ("on in private windows, cannot silently fail"); quality-bar section 7 honesty | The `GeckoResult` from `setAllowedInPrivateBrowsing` is ignored. If it fails, uBO is off in private tabs and nothing tells the user. Status is set to `On(version)` and the gate opens **before** private permission is confirmed, so a private tab can load unfiltered while the UI says "uBlock Origin 1.77.4 is on". `extension` also keeps the pre-change object (stale `allowedInPrivateBrowsing`). | Chain it: await the private-browsing result, store the returned extension, and only then set `On` and call `gate.blockerReady()`. On failure use a distinct status (e.g. `On(version, privateTabs = false)`, label "uBlock Origin 1.77.4 is on, but not in private tabs") and add a JVM test for that label. |
| 2 | Medium | `browser/Browser.kt` `reloadUnfiltered()`; `AdBlocker.kt` `if (gate.blockerReady()) onLateReady?.invoke()`; `AkiApp.kt` `adBlocker.onLateReady = browser::reloadUnfiltered` | Manager's ruling: fail-open after 6 s is accepted only with a one-time reload that is **tested** | The decision is tested ("reload once, only if the gate opened first": `blockerReadyAfterTheTimeoutAsksForOneReload`, `aTimeoutAfterTheBlockerIsReadyChangesNothing`). But the reload itself is not: the choice of pages (`url.startsWith("http")`, Peek included, tabs with no URL skipped), the count in the toast, and the wiring have no test. | Move the page-selection rule into `AdBlockLogic.kt` as a pure function (e.g. `needsLateReload(url)`) and test http/https/empty/about:blank. Add the late-ready case to the Android emulator smoke test (see `ci-smoke-design.md`). Manager to decide if the emulator case can come later. |
| 3 | Medium (pre-existing, moved) | `AdBlocker.kt` `installFailed()` → `install(AMO_LATEST_XPI, fallback = false)` | plan.md workstream Dev 2 item 5 (pin uBO version + SHA-256, S8); quality-bar section 7 | If the bundled `.xpi` is missing or broken, the app quietly downloads whatever uBO version is "latest" on addons.mozilla.org. Browsing still works, so a broken build (missing asset) can't be seen from the app, and the version no longer matches the pinned one. Signature checks in GeckoView still apply, so this is not a security hole. | Keep the fallback, but say so: a log line plus a status/Settings line such as "installed from addons.mozilla.org". The Android CI must also fail if `assets/extensions/ublock.xpi` is missing or its SHA-256 doesn't match the pin. |
| 4 | Low | `ui/Settings.kt`: `"Tracking protection has blocked ${s.blockedTotal} trackers so far."` | quality-bar section 4 (copy correct) | Reads "1 trackers" when the count is 1. `shieldSummary` handles the plural; Settings doesn't. | Reuse the same plural rule (a small pure function next to `shieldSummary`, with a test). |
| 5 | Low | `ui/Root.kt` shield vs `ui/Settings.kt` | quality-bar section 4 (copy correct) | The word "trackers" means two different things. The shield counts distinct tracker **hosts** on the page (`tab.blocked` is deduplicated in `onContentBlocked`). The Settings total counts **block events** (`store.addBlocked(1)` per event). One tracker loading 20 resources shows as 1 in the shield and 20 in Settings. | Pick one unit, or word the Settings total as "blocked N tracker requests". |
| 6 | Low | `adblock/AdBlockLogic.kt` `lateReloadNote()` | quality-bar section 4 (one word out of place) | The toast says "Ad blocker was still starting". Every other line in this change names it "uBlock Origin". | "uBlock Origin was still starting; page reloaded". |
| 7 | Low | `data/Store.kt` `main`, `blockedFlushPending` | quality-bar section 2 (simple for a 2nd-year) | Both fields are declared mid-class, after the functions that use them. It works because Kotlin initialises properties in declaration order and nothing earlier calls `addBlocked`, but a junior moving code could break that. | Move them up with the other fields. |
| 8 | Low | B14 batching (`Store.addBlocked` / `flushBlocked`) | quality-bar section 6 (one runnable check for non-trivial logic) | No test. Dev 2 declared this. | Optional: a fake-clock test of "N events → 1 write". Acceptable as is if the Manager waives it. |

## Checked and OK
- Every page load on the branch goes through `gate.whenOpen`: `Browser.open()`, Peek, search-in-place (`MainActivity`). The `tab in tabs` / `peek === p` guards handle tabs closed while waiting.
- `revive()` (`Browser.kt:246`) loads without the gate. That is safe: a tab only has an `http` URL after a load ran, which needs the gate to be open already. **When session restore (Dev 2's P0 item 1, SessionState) lands, restored tabs must load through `gate.whenOpen`.** I will check for that.
- The 6 s timer is never cancelled. That is harmless: `open()` after `blockerReady()` runs nothing (tested by `aTimeoutAfterTheBlockerIsReadyChangesNothing`).
- Update cadence: due when never checked, after 12 h, or when the clock went back. The check is recorded before it runs, so an offline phone doesn't retry on every resume. Matches plan item 3 ("every 12-24 h").
- B15 copy is honest. It names tracking protection as the source of the count and never says a page was clean. B14 removes one disk write per block event, which meets the quality-bar 3b Android budget ("no disk write per network event").
- Fallback layer (plan condition 4): the `ContentBlocking` settings in `AkiApp.kt` are unchanged.
- MPL headers are present on the 3 new files. No secrets, no cleartext HTTP (the AMO URL is https), no new exported Android component.
- CI step runs under `defaults.run.working-directory: android` and is passed `-PgeckoVersion`. `testImplementation("junit:junit:4.13.2")` is test-only.
- Android budgets (3b): `AdBlocker` starts in `Application.onCreate` as the old code did. The gate delays the first *page load* (up to 6 s), not the first frame.

## Could NOT be verified here (say so to the owner)
- **No compile.** There is no Android SDK, Gradle or kotlinc on this machine, so the Gecko/Compose files were only read. First compile and first unit-test run will be CI after push.
- I did **not** rerun the JVM tests. The test file now has 16 `@Test`s (Dev 2 reported 12 before dd285f1). Dev 2 reports them green with kotlinc 2.4.21 + JUnit 4.13.2. Not reproduced by me.
- GeckoView API facts taken from the code, not checked against docs here: `WebExtensionController.update()` returning null when there is no newer version, update working for an extension installed from a `resource://` `.xpi`, and the meaning of `PermissionPromptResponse(ok, ok, false)` (moved unchanged). Needs a device or a GeckoView source citation.
- Whether uBO actually filters the first page after a cold start (readiness timing on a low-end phone): device or emulator only.

---

# Re-review at 33cf0a4 / f046c6d (Reviewer 1, 2026-12-20)
New commits since dd285f1: 4b50baa (private-tab Blocker), 33cf0a4 (pin + fallback status, review 3), f046c6d (batching test + Store tidy, review 7 and 8). Read: `AdBlocker.kt`, `AdBlockLogic.kt`, `AdBlockTestHooks.kt` (debug and release), `Browser.kt`, `Store.kt`, `WriteCoalescer.kt`, `Root.kt`, `Settings.kt`, both test files, `android.yml`, `build.gradle.kts`, `configs/distribution/ublock.json`. Still no compile and no test run here (no SDK, Gradle or kotlinc), so this is a code-reading sign-off only.

**Verdict: Blocker closed (by reading). Not signed off: 1 Medium new, 3 Low still open from the first review, 3 Low new.** Needs a build/emulator to verify the Gecko behaviour.

| Original | Status |
|---|---|
| 1 Blocker: private-tab result ignored | **Closed.** `allowInPrivate()` waits for `setAllowedInPrivateBrowsing`, the gate opens only after it settles, status carries `privateTabs`, label says "on, but not in private tabs", private tabs show a banner, and `retryPrivate()` runs on each start and resume. Tests: label, `uboMissingInPrivateTabs`. |
| 2 Medium: reload choice untested | **Closed for unit tests** (`needsLateReload`, 6 cases). Emulator case still required before the first release (tracked). |
| 3 Medium: silent AMO fallback | **Closed.** CI pins from `configs/distribution/ublock.json` (the same blob as Dev 1's, so no merge conflict), checks SHA-256, signature and version, and a new step verifies the pinned file inside all three release APKs; `fromFallback` shows "Installed from addons.mozilla.org, not the bundled copy." in Settings. |
| 4 Low: "1 trackers" in Settings | **Still open.** `Settings.kt:128` unchanged: `"... has blocked ${s.blockedTotal} trackers so far."` |
| 5 Low: hosts vs events | **Still open** (Manager ruled: requests everywhere, each count names its source). Shield counts hosts, Settings counts events, neither says which. |
| 6 Low: toast says "Ad blocker" | **Still open.** `AdBlockLogic.kt:147-148` unchanged. |
| 7 Low: Store field order | Closed. |
| 8 Low: B14 untested | Closed (`WriteCoalescerTest`, logic-level; the Handler delay is not tested, acceptable). |

## New faults
| # | Sev | Where | Fault | Fix |
|---|---|---|---|---|
| 9 | Medium | `AdBlocker.retryPrivate()`, `Root.kt` `PrivateAdBlockBanner` | When Gecko refuses uBO in private tabs the gate still opens, so a private tab loads **unfiltered**. If the retry later succeeds, the banner disappears but those private pages are not reloaded, so the user is told all is well while the open page is still unfiltered. The normal-tab late-ready path does reload; the private-retry path does not. | After a successful `retryPrivate`, reload private tabs that already loaded a page (`needsLateReload`), with the same toast and test as the late reload. |
| 10 | Low | `Root.kt` `PrivateAdBlockBanner` | Hard-coded `Color(0xFF2A2030)` instead of an `Aki.*` token (quality-bar 4: no magic numbers). | Use a token. |
| 11 | Low | `Root.kt` KDoc "Wording pending the Designer's final confirmation" | A note about unfinished work left in code (quality-bar 2: no TODO left behind). | Remove it, or record it in the plan, not in code. |
| 12 | Low | `.github/workflows/android.yml` `on.pull_request.paths` | A change to `configs/distribution/ublock.json` (a pin bump) does not trigger the Android workflow, so a bad pin on a PR is not built or checked. | Add `configs/distribution/**` to `paths`. |

## Verified by reading, still needs a build
`GATE_TIMEOUT_MS_OVERRIDE` is defined only in the `debug` build type and the release copy of `AdBlockTestHooks` returns null; CI fails the build if the field appears in the release `BuildConfig.java` (the `find` path pattern `*buildConfig/release/*` is a guess at the AGP layout; if it is wrong the step fails loudly, which is the safe direction). `setAllowedInPrivateBrowsing(...)` returning the updated extension and `update()` returning null when nothing is newer are GeckoView API facts Researcher 1 is citing in F section H; I will check them there.

---

# Section H fixes (Dev 2, 2026-12-20, commit e629754)

Landed on `android/p0-2-private-links` (stacked on the signed-off item-1 tip) to
avoid re-rebasing the merged item-1 branch; Reviewer 1 re-checks them inside the
item-2 diff. From `docs/upgrade/research/F-verification.md` section H:

- **Q1 — `update()` null:** a null `WebExtensionController.update()` result now
  means "nothing happened" (up to date / offline / errored / or a found update
  **staged** by uBO's `runtime.onUpdateAvailable` for the next cold start), not
  "no newer version". None of those is a failure. Old comment corrected.
- **Q4.4 — no update mid-load:** `update()` reloads the extension and drops
  in-flight filtering, so the `maybeUpdate()` call was removed from `live()`; it
  still runs on `onResume` (idle).
- **Q5 — count label:** now "Aki's built-in protection" (noun kept as
  "trackers" per Manager). Under strict ETP + `cookieBehavior=5`, an
  `onContentBlocked` event is a cancelled network request; cookie-only blocks go
  to `onContentLoaded`, so the count is honest. `AdBlockLogicTest` green (21).

## Named follow-up — TODO(device-verify): open the gate on `onReady`

**Deferred, Manager-approved (2026-12-20).** Q4.1 says the accurate readiness
signal is `WebExtensionController.AddonManagerDelegate.onReady`, not the
`install()`/`enable()`/`setAllowedInPrivateBrowsing` result — those resolve
before uBO's filter lists finish loading, so the first page after a cold start
can slip through unfiltered during list-loading. We did **not** switch the gate
to `onReady`: that API path is unverified on this machine (the Q4 verifier agent
died) and a wrong signature would break the first Android build. The Blocker is
already fixed (gate opens only after the private permission settles) and the
`GATE_TIMEOUT_MS` backstop guarantees browsing; `onReady` only narrows the
first-install passthrough window, which Q4.3 says only a device can settle.

**Action for whoever has a build/device:** confirm the `AddonManagerDelegate`
+ `onReady(WebExtension)` signature against the shipped GeckoView, then move the
`gate.blockerReady()` / late-reload trigger in `AdBlocker.live()` onto `onReady`
(coordinating with the private-permission-settled flag so the gate doesn't open
on a pre-`setAllowedInPrivateBrowsing` `onReady`). TODO comment is at
`AdBlocker.live()`.

**Release-notes line (for Reviewer 1 to fold into the RC1 "what is not verified"
list):** "Android ad-block gate opens on the 6 s timeout or when the private
permission settles, not on `onReady`. Unverified on a device."
