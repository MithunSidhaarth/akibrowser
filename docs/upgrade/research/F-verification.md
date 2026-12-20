# F. Round-2 verification (research, 2026-12-20)

Researcher 1. Research only; no product code touched. Gecko target confirmed **Firefox 161.0.1** (`surfer.json:7-10`). Anything not settleable from sources is marked **needs-a-build** (or device). Quotes are from the cited pages; where a page needed JS and the quote came from a search extract, that is said.

## Summary (verdicts)
| # | Item | Verdict |
|---|---|---|
| 1 | `distribution/policies.json` + `extensions/` in a Surfer/Zen build | Mechanism works. **Surfer does not package it on Windows**; needs a packaging step. Windows seam = needs-a-build |
| 2 | `ExtensionSettings` `private_browsing`, force vs normal | `private_browsing` is a **separate key** (FF136+), force_installed does NOT imply it. Works on 161 |
| 3 | `general.useragent.override.<host>` | **MISMATCH: read by nothing.** AkiChromeUA and the Web Store UA pref are no-ops. Use `BrowsingContext.customUserAgent` |
| 4 | `ChromeUtils.requestProcInfo` per-tab memory | Feasible; per-process not per-tab (Fission). Aki uses a fixed 100 MB today |
| 5 | uBO on YouTube in GeckoView/Android 2026 | **PARTIAL / no clear 2026 evidence**; needs a device. Reviews show breakage waves |
| 6 | GeckoView 16 KB alignment | Satisfied by pinned 146 (fix landed 135); verify on the built APK |
| 7 | On-device ML runtime | **Experimental, pref-gated** (`browser.ml.enable`); Aki's summary is extractive tf-idf, not ML |
| 8 | nsIServerSocket / SessionStore / LoginBreaches | All **match**; Beam binds all interfaces by design; breach check is on-device |
| G | CI smoke tests on real builds | (a) feasible with caveats (b) feasible with caveats (c) not feasible as a gate, use local fixture (d) reuse ideas, avoid GPL/NC copies |

Two things for the plan: **#3 changes the Chrome Web Store flow** (it cannot work as written, and the manager already moved it to Labs), and **#1 + #2 together define the exact ad-blocking packaging** (policies.json + bundled signed xpi + `private_browsing:true`).

---

## 1. `distribution/` in a Surfer/Zen build
**Verdict: works-with-packaging-change.** Windows seam: needs-a-build.

Runtime mechanism (documented):
- Windows location: "create a directory called `distribution` where the EXE is located and place the file there." https://mozilla.github.io/policy-templates/ (UTF-8; backslashes in JSON paths escaped).
- `distribution/extensions/<add-on-ID>.xpi` is installed into each new profile and on Firefox update; users can still remove unless a policy blocks it; `extensions.installDistroAddons=false` disables it. https://support.mozilla.org/en-US/kb/deploying-firefox-with-extensions (quote from search extract; page needs JS).
- Signing: "All add-ons must be signed before they can be installed into Firefox's standard or beta versions." https://extensionworkshop.com/documentation/enterprise/enterprise-distribution/ . uBO's AMO xpi is signed. The same page calls ExtensionSettings policy "the recommended approach to installing add-ons automatically".

How Surfer packages (why it is not included today):
- `npm run package` -> `surfer package` (`package.json:21`, `windows-installer.yml:238-246`). Surfer's `src/commands/package.ts` runs `mach package` then copies results from `<objdir>/dist/`. It reads no `distribution/` folder.
- Firefox's `browser/installer/package-manifest.in` has no `distribution` entry (checked against the gecko-dev mirror), so `mach package` does not bundle one.
- Aki today: Linux only, `build/AppDir/distribution/policies.json` (update-disable keys) placed by the AppImage step (`.github/workflows/build.yml:601-617`). **Windows: nothing** (`windows-installer.yml` has no reference). No `distribution/extensions/` exists.

Packaging step for Dev 1: put the files in `<objdir>/dist/bin/distribution/` before `mach package`. Reliable route: a Surfer `src/` overlay plus a one-line `package-manifest.in` patch adding `@BINPATH@/distribution/`. Brittle fallback: unzip/repack the output (not recommended). **Exact manifest entry and survival through the 7z SFX payload: needs-a-build.**

**Constraint from G(a):** never add the `DisableDeveloperTools` policy, it disables Marionette/Remote Agent and so the CI smoke test.

## 2. `ExtensionSettings` on FF161
**Verdict: all keys work.** Source: https://firefox-admin-docs.mozilla.org/reference/policies/extensionsettings/
- `force_installed`: "Automatically installs the extension and prevents it from being removed by the user."
- `normal_installed`: "Automatically installs the extension but allows it to be disabled by the user."
- `private_browsing`: "Boolean that indicates whether this extension should be enabled in private browsing." Introduced Firefox 136 / ESR 128.8. **Separate key; force_installed does not imply it.**
- `install_url`: "As of Firefox 153, `install_url` is optional." (omitted = latest from AMO by ID).
- "As of Firefox 152, force-installed extensions are updated automatically unless `updates_disabled` is explicitly set to `true`."

Minimal snippet (uBO ID `uBlock0@raymondhill.net`, `src/aki/v2/aki-privacy.mjs:87`):
```json
{ "policies": { "ExtensionSettings": { "uBlock0@raymondhill.net": {
  "installation_mode": "force_installed", "private_browsing": true } } } }
```
Offline-first: also ship the AMO-signed xpi at `distribution/extensions/uBlock0@raymondhill.net.xpi` (policy download is network-dependent on first run). Keep `updates_disabled` omitted for auto-update. Live behaviour on the 161 build: needs-a-build.

