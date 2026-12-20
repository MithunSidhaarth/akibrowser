# CI smoke on the real build: design (simulation layer 4, plus layer 5)

Reviewer 1, 2026-12-20. **Design only. Nothing here has run on an Aki build.**
Job skeletons and sources: `docs/upgrade/research/F-verification.md` section G and the appendix (Researcher 1). This file says **what must be asserted and how a pass is judged**. The skeletons say how to wire it.

## Ground rules
1. **Separate workflows.** `windows-smoke.yml` and `android-smoke.yml` use `workflow_dispatch` with an input run id, so a flaky smoke never turns the ~1 h build red and an old build can be re-tested. They download the artifact of that run. (Pattern: `windows-setup.yml:21-39`.)
2. **Same commit.** The smoke records the build's commit SHA (from `application.ini` / APK `versionName`) and the SHA-256 of the artifact it tested. The release notes quote these.
3. **YouTube is never a gate.** A YouTube or third-party ad-test page may be loaded and logged as "informational". It must never fail a job and must never be quoted as evidence. Only the owner's device test (`adblock-test.md`) decides YouTube.
4. **Every assertion prints PASS/FAIL with the observed value**, and the job uploads logs, a screenshot and the last UI dump on failure.
5. Pinned tools with SHA-256: geckodriver **v0.37.1**, `reactivecircus/android-emulator-runner@v2` pinned to a commit SHA, Selenium version pinned in a `requirements.txt`.

## A. Static CI check, runs on every push (cheap, add now)
- **Fail if any `policies.json` in the repo or the packaged build contains `DisableDeveloperTools`.** It breaks Marionette and the smoke test, and the plan forbids it. It is implemented locally in `tools/aki/sim` layer 1 (`static:policies-no-devtools-lock`). CI runs `node tools/aki/sim/run.mjs --layer=1`.
- Also from layer 1: signature enforcement not turned off in any pref YAML, update URL still `.invalid`, packaged paths exist.

## B. Windows (`windows-2025` runner, about 10 min estimated, `timeout-minutes: 25`)

### Setup
1. Silent install of the `*.installer.exe` (not the `AkiBrowser-Setup.exe` wrapper): `/S /InstallDirectoryPath=C:\Aki /MaintenanceService=false /RegisterDefaultAgent=false`. Wait for `C:\Aki\aki.exe`.
2. **Fail-fast probe:** `aki.exe --marionette -headless -no-remote -profile %TEMP%\probe`. If port 2828 is not listening within 60 s, fail with "Marionette not compiled in: add `--enable-webdriver` to mozconfig".
3. **Warm-up launch** once (Windows first start can take very long), then the measured runs.
4. Drive with **geckodriver v0.37.1 `--allow-system-access`** and Selenium, chrome context for privileged checks.
5. **Mandatory prefs** in `moz:firefoxOptions.prefs`, or Marionette silently overrides the prefs we want to assert: `remote.prefs.recommended=false`, `extensions.installDistroAddons=true`, `extensions.update.enabled=true`, `extensions.autoDisableScopes=15`, `browser.startup.page=1`. Without `remote.prefs.recommended=false` a pass is meaningless.

### Assertions (headless pass)
| # | Assert | Gate |
|---|---|---|
| W1 | `aki.exe`, `application.ini`, `distribution/policies.json` present | build |
| W2 | `Services.policies.status == 2` (active) | ad-block 1 |
| W3 | uBO installed and `isActive`, polled up to 120 s (it arrives asynchronously) | ad-block 1, 2 |
| W4 | uBO allowed in private windows: `ExtensionPermissions.get(id)` includes `internal:privateBrowsingAllowed` | ad-block 1 |
| W5 | uBO version == the pinned version in the repo | ad-block 1 |
| W6 | uBO installed from the **bundled** file, not a network download: no request to `addons.mozilla.org` in the network log during first start | ad-block 2 |
| W7 | `xpinstall.signatures.required == true` | decision F |
| W8 | Strict ETP as shipped: `browser.contentblocking.category == "strict"`, `network.cookie.cookieBehavior == 5`, `privacy.trackingprotection.enabled == true` | ad-block 4 |
| W9 | Start page: new tab's document URI contains `aki-newtab`, no console errors from it | start page |
| W10 | **Local fixture ad request blocked** (see section D) | ad-block 1 |
| W11 | Still alive after 60 s idle, no crash dump in the profile's `minidumps/` | stability |
| W12 | No request to a third-party host during the 60 s idle (network log) | 3b idle, privacy |