## 3. `general.useragent.override.<host>`
**Verdict: MISMATCH. Per-host prefs are not read at all** (neither header nor `navigator.userAgent`).
- `nsHttpHandler::PrefsChanged` reads one pref: `// general.useragent.override` / `if (PREF_CHANGED(UA_PREF("override"))) { Preferences::GetCString(UA_PREF("override"), mUserAgentOverride);` where `UA_PREF(x)` is `"general.useragent." x`; `PREF_CHANGED` is an exact string compare, so a `.chromewebstore.google.com` suffix never matches. `nsHttpHandler::UserAgent(...)` takes no URI/host. https://searchfox.org/mozilla-central/source/netwerk/protocol/http/nsHttpHandler.cpp
- `Navigator::GetUserAgent` reads the browsing context's custom UA first, else only the global `general.useragent.override`. https://searchfox.org/mozilla-central/source/dom/base/Navigator.cpp
- History: per-domain override broke in FF25 and FF71 (bugs 933959, 1589607).

Aki call sites that are therefore no-ops: `src/zen/chrome-compat/AkiChromeUA.sys.mjs:23,72`; `src/zen/chrome-compat/AkiWebStoreInstall.sys.mjs:38`. The module's own header (`AkiChromeUA.sys.mjs:13-14`) flagged this as "to verify".

Correct options on 161:
1. **`BrowsingContext.customUserAgent`**: the only per-site mechanism current Gecko honours; affects both `navigator.userAgent` and the header (what DevTools RDM uses). Required for sites that sniff JS (the Web Store).
2. `http-on-modify-request` / `webRequest.onBeforeSendHeaders`: header only, does not fool JS sniffing.

## 4. `ChromeUtils.requestProcInfo()` (plan N2)
**Verdict: feasible.** https://searchfox.org/mozilla-central/source/dom/chrome-webidl/ChromeUtils.webidl
- `[NewObject] Promise<ParentProcInfoDictionary> requestProcInfo();`
- Parent: `pid`, `memory` (unsigned long long, "The value is in bytes", on Windows "the Commit Size"), `cpuTime`, `threads[]`, `children[]` (ChildProcInfoDictionary), `type`.
- Child: `pid`, `memory` (bytes), `cpuTime`, `childID`, `origin`, `type`, `threads[]`, `windows[]`.
- `WindowInfoDictionary`: `outerWindowId`, **`documentURI`** (not `docURI`), `documentTitle`, `isProcessRoot`, `isInProcess`.

Call: `const info = await ChromeUtils.requestProcInfo(); for (const c of info.children) { c.memory; c.windows.map(w => w.outerWindowId); }`. Map to a tab by matching `outerWindowId` to the tab's top browsing context.
**Caveat:** Fission shares one content process across same-site documents, so memory is per-process, not strictly per-tab. Report it only for single-tab processes or say "process" honestly. Attribution heuristic: needs-a-build.
Aki today: `src/aki/sleep-saver/AkiSleepSaver.mjs:29,79` hard-codes `ESTIMATED_MB_PER_TAB = 100`; `aki-sleep-stats.mjs:11` has an unused `estimateSavedMB(processBytes)` ready for real bytes.

## 5. uBO on YouTube, GeckoView / Firefox for Android (2026)
**Verdict: PARTIAL; no clear 2026 evidence it works now. Device test required.**
- (a) Same engine: Mozilla: "The webRequest API is not on a deprecation path in Firefox" and "Mozilla will maintain support for blocking WebRequest in MV3." https://blog.mozilla.org/addons/2024/03/13/manifest-v3-manifest-v2-march-2024-update/ . uBO guide: "The full extension also works on Firefox for Android." https://ublockorigin.com/firefox . Android has had its own lifecycle bugs (blocking listener may miss the initial page load, open bug 1526874). Bug 1645264 fixed redirects in FF79.
- (b) Reports: an AMO Android review dated Feb 2026 says it is "no longer working on YouTube, with videos failing to load"; another (Oct 1, 2025): "YouTube is blocking videos unless uBlock Origin is disabled". Source: https://addons.mozilla.org/en-GB/android/addon/ublock-origin/reviews/?score=1 (**from search summary; page itself did not load**, treat as indicative). No maintainer statement found.
- (c) Scope: "Blocking applies to websites in Firefox, including YouTube's website when supported by the current filters. It does not filter Chrome, the YouTube app, or other Android apps." and "blocking can change as YouTube updates its systems." https://ublockorigin.com/firefox . No dated source found on SSAI behaving differently on mobile.
- (d) Cadence: YouTube fixes live in "uBlock filters – Quick fixes"; auto-update follows the list's Diff-Expires, "currently set to around 5 hours". https://github.com/gorhill/uBlock/wiki/Dashboard:-Filter-lists . Any test result is valid only for that moment.

Device test must: use the FULL uBO, youtube.com **in the browser** (not the app), force "Update now" on lists first, test logged out and in, look for "player blocked / video won't load" not just "ad shown", repeat across several days. Ties to B finding: the Android app never calls `update()`.

## 6. GeckoView 16 KB page size
**Verdict: satisfied-by-pinned-version; verify on the built APK.**
- Pin: `geckoVersion=146.0.20251201000000`, CI passes newest stable (`android/gradle.properties:5-6`); dependency `android/app/build.gradle.kts:69-70`; `jniLibs.useLegacyPackaging = true` at `:63`; targetSdk 36 (`:13`); ABI splits `:22-29`.
- Mozilla: bug 1902288 "Add 16 KB Page Size support to Android", RESOLVED FIXED, target "135 Branch", adds `-Wl,-z,max-page-size=16384` in GeckoView's own toolchain flags. https://bugzilla.mozilla.org/show_bug.cgi?id=1902288 (final ldflags line not read).
- Play: "Starting February 1, 2027, if your app updates don't support 16 KB memory page sizes, you won't be able to release these updates." Apps must keep load segments at least 2**14. https://developer.android.com/guide/practices/page-sizes . Applies to 64-bit ABIs (arm64-v8a, x86_64); armeabi-v7a exempt.
- Compressed libs (`useLegacyPackaging=true`) sidestep the ZIP-alignment install issue; ELF alignment is the load-bearing check.

Check on the built APK, per 64-bit split: `check_elf_alignment.sh app-arm64-v8a-release.apk` (https://cs.android.com/android/platform/superproject/main/+/main:system/extras/tools/check_elf_alignment.sh) or `llvm-objdump -p libxul.so | Select-String LOAD` (every line `align 2**14`); `zipalign -c -P 16 -v 4 app-release.apk`; on a 16 KB device/emulator `adb shell getconf PAGE_SIZE` = 16384 and exercise the app. Pin a version in CI so this stays true.

## 7. On-device ML runtime
**Verdict: experimental / pref-gated; needs-a-build.** https://source.firefox.dev/docs/toolkit/components/ml/index.html
- Chrome API: `const { createEngine } = ChromeUtils.importESModule("chrome://global/content/ml/EngineProcess.sys.mjs"); const engine = await createEngine({ taskName: "summarization" });`
- Backend "based on Transformers.js and the ONNX runtime"; models fetched at runtime, not bundled. Gate `browser.ml.enable` (already in tree: `prefs/firefox/ai.yaml:18`); `about:inference` is Nightly-only; component described as experimental.
- Aki today: `src/aki/ai/aki-ai-text.mjs:214 summarize()` is extractive tf-idf, **not ML**. So "ML summaries" would be new.
- Unverified: reachable in release at 161; model download size/latency (counts against "very light"); model runs in the slimmed en-US build. Keep tf-idf as the fallback and label it honestly ("extract", not "AI").

## 8. API shapes flagged in C
- **nsIServerSocket (Beam): MATCH.** https://searchfox.org/mozilla-central/source/netwerk/base/nsIServerSocket.idl : `void init(in long aPort, in boolean aLoopbackOnly, in long aBackLog);` `void asyncListen(in nsIServerSocketListener aListener);` `onSocketAccepted(...)`, `onStopListening(...)`. "If true, the server socket will only respond to connections on the local loopback interface. Otherwise, it will accept connections from any interface." Aki: `src/zen/aki-v2/AkiBeamServer.sys.mjs:258-260` `init(-1, false, 8)` = **all interfaces, by design** (LAN-reachable; token + 10-min lifetime are the only guard). Beam is on the cut list anyway.
- **SessionStore: MATCH.** Methods exist: `getClosedTabData(aOptions)` (options object), `undoCloseTab(aSource, aIndex, aTargetWindow)`, `undoCloseById`, `forgetClosedTabById`, `forgetClosedTab`, `getCustomTabValue`, `setCustomTabValue`, `maybeDontRestoreTabs`. https://searchfox.org/mozilla-central/source/browser/components/sessionstore/SessionStore.sys.mjs . `aki-rewind.mjs:38,43` match. `aki-spaces-plus.mjs:327` `undoCloseTab(win, 0)`: method exists but the first param is now `aSource`; verify the arg in a build. (Rewind is cut anyway.)
- **LoginBreaches: MATCH, on-device.** https://searchfox.org/firefox-main/source/browser/components/aboutlogins/LoginBreaches.sys.mjs : `getPotentialBreachesByLoginGUID(logins, breaches)` returns a Map; breach list from RemoteSettings `fxmonitor-breaches`; comparison by `Services.eTLD.hasRootDomain(loginHost, breach.Domain)`; comment "we are NOT considering the username and password of that login". Only network step is pulling the public domain list; **no credentials leave the device**. Aki: `aki-privacy.mjs:32,251-256` correct.

---

## G. CI smoke tests on the real builds (plan 3b/3c)
Nothing here was run on an Aki build.

| | Verdict |
|---|---|
| (a) Windows headless + Marionette | feasible-with-caveats, needs-a-build |
| (b) Android emulator | feasible-with-caveats, needs-a-device/emulator |
| (c) YouTube from CI | **not feasible as a gate**; use a local fixture + uBO state; real YouTube stays the owner's device test |
| (d) Reusable tests | feasible-with-caveats; reuse ideas and the node engine, do not copy GPL/NC content into the MPL tree |

### (a) Windows
Repo facts: build runs on `ubuntu-24.04` and cross-compiles (`windows-installer.yml:31`); uploads only `aki-windows-installer` (`:329-340`); setup wrapper installs with `/S "/InstallDirectoryPath=<folder>"` (`tools/aki-setup/src/app.rs:430`); `windows-setup.yml:21-39` already downloads another run's artifact via `run-id` (copy the pattern). `configs/common/mozconfig` has `--disable-geckodriver` (fine) and `--disable-tests`, not `--disable-webdriver`, so Marionette is probably compiled in (UNVERIFIED).

geckodriver can drive a fork:
- `binary` = "Absolute path to the custom Firefox binary to use." https://developer.mozilla.org/en-US/docs/Web/WebDriver/Reference/Capabilities/firefoxOptions ; headless via `["-headless"]`.
- It version-checks the binary: reads `<dir>/application.ini` first (`[App] Version`), falls back to `--version` regex `Firefox[[:space:]]+(?P<version>.+)` (LibreWolf was rejected once, fixed FF121, bug 1836669). Aki puts `application.ini` next to `aki.exe`; very likely passes, never run.
- geckodriver **v0.37.1** (2026-07-20). Chrome context needs `--allow-system-access` ("required ... starting with Firefox 138"); in Selenium: `FirefoxService(service_args=["--allow-system-access"])`, `with driver.context(driver.CONTEXT_CHROME):`. Playwright cannot drive this (patched Firefox, no AddonManager).

Gotchas that fake a pass or fail:
1. **Marionette's recommended prefs override our shipped prefs** (e.g. `privacy.trackingprotection.enabled=false`, `extensions.installDistroAddons=false`, `extensions.update.enabled=false`, `browser.startup.page=0`). Pass `remote.prefs.recommended=false`, `extensions.installDistroAddons=true`, `extensions.update.enabled=true`, `extensions.autoDisableScopes=15`, `browser.startup.page=1` in `moz:firefoxOptions.prefs`, then assert shipped values. Higher-fidelity option: launch `aki.exe --marionette -no-remote -profile <dir>` yourself and attach with `geckodriver --connect-existing --marionette-port 2828` (Selenium tolerance UNVERIFIED).
2. **Welcome wizard is skipped when headless**: `src/zen/common/modules/ZenStartup.mjs:190-193` sets `zen.welcome-screen.seen` if `MOZ_HEADLESS`. A headed second pass (Windows runners are interactive) is needed to test it.
3. Policies: `Services.policies.status` should be 2 (ACTIVE). **Do not add `DisableDeveloperTools`.**
4. Private-window permission: `WebExtensionPolicy.getByID(id).privateBrowsingAllowed` or `(await ExtensionPermissions.get(id)).permissions.includes("internal:privateBrowsingAllowed")`. Shipped uBO 1.77.4 has no `incognito` key, so it must be granted explicitly (read from the AMO xpi).
5. Windows first start can be slow (bug 1732076: 95 s once). Warm-up launch, then the real run.
6. uBO arrives asynchronously: poll `AddonManager.getAddonByID` up to ~120 s.
7. Silent install: `/S`, `/InstallDirectoryPath=`, `/MaintenanceService=false`, `/RegisterDefaultAgent=false`; `/ExtractDir=` extracts without registry side effects (https://source.firefox.dev/docs/browser/installer/windows/installer/FullConfig.html). Use the `*.installer.exe`, not the `AkiBrowser-Setup.exe` WebView2 wrapper.
8. Runner `windows-2025`, public repo = free, 4 vCPU/16 GB. Estimated ~10 min (not measured); `timeout-minutes: 25`.

Recommended minimal setup: a **separate** `windows-smoke.yml` (`workflow_dispatch` with `installer-run-id`) so a flaky smoke never turns the ~1 h build red and old builds can be re-tested. Steps: download artifact -> silent install -> `pip install selenium` -> pinned geckodriver (add SHA-256) -> `smoke_windows.py` -> upload `geckodriver.log` + screenshot on failure. Asserts: `aki.exe` and `application.ini` present, `policies.json` present, `Services.policies.status==2`, uBO active + private-allowed, `xpinstall.signatures.required` true, `about:blank` loads, start page URL contains `aki-newtab`, still alive after 60 s.
**Fail-fast probe first:** `aki.exe --marionette -headless -no-remote -profile %TEMP%\p`, then `netstat -an` for port 2828. Nothing listening = Marionette compiled out, add `--enable-webdriver`.
Skeletons below are UNVERIFIED sketches, not run. Needs-a-build: `aki.exe` passes geckodriver's version gate; chrome-context calls (`openTrustedLinkIn`, `documentURI`) behave as written; `/S` returns when install completes; headless start is clean.

### (b) Android emulator
Repo facts: per-ABI splits (`build.gradle.kts:26`), minSdk 26, targetSdk 36. The latest Android run (48862385177, sha `544dfbf`) produced `aki-android-x86_64` (106 MB) containing `lib/x86_64/libmozglue.so` etc., so an x86_64 emulator can run it. Release APK is debug-signed (installable via adb) and not debuggable. `AkiApp.kt` creates `GeckoRuntime` in `Application.onCreate`, no `remoteDebuggingEnabled`. Ad-blocker status text is in the UI (`ui/Root.kt:420`, `ui/Settings.kt:126`, "on (<version>)" when ready) so it can be asserted from a UI dump. No PromptDelegate/download/persistence yet: checks 3-5 below only go green after Dev 2's P0.

- KVM: "Actions users of our 2-vCPU GitHub-hosted Linux runners will be able to make use of hardware acceleration" and the runner user must join the KVM group. https://blog.github.com/changelog/2024-04-02-github-actions-hardware-accelerated-android-virtualization-now-available/ . Public repos get 4 vCPU/16 GB Linux runners.
- `reactivecircus/android-emulator-runner@v2` (v2.38.0, 2026-07-05); README: "It is now recommended to use the Ubuntu (`ubuntu-latest`) runners which are 2-3 times faster". KVM step: `echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules`. Set `arch: x86_64` explicitly (default is x86). Recommended `api-level 35`, `target google_apis`, `profile pixel_7`; a second job with `google_apis_ps16k` would exercise 16 KB pages (check `sdkmanager --list` first). Boot time not measured; budget 3-5 min cold, `timeout-minutes: 30`.
- **Driver: plain `adb` + `uiautomator dump` + a host fixture server.** Mozilla names Espresso/UI Automator and recommends local pages (https://firefox-source-docs.mozilla.org/mobile/android/shared/android/testing.html). Optional phase 2: geckodriver `androidPackage` + the GeckoView config-file route (`am set-debug-app --persistent`, `/data/local/tmp/<pkg>-geckoview-config.yaml` with `args: [--marionette]`, `adb forward tcp:2828 tcp:2828`; https://source.firefox.dev/docs/mobile/android/geckoview/consumer/automation.html, which warns "You should only allow such configuration if your end-user opts-in"). Proven for `geckoview_example`, UNVERIFIED for Aki's custom Compose UI; needs no Aki code change.
- Test design: fixture on `:8000`, reached through `adb reverse tcp:8000 tcp:8000` and `http://localhost:8000/` (localhost is a secure context, so it survives the planned HTTPS-only). Page has ad-pattern resources (`/banner_ads/x.png`, `/adserver.js`), a control `/static/app.js`, a file input, a download link. Checks: (1) page load (server log + title in tab strip); (2) **uBO ready before first load**: ad URLs never hit the server log and the dump contains `uBlock Origin · on (`; (3) file prompt (tap, expect a `documentsui` package in the dump); (4) download (`adb shell ls /sdcard/Download/file.bin`); (5) tab restore (HOME, `am kill`, relaunch via `monkey`, title back in the strip; restore is lazy so do not require a server hit). Poll with timeouts, `disable-animations: true`, upload logcat, screencap and last UI dump on failure, re-run the failed phase once, cache the AVD snapshot after a stable run.

### (c) YouTube / ad pages from CI
**Not feasible as a gate.** Evidence is about yt-dlp/API clients, not a browser page load, and none names GitHub Actions as a confirmed block, so it is risk evidence only: yt-dlp issue 10128 "Sign in to confirm you're not a bot." (https://github.com/yt-dlp/yt-dlp/issues/10128) is tied by reporters to datacenter IP reputation; one unopened Reddit anecdote claims GitHub Actions was IP-blocked; GitHub says runner IPs come from a multi-cloud pool, so geography is unpredictable; EU signed-out visitors may hit `consent.youtube.com` ("Before you continue", `SOCS` cookie) and a fresh CI profile has none (https://www.ghacks.net/2020/09/27/how-to-deal-with-googles-and-youtubes-aggressive-popups-before-you-continue-sign-in/); Aki's `cookiebanners.service.mode=1` is not known to handle it. YouTube's ad insertion changes often, so a red/green result is not stable.

What CI **can** assert with no external dependency:
1. uBO installed, active, private-allowed (as in (a)).
2. uBO lists compiled: uBO's `getLists` message returns `netFilterCount`/`cosmeticFilterCount` (from a `moz-extension://<host>/3p-filters.html` page; whether WebDriver can navigate there and reach `vAPI` is UNVERIFIED; weaker fallback is `isActive` + fixture ad blocked).
3. A fixture ad request is blocked and attributable to uBO. The shipped uBO 1.77.4 xpi carries `assets/thirdparties/easylist/easylist.txt` and `easyprivacy.txt` offline. Running `@gorhill/ubo-core` 0.1.30 (GPL-3.0-or-later, dev-only) against them with origin `http://localhost:8000/test.html`: `/banner_ads/x.png` blocked by `/banner_ads/*$~xhr,from=~clickbd.com`; `/adserver.js` blocked by `/adserver.$~stylesheet,~xhr,from=~konograma.com`; `/ads/banner.gif`, `/adframe.js`, `/ads.js`, `/static/ads/ad.png` allowed. Use local paths, not Google hosts (Gecko's strict ETP also blocks `googlesyndication`, so that cannot prove uBO did it). Make it self-calibrating: a CI step runs the node engine over the bundled lists and fails if the chosen fixture path stops matching. Optional A/B: `addon.disable()` and reload, expect the hit to appear. Unverified: whether uBO filters `localhost`.
4. Fallback-layer prefs as shipped (with `remote.prefs.recommended=false`).

Cannot be asserted in CI (owner, real device, residential IP): actual YouTube blocking, SSAI, sponsored segments, the YouTube app, any "zero ads" claim. Keep an ad-test/YouTube page check as an informational log only; it must never fail the job nor be quoted as evidence. Third-party pages (d3ward/toolz, archived, CC BY-NC-SA 4.0; adblock-tester.com; canyoublockit.com) are informational only; do not copy toolz into the repo.

### (d) Reusable test material
| Source | License | Use |
|---|---|---|
| `@gorhill/ubo-core` 0.1.30 (https://github.com/gorhill/uBlock/tree/master/platform/npm) | GPL-3.0-or-later | Dev-only CI tool to pin fixture URLs to bundled lists. Never ship or vendor. |
| uBO `platform/npm/tests/` (`snfe.js`, `request-data.js`, `leaks.js`) | GPL-3.0 | Engine-level for uBO itself, low value. `request-data.js` imports `scaling-palm-tree/requests.json`, but the npm package of that name is a security holding package (v0.0.1-security): **do not `npm install` it**. |
| `brave/adblock-rust` tests incl. `data/ublock-matches.tsv` (https://github.com/brave/adblock-rust) | MPL-2.0 | Closest licence match; an (url, source, type, blocked, filter) matrix from uBO. Engine regression dataset, not needed for the browser path. |
| `ghostery/adblocker` | MPL-2.0 | Alternative corpus; not read in detail. |
| `adblockplus/testpages.adblockplus.org` | no LICENSE file found | Best concept: per-filter test pages + generated subscription list. Confirm licence before copying; uBO needs a custom-list import step (not investigated). |
| AdGuard tsurlfilter / AdguardFilters, adblockpluscore | GPL-3.0 | Engine-level; skip. |
| `uBlockOrigin/uBlock-issues`, uAssets | n/a / GPL-3.0 | No page-level test dirs found. |

Recommendation: the self-hosted fixture in (c) plus the node engine check covers what we need; import nothing else unless we want to test uBO itself.

---

## Appendix: job skeletons (UNVERIFIED, for Reviewer 1's harness)

### Windows `windows-smoke.yml`
```yaml
name: Windows smoke (real build)
on:
  workflow_dispatch:
    inputs:
      installer-run-id: { description: "Windows installer run id", required: true, type: string }
permissions: { contents: read, actions: read }
jobs:
  smoke:
    runs-on: windows-2025
    timeout-minutes: 25
    steps:
      - uses: actions/checkout@v5
      - uses: actions/download-artifact@v4
        with: { name: aki-windows-installer, run-id: "${{ inputs.installer-run-id }}", github-token: "${{ github.token }}", path: dl }
      - name: Silent install
        shell: pwsh
        run: |
          $i = (Get-ChildItem dl -Filter *.installer.exe | Select-Object -First 1).FullName
          $p = Start-Process $i -ArgumentList '/S','/InstallDirectoryPath=C:\Aki','/MaintenanceService=false','/RegisterDefaultAgent=false' -Wait -PassThru
          for ($t=0; $t -lt 60 -and -not (Test-Path C:\Aki\aki.exe); $t++) { Start-Sleep 2 }
          if (-not (Test-Path C:\Aki\aki.exe)) { throw "aki.exe missing (installer exit $($p.ExitCode))" }
          Get-Content C:\Aki\application.ini | Select-String '^(Name|Version|BuildID)='
          Test-Path C:\Aki\distribution\policies.json
      - name: Tools
        shell: pwsh
        run: |
          pip install selenium
          $v='v0.37.1'
          Invoke-WebRequest "https://github.com/mozilla/geckodriver/releases/download/$v/geckodriver-$v-win64.zip" -OutFile gd.zip
          Expand-Archive gd.zip -DestinationPath gd
      - name: Smoke
        shell: pwsh
        env: { AKI_EXE: 'C:\Aki\aki.exe', GECKODRIVER: '${{ github.workspace }}\gd\geckodriver.exe' }
        run: python tools/aki/sim/smoke_windows.py   # suggested path
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: smoke-logs, path: "*.log" }
```

### `smoke_windows.py` outline
```python
import os, time
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

UBO = "uBlock0@raymondhill.net"
PREFS = ["xpinstall.signatures.required", "network.cookie.cookieBehavior",
         "privacy.trackingprotection.enabled", "browser.startup.homepage", "aki.newtab.enabled"]

o = Options(); o.binary_location = os.environ["AKI_EXE"]; o.add_argument("-headless")
for k, v in {"remote.prefs.recommended": False,   # else Marionette overrides shipped prefs
             "extensions.installDistroAddons": True, "extensions.update.enabled": True,
             "extensions.autoDisableScopes": 15, "browser.startup.page": 1}.items():
    o.set_preference(k, v)
svc = Service(os.environ["GECKODRIVER"], service_args=["--allow-system-access", "--log", "debug"],
              log_output="geckodriver.log")
d = webdriver.Firefox(options=o, service=svc)
CHROME = """
const done = arguments[arguments.length-1], names = arguments[0], id = arguments[1];
(async () => {
  const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
  const { ExtensionPermissions } = ChromeUtils.importESModule("resource://gre/modules/ExtensionPermissions.sys.mjs");
  const rd = n => ({32:()=>Services.prefs.getStringPref(n),64:()=>Services.prefs.getIntPref(n),
                    128:()=>Services.prefs.getBoolPref(n)}[Services.prefs.getPrefType(n)]||(()=>null))();
  const a = await AddonManager.getAddonByID(id);
  done({ policies: Services.policies.status,
         prefs: Object.fromEntries(names.map(n => [n, rd(n)])),
         ubo: a && { active: a.isActive, version: a.version,
                     priv: (await ExtensionPermissions.get(id)).permissions.includes("internal:privateBrowsingAllowed") } });
})();
"""
deadline = time.time() + 120
while True:                                   # uBO arrives asynchronously
    with d.context(d.CONTEXT_CHROME):
        r = d.execute_async_script(CHROME, PREFS, UBO)
    if (r["ubo"] and r["ubo"]["active"]) or time.time() > deadline: break
    time.sleep(3)
assert r["policies"] == 2, r
assert r["ubo"] and r["ubo"]["active"] and r["ubo"]["priv"], r
assert r["prefs"]["xpinstall.signatures.required"] is True, r   # decision F
d.get("about:blank")
with d.context(d.CONTEXT_CHROME):
    d.execute_script("window.openTrustedLinkIn('about:newtab','tab')")
time.sleep(5)
with d.context(d.CONTEXT_CHROME):
    spec = d.execute_script("return gBrowser.selectedBrowser.browsingContext.currentWindowGlobal.documentURI.spec")
assert "aki-newtab" in spec, spec
time.sleep(60); d.title                       # still alive after 60 s
d.quit()
```

### Android `android-smoke.yml`
```yaml
name: Android emulator smoke
on:
  workflow_dispatch:
    inputs: { apk-run-id: { required: true, type: string } }
jobs:
  smoke:
    runs-on: ubuntu-24.04
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v5
      - uses: actions/download-artifact@v4
        with: { name: aki-android-x86_64, run-id: "${{ inputs.apk-run-id }}", github-token: "${{ github.token }}", path: apk }
      - name: Enable KVM
        run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm   # udevadm lines unverified
      - name: Fixture server
        run: nohup python3 android/ci/fixture_server.py > hits.log 2>&1 &   # android/ci/ does not exist yet
      - uses: reactivecircus/android-emulator-runner@v2
        with: { api-level: 35, target: google_apis, arch: x86_64, profile: pixel_7, emulator-boot-timeout: 600, script: bash android/ci/smoke.sh }
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: android-smoke-logs, path: "hits.log\nlogcat.txt\n*.png\n*.xml" }
```
`smoke.sh`: `adb install -r apk/app-x86_64-release.apk`; `adb reverse tcp:8000 tcp:8000`; `adb shell am start -a android.intent.action.VIEW -d http://localhost:8000/ app.akibrowser.android/.MainActivity`; then a `wait_for` helper polling `uiautomator dump` or `hits.log`.

## Impacts on the plan
1. **Ad blocking (G):** policies.json + bundled signed xpi + `force_installed` + `private_browsing:true` is the correct design; the Windows packaging seam needs a manifest patch and one CI build. Do not add `DisableDeveloperTools`.
2. **AkiChromeUA / Web Store UA (C-xx):** no-op on 161. If the Web Store installer stays in Labs it must use `BrowsingContext.customUserAgent`, or be dropped. Delete the dead per-host UA prefs and module claims.
3. **N2 measured memory:** doable via `requestProcInfo`; label it per process, or show nothing.
4. **N3 on-device summaries:** do not promise; experimental runtime, model download weight unknown.
5. **Android:** call `update()` on uBO, add the readiness gate, add `adb`-based emulator smoke after Dev 2's P0 delegates land; run the 16 KB check on the built 64-bit APKs.
6. **Claims:** "zero ads incl. YouTube" stays dropped (decision E); no 2026 primary evidence of uBO working on YouTube in GeckoView.

## Still needs a build or device (consolidated)
Windows `distribution/` packaging seam and landing in the 7z SFX; policies and uBO actually installed and private-allowed on a real 161 build; Marionette compiled in; geckodriver accepts `aki.exe`; chrome-context API behaviour; Fission attribution for per-tab memory; `browser.ml` reachable in release; `undoCloseTab(win,0)` arg shape; 16 KB alignment of the built `.so` files; uBO vs YouTube on a real phone; uBO filtering `localhost`; emulator boot time and flakiness; `google_apis_ps16k` availability; Marionette against Aki's Compose UI.

---

## H. GeckoView extension API facts for the Android ad-block branch (2026-12-20)

Checked in source at FIREFOX_146_0_RELEASE (the pinned GeckoView 146.0.20251201000000), 162.0.x and main. Current stable on maven.mozilla.org is 162.0.20261214154921. Nothing was run on a device. **Verification status:** Q2, Q3, Q5 passed an independent adversarial check. **Q1 and Q4 are research only: their adversarial verifiers failed (sign-in drop), so treat them as likely, not confirmed.** Full per-claim evidence lives in the workflow journals `wf_26ea8c3d-ed7` and `wf_ef4a8bd7-a61`.

### Q1 `WebExtensionController.update()`
- No newer version: resolves **null** (Javadoc: "If no update is available, null will be returned."). Not the same extension, no exception. Same at 146 and 162.
- **Null also means** offline, update-manifest error or timeout (60 s), `extensions.update.enabled=false`, or an update already downloading. So null is "nothing happened", not "up to date". The error branch never fires when the phone is fully offline.
- It rejects with `WebExtension.InstallException` only after an update was found: `ERROR_POSTPONED` (-101) if the extension has a `runtime.onUpdateAvailable` listener, `ERROR_USER_CANCELED` (-100) if `onUpdatePrompt` returns DENY, `ERROR_NETWORK_FAILURE` (-1) or hash/corrupt/file/signature codes on download.
- **uBO registers `runtime.onUpdateAvailable`**, so a found update normally comes back as ERROR_POSTPONED and installs at the next cold start. Dev 2's comment "null means there was no newer version" is wrong. Treat POSTPONED as success ("update staged").
- Works for the `resource://` install (it lives in the profile). uBO 1.77.4 has no `update_url`, so GeckoView uses `extensions.update.background.url` (versioncheck-bg.addons.mozilla.org). Private-browsing permission survives the update.
- Privacy note: each check contacts versioncheck-bg.addons.mozilla.org with the add-on id/version, app id/version, OS, ABI and locale.
- Edge: if the request cannot even be created, the parser only logs and the GeckoResult may never complete. Put a timeout on any wait for it.

### Q2 `setAllowedInPrivateBrowsing`
- Returns `GeckoResult<WebExtension>` ("the updated WebExtension instance"). Since 149 it is `@HandlerThread`: call from a thread with a Looper or it throws `IllegalThreadStateException`.
- It **reloads the add-on** (disable then enable) if it is active. Errors arrive as `EventDispatcher.QueryException` (string data), not `InstallException`.
- `MetaData` is an immutable snapshot, so the old object still says `allowedInPrivateBrowsing == false`. **Use the returned object.**
- The grant is persisted in the profile, survives updates and is re-applied at every start.
- **Reviewer's Blocker confirmed:** `ready()` ignores the result and opens the gate at once. Queued loads then run while uBO is shut down and restarted (no filtering in any tab), and private tabs stay unfiltered until the restart ends, for the whole session if the call fails. Fix: await it, use the returned object, then open the gate. (The Q4 run saw branch tip `4b50baa` already awaiting it; confirm that is the commit under review.)

### Q3 `PermissionPromptResponse(ok, ok, false)`
- Identical at 146 and 162. Three Boolean fields: `isPermissionsGranted`, `isPrivateModeGranted`, `isTechnicalAndInteractionDataGranted`. The call allows the install, stores the private grant (awaited) **before** uBO is written and started, so a fresh install is already private-allowed, and declines the optional data-collection permission (uBO 1.77.4 declares only required `["none"]`, so the third argument is never read).
- Any other add-on is cancelled with `ERROR_USER_CANCELED`. 4-argument `onInstallPromptRequest` since 141 (3-argument removed in 143); 4-argument `onUpdatePrompt` since 142 (old one removed in 144). `onUpdatePrompt` fires only when an update adds API permissions, origins or required data collection.
- The prompt is consulted for every `install()`, `resource://` included. Every API `AdBlocker.kt` uses has the same signature at 146, 162 and main; the only compile-relevant change is the 149 Looper check. The risks are behavioural (Q1, Q4).

### Q4 Timing windows where a load can run unfiltered (research only; device needed to settle)
1. **Fresh install:** `install()` resolves from `onInstallEnded`, which fires **before** uBO starts, and on first run uBO passes requests until its filter lists load. Pages the gate releases then are unfiltered. Open the gate on `AddonManagerDelegate.onReady`, not on the `install()` result.
2. **Reload by `setAllowedInPrivateBrowsing`**, and any immediate upgrade, leave a gap with no listener, which hits normal tabs too. Private loads are checked per request against the policy.
3. **Cold start:** Gecko holds only requests that hit uBO's persisted ("primed") blocking listener. Requests made before priming are not held (bug 1653237, NEW). A narrow race remains; only a device settles it.
4. **Minimal fixes:** await `setAllowedInPrivateBrowsing`; open the gate and run the late reload on `onReady`; never reload or update uBO while pages load, so take `maybeUpdate()` out of `ready()` and run it later and idle; accept or explicitly cover uBO's first-install pass-through.

### Q5 `onContentBlocked` and the Android blocked count
- With Aki's settings (STRICT, `cookieBehavior` ACCEPT_FIRST_PARTY_AND_ISOLATE_OTHERS = 5) `onContentBlocked` effectively means **"the URL classifier cancelled a network request"**: tracking, fingerprinting, cryptomining and email-tracking lists, and Safe Browsing subresources. Cookie-only blocks and Total Cookie Protection partitioning go to **`onContentLoaded`**. Identical at 146, 162.0.x and main.
- **Kotlin condition:** count only inside `onContentBlocked` (the existing `store.addBlocked(1)` is right under Aki's config), and never in `onContentLoaded`. No extra field check is needed or reliable: `getSafeBrowsingCategory()` is always NONE (the JS never sends `error`), `getCookieBehaviorCategory()` is almost meaningless per event, and `getEtpCategory()` does not exist. Label it "requests blocked by Aki's built-in protection".
- **Traps:** `category` is the bitwise OR of everything already logged for the page. If a `COOKIES_BLOCKED_*` bit ever appears (only with `cookieBehavior` 1-4), every later event on that page reports `isBlocking=true`. Only blocked trackers fire every time; fingerprinting, cryptomining and email-tracking blocks fire once per page, so the count is "at least".
- **uBO's own blocks are not in this count** (uBO blocks through webRequest, not the classifier). The count therefore covers Gecko's built-in protection only. Say so in the UI, or read uBO's badge via `ActionDelegate` / `Action.badgeText` (see ideas S1 Receipts).
- Social trackers: `setStrictSocialTrackingProtection(true)` is what blocks their requests, and Aki does not call it. Default STP only partitions their cookies.

### Needs a device
Q4 items 1-3; whether the gate opened on `onReady` closes the first-install pass-through; real `onContentBlocked` volume on an ad-heavy page; Q1 ERROR_POSTPONED flow with a real uBO update.