### Timing (quality-bar 3b, measured, recorded, gated on regression)
- **Startup:** `Services.startup.getStartupInfo()` gives `process`, `main`, `firstPaint`, `sessionRestored` timestamps. Record `firstPaint - process` and `sessionRestored - process` as the median of 3 warm runs. (UNVERIFIED that every field is populated in our build; record nulls as "not available" and do not fake a number.)
- **Aki modules' cost (< 50 ms budget):** needs an A/B build or a pref that skips loading the Aki window modules. That pref doesn't exist yet. **Ask for Dev 1:** one pref, `aki.modules.enabled` (default true, test-only), checked in `ZenPreloadedScripts.js`. Until then, compare against the previous smoke run's numbers and flag a regression > 50 ms as High.
- **New tab first paint (< 100 ms warm):** open `about:newtab` three times after warm-up. Read `performance.getEntriesByName("first-contentful-paint")` in the new tab's window (chrome page, parent process). UNVERIFIED that paint timing entries are exposed for chrome:// documents; fallback is `MozAfterPaint` timing measured from the chrome context.
- **Idle:** with one blank tab and the start page open, sample `ChromeUtils.requestProcInfo()` CPU time over 30 s idle. Parent-process CPU above a small threshold (to be set from the first green run) is a High fault (timers/polling).
- Numbers are written to `smoke-timing.json` and uploaded. The first green run sets the baseline. The job fails if a later run is > 20 % slower on the median.

### Headed second pass (Windows runners have a desktop)
Headless skips the welcome wizard (`ZenStartup.mjs:190-193`). Run once headed with a fresh profile to assert the welcome flow appears. Also assert that answering "No" to ad blocking disables uBO (plan item 2, "welcome NO must disable"), then re-enable it for the rest.

## C. Android (ubuntu-24.04, KVM, `timeout-minutes: 30`)
- `reactivecircus/android-emulator-runner@v2`, `api-level: 35`, `target: google_apis`, `arch: x86_64` (explicit), `profile: pixel_7`, `disable-animations: true`. Use the `aki-android-x86_64` APK artifact of the run id.
- Driver: plain `adb` + `uiautomator dump` + a host fixture server on `:8000` reached through `adb reverse tcp:8000 tcp:8000` (`http://localhost:8000` is a secure context, so it survives HTTPS-only).
- Before running, also do `./gradlew lint testDebugUnitTest` on the same commit (the build workflow already runs unit tests after Dev 2's e4ff91e).

| # | Assert | Gate | Ready when |
|---|---|---|---|
| A1 | APK installs, launches, first frame drawn | build | now |
| A2 | **uBO ready before first load:** cold start with a VIEW intent to the fixture; the fixture's ad URLs (`/banner_ads/x.png`, `/adserver.js`) never reach the server log; the control `/static/app.js` does | ad-block 2 | now |
| A3 | Status text in the shield/Settings dump reads "uBlock Origin <pinned version> is on" | ad-block 1, honesty | Dev 2 item 1 |
| A4 | **Private tab filtered:** open the fixture in a private tab; ad URLs never hit the log | ad-block 1 | Dev 2 item 1 (fix of Blocker 1) |
| A5 | **Late-ready reload:** make uBO slow (start with the emulator's network off and the bundled xpi forced to fail, or a debug-only delay flag); the page loads after 6 s; when uBO comes up, the page reloads once and the ad URL is not requested on the reload; toast shows once | Manager ruling on fail-open | Dev 2 item 1 |
| A6 | File prompt: tapping the file input shows `com.android.documentsui` | B1 | Dev 2 P0 delegates |
| A7 | Download completes: `/sdcard/Download/file.bin` exists | B1 | Dev 2 P0 |
| A8 | Tab restore: HOME, `am kill`, relaunch, tab title back in the strip (lazy: no server hit required) | B1 | Dev 2 P0 |
| A9 | External schemes: a `tel:`/`intent:` link only opens what the allow-list permits | B12 | Dev 2 item 2 |

Timing (3b Android: "cold start to first frame not slower than before the change"): `adb shell am start -W -n app.akibrowser.android/.MainActivity` gives `TotalTime`. Median of 5 cold starts (`am force-stop` between). Compare with the same job run on the previous release's APK in the same workflow run (A/B on the same emulator). Fail if > 10 % slower.

## D. Network sim (layer 5): the local ad fixture
- A tiny page served by the CI host with ad-pattern resources `/banner_ads/x.png` and `/adserver.js`, plus control `/static/app.js`. Use local paths, not Google hosts: strict ETP also blocks `googlesyndication`, so that would not prove uBO did it.
- **Self-calibrating step:** before the smoke, run `@gorhill/ubo-core` (dev-only, GPL, never vendored or shipped) over the EasyList files inside the **bundled** uBO xpi and fail if the chosen fixture paths stop matching. This stops a list update from quietly turning W10/A2 into a false pass.
- Optional A/B on Windows: disable uBO, reload, expect the ad URL to appear in the log. That proves the block came from uBO.
- Unverified: whether uBO filters `localhost`. If it doesn't, serve the fixture on a second loopback name mapped in the hosts file / `adb reverse` with a non-localhost host, and record the choice here.
- Not copied into the repo: d3ward/toolz (CC BY-NC-SA), GPL test data. Never `npm install scaling-palm-tree` (security holding package).

## E. What layer 4/5 still cannot tell us
Real YouTube (SSAI, sponsored segments, the YouTube app), residential-IP behaviour, low-end phone timing, GPU/driver-specific jank, and any "zero ads" claim. All of these stay with the owner's device test.
