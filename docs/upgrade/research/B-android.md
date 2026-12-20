# Research B: Aki for Android (GeckoView app)

Researcher slice B, 2026-12-20. Read-only audit of `android/` at `544dfbf` (HEAD of `main`).
Nothing here was compiled or run (no Android SDK, no device). Everything not proven by reading code or a cited source is tagged **UNVERIFIED (needs a build/device)**.
Paths are relative to `android/app/src/main/` unless they start with `android/` or `.github/`. `AkiApp.kt` = `java/app/akibrowser/android/AkiApp.kt`, `Browser.kt` = `.../browser/Browser.kt`, and so on.

## 1. Summary

1. **It is a good-looking shell, not yet a daily-driver browser.** `grep` finds no `PromptDelegate`, `PermissionDelegate`, `onExternalResponse`, `onFullScreen`, find-in-page, autofill or session-state code. So file upload, `<select>`, JS dialogs, camera/mic/location, downloads and video fullscreen very probably do nothing (effect UNVERIFIED, but Mozilla leaves these to the embedder). See B1 to B5.
2. **Tabs are memory-only** (`Browser.kt:61`). Android killing the process loses every tab. `onKill` reloads all killed background tabs at once and drops their state (`Browser.kt:220-229`).
3. **Privacy bug:** long-pressing a link in a *private* tab opens it in a normal, persistent session that is written to history (`Browser.kt:248`, `:120`). Typing in a private tab also sends keystrokes to Google suggest (`Search.kt:83`). Fix both before calling private mode private.
4. **uBlock Origin verdict: CANNOT TELL (leaning PARTIAL).** The install path is the documented one (Mozilla-signed xpi via `install()`, `resource:` URIs allowed). But there is no device evidence, no `update()` call (core never updates), no tab/action delegates, and the shield counter never sees uBO blocks. YouTube is unproven. See section 8.
5. **Release APKs are signed with a fresh debug key on every CI run** (`build.gradle.kts:50`, `android.yml:72-79`). Sideload users cannot update in place. The Play `.aab` path needs the upload-key secrets.
6. **Play readiness:** targetSdk 36 meets the Aug 31 2026 rule; the 16 KB rule (updates blocked from Feb 1 2027) needs an ELF-alignment check of the GeckoView libs. Engine freshness is a security duty: `gradle.properties:6` defaults to GeckoView 146 (Dec 2025). Missing: privacy policy, data-safety answers, in-app licences (uBO is GPL-3.0-only; the welcome splash derives from React Bits, MIT + Commons Clause).
7. **Home layouts:** honest (no fake data), but 5 styles is 3 too many. The "blocked" counters only count Gecko tracking-protection events. Shortcuts are letters or generic icons, with no favicons. The 1-second whole-screen recompose is a battery cost.
8. **Accessibility is weak:** the tab count and shield buttons have no labels, toggles have no switch semantics, touch targets are 44dp, and status-bar icon contrast is probably wrong in light system mode (`MainActivity.kt:29`).
9. **Good already:** no secrets in code or gradle, `allowBackup=false`, only the launcher activity is exported, widget PendingIntents are immutable, `about:config` is off, HTTPS is the default for typed URLs, per-space cookie containers, only-main-process Gecko start (`AkiApp.kt:49`).

## 2. Bugs and crash risks

Severity: **Blocker** = cannot ship as a public browser. **High** = data loss, privacy leak, or common-path failure. Medium and Low as usual.
"Effect UNVERIFIED" means the code gap is proven by reading and the runtime effect needs a device.

| ID | Sev | Where | Failure scenario | Fix direction |
|---|---|---|---|---|
| B1 | Blocker | No `GeckoSession.PromptDelegate` anywhere (grep). `Browser.kt:244-298` sets only Progress/Content/ContentBlocking/History/Navigation delegates | `<input type=file>` uploads, `<select>` dropdowns, `alert/confirm/prompt`, date pickers, HTTP-auth and `beforeunload` have no UI. The Javadoc only says these are `default` `@Nullable` methods, so the app must supply the UI ([PromptDelegate Javadoc](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoSession.PromptDelegate.html)). Effect UNVERIFIED | Implement `onAlertPrompt/onButtonPrompt/onChoicePrompt/onFilePrompt` (+ date/color/auth) with Compose dialogs and a SAF file picker. Size L |
| B2 | Blocker | No `PermissionDelegate`; `AndroidManifest.xml:7` declares only `INTERNET` | Web camera, mic, geolocation, notifications and DRM prompts are never shown, so Meet, Maps, WhatsApp Web calls and video-call sites fail. Effect UNVERIFIED | `PermissionDelegate.onContentPermissionRequest` and `onAndroidPermissionsRequest`; add `CAMERA`, `RECORD_AUDIO`, `ACCESS_*_LOCATION` only when the feature ships (Play justification needed) |
| B3 | Blocker | `ContentDelegate.onExternalResponse` not implemented (`Browser.kt:244-256`) | Downloads (APK, zip, docx, images "save as") do nothing. [Javadoc](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoSession.ContentDelegate.html): fired "when there is a response that cannot be handled by Gecko (e.g., a download)" | Hand the `WebResponse` to `DownloadManager` or an own service, notification (`POST_NOTIFICATIONS` on 13+), Downloads screen |
| B4 | Blocker | `Browser.kt:61` (`tabs = mutableStateListOf`), no `SessionState` use | Swiping Aki from Recents, or low-memory process death, loses all tabs, history position, scroll and form state. Settings and history survive | Persist `GeckoSession.SessionState` (from `ProgressDelegate.onSessionStateChange`) plus tab list to a file; restore lazily |
| B5 | High | `onFullScreen` not implemented (grep) | YouTube and video fullscreen buttons have no effect, or the page enters fullscreen with no UI to leave. Effect UNVERIFIED | `ContentDelegate.onFullScreen` → hide bars, `WindowInsetsController`, back exits fullscreen |
| B6 | High | `Browser.kt:248` `openPeek(link, tab.space)` → `:120` `newSession(space, false)`; `pinPeek` `:139` makes a non-private `Tab` | Long-press a link in a **private** tab: the Peek runs in the persistent space container (cookies kept, visit saved by `attach` → `HistoryDelegate` `:259-262`) | Pass `tab.private` through `openPeek`/`Peek`/`pinPeek` |
| B7 | High | `Browser.kt:220-229` `revive()`, called from `onCrash`/`onKill` `:254-255` | Under memory pressure Android kills content processes, `onKill` fires for each background tab and every tab immediately gets a new session and `loadUri` (reload storm, more memory use, more kills). A page that crashes on load loops forever. State is lost (the Javadoc says "no state is preserved") | Mark the tab "dead", restore on select from saved `SessionState`, add a retry cap/backoff |
| B8 | High | `build.gradle.kts:50`, `.github/workflows/android.yml:72-79` | Without secrets, the "release" APK is signed with the runner's auto-generated debug keystore. A runner has no persistent `~/.android/debug.keystore`, so each run has a different signer (UNVERIFIED, but standard AGP/GitHub behaviour). Installing build N+1 over N fails with a signature conflict | Use one stable signing key for sideload builds too (secret), or document "uninstall first" |
| B9 | Medium | `MainActivity.kt:28-33` calls `handle(intent)` on every `onCreate` | Activity recreation (not covered by `configChanges` at `AndroidManifest.xml:28`: `fontScale`, `locale`, `layoutDirection`, `colorMode` are missing) re-delivers the original VIEW intent and opens a duplicate tab | `if (savedInstanceState == null) handle(intent)`; add the missing `configChanges` |
| B10 | Medium | `Welcome.kt:39` `WebView(context)` | Devices with no or disabled WebView provider throw at first launch (`AndroidRuntimeException`), so the app never gets past welcome. UNVERIFIED | `runCatching`, skip welcome on failure |
| B11 | Medium | `MainActivity.kt:29` `enableEdgeToEdge()` default style + `res/values/themes.xml:7` | Default `SystemBarStyle.auto` picks icon colour from the *system* dark mode. In system-light mode status icons are dark on Aki's near-black `#0B0A10` (invisible). `HomeDaylight` is light but system dark-mode gets white icons. UNVERIFIED (needs device) | `enableEdgeToEdge(statusBarStyle = SystemBarStyle.dark(TRANSPARENT))`, flip per screen (light for Daylight) |
| B12 | Medium | `Browser.kt:274` `if (!uri.startsWith("http")) return null` | `tel:`, `mailto:`, `intent:`, `upi:`, `whatsapp:` links do nothing. Gecko has no Android intent launcher in GeckoView (Fenix uses its own app-links feature). UPI payment links matter in India. UNVERIFIED | Allow-list schemes, launch `Intent.parseUri` with `CATEGORY_BROWSABLE` and `selector=null`, confirm for non-http |
| B13 | Medium | `Browser.kt:282-285` (`TARGET_WINDOW_NEW` → `open(...)` + DENY), no `onNewSession` | `window.open` popups (Google/Microsoft sign-in, payments) get a fresh tab without an `opener`, so the postMessage handshake breaks. No popup blocker: a page can spawn unlimited tabs. UNVERIFIED | Implement `NavigationDelegate.onNewSession` returning a real session, cap/require user gesture (`request.hasUserGesture`) |
| B14 | Medium | `Store.kt:92` + `Browser.kt:216` | `addBlocked` does `SharedPreferences.apply()` for **every** block event. Ad-heavy pages fire hundreds. Queued writes make `Activity.onPause` wait (known ANR source) | Batch: count in memory, flush every few seconds or in `onStop` |
| B15 | Medium | `Root.kt:404`, `:420`, `Browser.kt:212-217` | Shield says "Nothing tried to follow you on this page" when uBO blocked 40 ads, because only Gecko `ContentBlocking.Delegate` events are counted. Honesty issue | Label "Gecko tracker blocks" or integrate uBO counts; never say "nothing" |
| B16 | Low | `Browser.kt:118-133` (Peek has no `NavigationDelegate`) | Focus lock and site rules are bypassed inside Peek (`:276-280` only on tabs) | Share one delegate factory |
| B17 | Low | `Browser.kt:78-85` + `:276-280` | A Focus-denied open leaves a blank selected tab | Check Focus before creating the tab |
| B18 | Low | `Root.kt:88-90` | `192.168.1.5:8080` has no letter TLD so it becomes a Google search. `localhost:3000` becomes `https://localhost:3000` (`toUrl`). `node.js`/`main.py` become URLs | Parse with `Uri`/IP regex; `http://` for localhost/IP |
| B19 | Low | `AkiWidget.kt:60-62` + `MainActivity.kt:50` | Widget search button sends `WEB_SEARCH` with no `QUERY`; `handle()` does nothing, so the app just opens | If no query, open the Search overlay |
| B20 | Low | `AkiApp.kt:41`, `:112-113` | `adBlockerStatus` is a plain `@Volatile String` (not Compose state), stuck on "installing" if install returns `null` | Make it `mutableStateOf`, handle `null` |
| B21 | Low | `AkiApp.kt:68-72` | No `crashHandler`: native Gecko crashes in the main process leave no log (the Java crash file at `:139-153` only catches Java exceptions) | `GeckoRuntimeSettings.Builder.crashHandler(Class)` ([Builder](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoRuntimeSettings.Builder.html)) |
| B22 | Low | `Store.kt:194-201`, `:224-230` | Every visit rebuilds the whole history JSON (up to 400 entries) on the main thread, file write is non-atomic, so a crash mid-write loses history | Room/SQLite or write-temp-then-rename on the IO thread |
| B23 | Low | `Browser.kt:78-89` | No tab cap or de-dupe; each quick-tab tap opens another tab | Cap and re-select existing |
| B24 | Low | `build.gradle.kts:15` vs tag-named releases (`android.yml:147`) | `versionName` is hard-coded `0.1.0`; release file says e.g. `0.1.0-preview.1` | Pass `-PversionName` from the tag |

## 3. Security

| ID | Sev | Finding | Evidence | Fix direction |
|---|---|---|---|---|
| S1 | High | **Engine freshness.** A browser's main risk is the engine. Local default is GeckoView 146.0.20251201 (a year old). CI floats to "newest stable" without a plan to ship each release. | `gradle.properties:6`, `android.yml:51-57` | Ship a Play/APK update every Gecko release (about 4 weeks), pin the version in git, Dependabot-style bump PRs |
| S2 | High | Private-mode leaks (Peek in persistent context; suggest requests outside Gecko; no `FLAG_SECURE`). | B6; `Search.kt:79-84`, `:195-202`; grep for `FLAG_SECURE` is empty | Pass private through; disable suggestions in private tabs; set `FLAG_SECURE` while a private tab is current (recents thumbnail, screenshots) |
| S3 | Medium | Search keystrokes go to Google by default over a plain `HttpURLConnection`, not Gecko. | `Store.kt:27`, `:53`, `:55` (suggestions default on), `Search.kt:195-202` | Default suggestions to off or to a privacy engine; disclose in the data-safety form |
| S4 | Medium | **No HTTPS-only mode.** `GeckoRuntimeSettings.Builder.allowInsecureConnections(int)` is the HTTPS-Only switch and is not set. | `AkiApp.kt:68-72`; [Builder](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoRuntimeSettings.Builder.html) | Set HTTPS-only (at least private tabs). Typed URLs already default to `https` (`Root.kt:90`) |
| S5 | Medium | Unvalidated URLs reach `loadUri`: `Browser.open` has no scheme guard. Handoff remote tabs (`Tabs.kt:97`), quick-tab URLs, widget tiles. `MainActivity.kt:49` does filter intents to `http*`. | `Browser.kt:78-89` | One guard in `open()`: `http/https/about:blank` only. `javascript:`, `file:`, `content:`, `intent:` are not handled anywhere else, so that is the single choke point |
| S6 | Medium | **Hand-off** sends every open tab URL (can hold reset or OAuth tokens) and title to a user-typed server. The bearer secret is a 6-character code in the URL path, no E2E encryption, server does not exist. | `Handoff.kt:40`, `:51-57`, `:67`; `Settings.kt:133-144` | Hide the feature until the server exists; then device-key pairing + E2E, strip query strings |
| S7 | Medium | **Safe Browsing** is requested (`safeBrowsing(DEFAULT)`) but may not function in a third-party GeckoView build. The Builder exposes no key setting. Do not claim it until tested. | `AkiApp.kt:66` | Device test with a Safe Browsing test page; if inactive, drop the claim. Disclose Google contact if active |
| S8 | Medium | CI supply chain: GeckoView version floats; uBO is fetched "latest" from AMO with no hash. The "signature check" only greps for the file name `META-INF/mozilla.rsa`, it does not verify. | `android.yml:54`, `:63-68` | Pin versions + SHA-256 in the repo; verify the PKCS#7 signature (or rely on GeckoView's own check at install, see section 8) |
| S9 | Low | Welcome page is Chromium WebView with JS enabled, a JS bridge and `file:///android_asset`. Navigation is blocked and `allowFileAccess=false`, content is bundled, so risk is low. | `Welcome.kt:41-48` | `WebViewAssetLoader` (https://appassets.androidplatform.net) instead of `file://` |
| S10 | Low | No network-security config / explicit cleartext flag. Targets ≥28 block cleartext by default for the app's own `HttpURLConnection` (Gecko traffic is not governed by it). | `AndroidManifest.xml:15-22` | Add `android:usesCleartextTraffic="false"` + NSC as documentation |
| S11 | Low | No `GlobalPrivacyControl` and no DoH (`trustedRecursiveResolverMode`). Both are Builder options. | `AkiApp.kt:68-72` | Enable GPC; offer DoH as a setting |
| S12 | Info (OK) | Only `MainActivity` exported (needed); widget receiver `exported=false`; `allowBackup=false`; widget PendingIntents `FLAG_IMMUTABLE` with explicit component; no secrets in `*.kt/*.kts/*.xml/*.properties` (grep); keystore comes from CI secrets; `about:config` and console output off; cookies isolated (`ACCEPT_FIRST_PARTY_AND_ISOLATE_OTHERS`). | `AndroidManifest.xml:17,24,52-55`; `AkiWidget.kt:59-61,80`; `build.gradle.kts:31-41`; `AkiApp.kt:65,70-71` | None |
| S13 | Info | R8 is on with only a WelcomeBridge keep rule. GeckoView ships its own consumer rules (assumed, UNVERIFIED). Crash log traces are obfuscated. | `build.gradle.kts:45-47`, `proguard-rules.pro` | Upload `mapping.txt`, test a release build on a device |
| S14 | Info | Clipboard is write-only (crash details, "Copy link"). No reads. | `Root.kt:288`, `Peek.kt:101` | None |
| S15 | Info | Custom Tabs: Aki implements no `CustomTabsService`, so other apps cannot use Aki as their in-app browser. That is a feature gap, not a vulnerability. | `AndroidManifest.xml` | Optional, L |

Intent filter summary: `VIEW http/https` (BROWSABLE), `WEB_SEARCH`, `SEND text/plain`. `content:` and `file:` VIEW are not registered, which is the safe choice.

## 4. Performance

| Area | Finding | Evidence | Direction |
|---|---|---|---|
| Cold start | `Application.onCreate` does everything on the main thread: two stores (SharedPreferences read + JSON parse for rules/quick tabs), `GeckoRuntime.create`, extension list, Browser, Handoff | `AkiApp.kt:51-78`, `Store.kt:47-82` | Move the runtime to first Activity use (a widget update or other broadcast currently boots Gecko just to draw a widget: `AkiWidget.kt:52`); add a baseline profile (no `profileinstaller` dependency now, `build.gradle.kts:68-79`) |
| Session pre-warm | No pre-created session; the first `open()` creates a session and loads | `Browser.kt:200-210` | Keep one spare opened `GeckoSession` ready after startup (S to M) |
| Memory | Unlimited tabs, background tabs keep their content, no eviction policy; reload storm on kill (B7); uBO adds an extensions process (size UNVERIFIED) | `Browser.kt:61`, `:220-229` | Keep N live sessions (e.g. 3-5), close others while saving `SessionState`; `onTrimMemory` hook |
| Jank | Whole Home recomposes every second for a `HH:mm` clock; Orb draws infinite animations; shield `LazyColumn` fine | `Home.kt:86`, `:227-229` | Tick per minute and only in the clock composable; honour system "remove animations" (UNVERIFIED how Compose infinite transitions behave) |
| I/O | History and SharedPreferences writes on the UI thread (B14, B22) | see above | Batch and move off main |
| Size | 3 ABI APKs via `splits` (APK path only); `.aab` has all three ABIs and Play serves one. `jniLibs.useLegacyPackaging = true` forces compressed, extracted libs: smaller sideload download, larger install and slower first run. No `localeFilters`. | `build.gradle.kts:22-29`, `:59-64` | Measure install size both ways on a device; keep legacy only for the APK flavour if it helps. Note the AGP docs say AGP ≥ 8.5.1 with uncompressed libs is the default 16 KB-friendly packaging ([page sizes](https://developer.android.com/guide/practices/page-sizes)) |
| Welcome | WebGL2 fluid simulation (`aki-splash.js`, 35 KB) in system WebView plus a second engine process, first run only | `Welcome.kt`, `assets/welcome/aki-splash.js` | Acceptable once; add a static fallback for low-end devices |

## 5. UX gap matrix vs a modern mobile browser

Status: present / partial / missing. Effort: S ≤ 2 days, M ≈ 1 week, L > 1 week.

| Feature | Status | Notes (file) | Effort |
|---|---|---|---|
| Tab switcher | partial | 2-column grid, placeholder tiles with host text, no thumbnails; `GridCells.Fixed(2)` even on tablets (`Tabs.kt:80`, `:137-143`) | M (`capturePixels` thumbnails + adaptive grid) |
| Swipe between tabs / tab bar gestures | missing | none | M |
| Pull to refresh | missing | only a reload button (`Root.kt:180`) | M |
| Dynamic (hide-on-scroll) toolbar | missing | fixed bottom bar eats viewport (`Root.kt:162-189`) | M |
| Find in page | missing | `GeckoSession` finder unused | S-M |
| Downloads manager | missing | B3 | L |
| PDF viewing | likely present | pdf.js is part of Gecko. UNVERIFIED in GeckoView; no UI for save/print | S (test) |
| Dark mode | partial | Aki UI is dark-only; web content follows system via Gecko (`preferredColorScheme` not set, `AkiApp.kt:68-72`); no force-dark | M |
| Tablets / foldables | partial | content capped at 560dp (`Home.kt:110`), `configChanges` handles resize (`AndroidManifest.xml:28`), no orientation lock (good), but no multi-pane, fixed 2-col tabs | M |
| Accessibility | partial/weak | see below | M |
| Edge-to-edge (target 36) | present | `enableEdgeToEdge()` + insets padding (`MainActivity.kt:29`); bar icon colours need work (B11) | S |
| Predictive back | partial | `BackHandler` used (`Root.kt:106-113`); targetSdk 36 enables system back animations. [Android 16 behaviour changes](https://developer.android.com/about/versions/16/behavior-changes-16) (not fetched, from memory). Custom in-app animation for the sheets missing | S |
| Share | present | menu share sends the URL as text (`Root.kt:341-344`), plus SEND receiver | - |
| Open with / handle files | missing | no `text/html`, `application/pdf` VIEW filters, no "open in app" | S-M |
| Default-browser role | partial | intent filters qualify (`AndroidManifest.xml:34-40`), but no `RoleManager` request button anywhere | S |
| Reader mode | missing | GeckoView has no built-in UI | L |
| Translations | missing | Gecko has an on-device translation engine, no UI here (API presence UNVERIFIED for this version) | L |
| Autofill / passwords | missing | no `Autocomplete`/`Autofill` delegates. "Each space keeps its own logins" (`Settings.kt:83`) means cookie sessions only, not a password manager | L |
| Private mode | partial | works as private sessions, but leaks (B6, S2/S3), no private home, no `FLAG_SECURE` | M |
| Permissions UI | missing | B2 | L |
| File upload / dialogs | missing | B1 | L |
| Fullscreen video, PiP, media notification | missing | B5; no `supportsPictureInPicture` in the manifest | M-L |
| Bookmarks | missing | only per-space quick tabs | M |
| History UI | partial | search only; no list, no per-entry delete; only a per-space clear (`Settings.kt:129`) | S-M |
| Clear browsing data | partial | history only, no cookies/cache/site data | S |
| Session restore | missing | B4 | M |
| Long-press menu (copy/share/save image/open in new tab) | partial | links only → Peek (`Browser.kt:246-249`) | M |
| Desktop site toggle, text zoom | missing | UA mode fixed to mobile (`Browser.kt:206`); `fontSizeFactor` unused | S |
| Keyboard shortcuts / hardware keyboard | missing | | S |
| Backup / device transfer of settings | missing | `allowBackup=false` (a deliberate privacy choice, but loses settings on a new phone) | S |
| Localisation | missing | strings are hard-coded in Kotlin; `android:label="Aki"` literal (`AndroidManifest.xml:20`); clock is 24h-only (`Home.kt:80`) | M |

Accessibility detail:

| Item | Evidence |
|---|---|
| Tab-count and shield buttons announce no purpose (TalkBack reads the digit) | `Root.kt:193-208`, `:223-228` |
| Toggles lack `Role.Switch`/state | `Settings.kt:169-178` |
| Icon buttons are 44dp (guideline 48dp) | `Root.kt:213` |
| Toast and Focus messages are not live regions | `Root.kt:257-267` |
| Fixed-height rows (46-56dp) clip at 200% font scale. `fontScale` is not in `configChanges`, so a change recreates the activity (B9) | `Root.kt:170`, `:322` |
| Text colours `Aki.Faint` `#8D879A` on `#0B0A10` computes to about 5.7:1 (passes AA) | `Theme.kt:36-39` |

## 6. Play-store readiness checklist

| Item | Status | Evidence / source | Action |
|---|---|---|---|
| targetSdk vs requirement | OK | `targetSdk = 36`, `compileSdk = 37` (`build.gradle.kts:8,13`). Google: new apps and updates must target API 36 from Aug 31 2026 ([target-sdk](https://developer.android.com/google/play/requirements/target-sdk)). Expect API 37 for Aug 2027 (pattern, UNVERIFIED) | Track |
| 16 KB page size | **UNVERIFIED** | Rule: apps targeting 15+ must support 16 KB on 64-bit; from **Feb 1 2027** updates without it cannot be released ([Android docs](https://developer.android.com/guide/practices/page-sizes)). Mozilla landed 16 KB linker flags in Firefox 135 (bug [1902288](https://bugzilla.mozilla.org/show_bug.cgi?id=1902288)) and more for Play in bug [1981506](https://bugzilla.mozilla.org/show_bug.cgi?id=1981506). A Tor issue reports a start-up crash in 16 KB mode inherited from Mozilla bug 1959478 (status not read) | Run `check_elf_alignment.sh` on the arm64 APK, boot a 16 KB emulator or Pixel developer option, run the app. Add as CI step |
| AAB | Built only when upload-key secrets exist (`android.yml:84-94`) | `.aab` step skipped otherwise | Create the upload key; do first Play internal test |
| New-account testing rule | check | Play requires closed testing for new personal accounts (policy from memory, UNVERIFIED) | Confirm in Play Console |
| Data safety form | todo | see data table below | Draft and file |
| Privacy policy URL | missing | none in repo or app | Publish on akibrowser.tech; must cover Gecko/Mozilla service calls, Google suggest/Safe Browsing, uBO list fetches, Hand-off |
| Permissions justification | OK today | only `INTERNET`, plus a `queries` entry for speech (`AndroidManifest.xml:7-13`). Adding camera/mic/location/notifications later needs justification | n/a |
| Content rating (IARC) | todo | a browser = unrestricted internet access, so the rating reflects open web content | Fill the questionnaire |
| Icon | OK | adaptive icon with `monochrome` (`mipmap-anydpi-v26/ic_launcher.xml:3-5`); minSdk 26 so no legacy PNGs needed | Need 512×512 store icon and feature graphic |
| Name / trademark | OK in code | label "Aki"; README says "Mozilla's engine" (fine as a factual statement). No Firefox/Mozilla marks as name or logo | Keep out of store title/short description; keep "Based on Zen Browser" credit (`Settings.kt:151`) |
| MPL attribution | partial | MPL headers present in sources | Add a Licenses screen: GeckoView/Gecko (MPL-2.0 + source link), Compose/AndroidX/Kotlin (Apache-2.0), uBO (GPL-3.0-only), welcome splash (React Bits, **MIT + Commons Clause**, `aki-splash.js:9-11`) |
| Commons Clause | check | MIT + Commons Clause forbids *selling* the software when its value comes from the component. Fine for a free app; breaks if Aki ever sells or gates features on payment | Owner decision; or replace the splash |
| Versioning | partial | `versionCode = run_number` (monotonic, OK for Play), `versionName` hard-coded (B24) | Derive from tag |
| Signing | todo | B8; Play App Signing + upload key | Configure secrets |
| Target-API behaviours | OK/verify | edge-to-edge done; `onBackPressed` unused; Android 16 ignores orientation locks on large screens (there are none) | Device test on 16 |
| Mapping file | todo | R8 on, no mapping upload | Upload from AAB |

Data-safety implications (what the form must disclose, from code reading):

| Data | Flow | Evidence |
|---|---|---|
| Search queries (typed) | Sent to the selected engine's suggest endpoint (Google/DuckDuckGo) by the app, while typing | `Store.kt:27-28`, `Search.kt:83`, `:195-202` |
| Page visits / URLs | Engine requests; Safe Browsing (if functional) contacts Google; Gecko contacts Mozilla services (blocklists, remote settings, add-ons): exact endpoints UNVERIFIED | `AkiApp.kt:66` |
| Open-tab URLs and titles | Optional Hand-off to a user-set server | `Handoff.kt:51-57` |
| Crash details | Local file only; user copies manually; nothing sent | `AkiApp.kt:139-153`, `Root.kt:284` |
| Analytics / ads / accounts | none found in `android/` | grep |
| uBO | Fetches filter lists from third-party hosts (GitHub/CDN, per its permission list) | AMO API (section 8) |

## 7. Home layouts

Five styles in `ui/Home.kt` (Lite, Dock, Orb, Daylight, Spaces); the style cards are in `Settings.kt:200-229`. Reviewed from code only; no rendering was possible here.

| Style | Real data? | Quality / issues |
|---|---|---|
| Lite | clock, date, greeting, quick tabs, spaces: all real | Cleanest and the right default. 22dp padding, 4-column grid (`Home.kt:184-195`) |
| Dock | clock 96sp, "N blocked" (`:208`), 5 quick tabs | The big clock is decorative. `padding(bottom = 180.dp)` magic number (`:203`) is fragile at large font scale |
| Orb | none (decorative orb, satellite, 60 s infinite spin) plus blocked count | No information value, constant animation for battery (`:227-229`). Cut |
| Daylight | "Continue" card from real history (`:279`) | Only light style; background fixed rather than following system theme; status-bar icons wrong (B11) |
| Spaces | real tab counts and last tab per space | Good for the Job/Work/Home idea; the three large cards duplicate the space pills elsewhere |

Honesty notes:
- No fake data found. The Dock thumbnail "21:22" (`Settings.kt:215`) is a preview.
- The "blocked" figure is Gecko-only (B15): label it or fix it.
- Default shortcuts are hard-coded third parties (ChatGPT "Chat", WhatsApp Web, Gmail, Google Docs; `Store.kt:156-180`). WhatsApp Web with a mobile UA usually serves a "get the app" page (UNVERIFIED), so that tile is probably a dead end.
- Tiles are letters or 10 generic line icons (`Theme.kt:121-136`), never real favicons: consistent but plain.
- The space-by-clock rule and default site rules (LinkedIn→Job, YouTube→Home, `Store.kt:148-155`) change where a link opens. They are explained in Settings; show a one-time hint at first redirect.

Suggested improvements (in value order):
1. One home ("Today") + the Spaces view. Delete Orb and Dock, fold Daylight into a **light/dark theme that follows the system** instead of a style.
2. Real shortcuts: top sites from history (add a visit count to `HistoryStore`), pinned sites with favicons fetched only from visited origins and cached.
3. A generic "Resume" card for the last tab on every style (exists only in Daylight today).
4. Tick the clock per minute; format with `DateFormat.is24HourFormat`.
5. Keep the tab-count and menu in the same bottom bar on every style (Lite/Dock/Daylight/Spaces put them in the search bar, Orb at the bottom).
6. Add accessibility labels (section 5) and test at 200% font scale on a 320dp-wide phone.
7. India defaults: UPI/intent links (B12), regional fonts and keyboards, Naukri/LinkedIn rule already there.

## 8. uBlock Origin audit (commit 544dfbf)

**Verdict: CANNOT TELL, leaning PARTIAL.** The install path follows the documented API, but the repo contains no device evidence that blocking works, and several parts are missing. The commit message ("make uBlock Origin actually run") is a claim, not a result.

### Trace

| Step | What the code does | Evidence | Assessment |
|---|---|---|---|
| Obtain | CI downloads the AMO file URL from the v5 API (`current_version.file.url`) into `assets/extensions/ublock.xpi` (git-ignored). No version pin, no hash. The check only greps the archive listing for `META-INF/mozilla.rsa` | `.github/workflows/android.yml:59-68`, `android/.gitignore` | Ships whatever AMO has at build time. Today's AMO API reports **1.77.4** (file created 2026-11-27), licence **GPL-3.0-only**, Android min 115.0 ([AMO API](https://addons.mozilla.org/api/v5/addons/addon/ublock-origin/)) |
| Local / PR builds | The xpi is absent unless the workflow step ran | `README.md:39-40` | Falls back to AMO at runtime (below) |
| Install | `controller.list()` → if uBO present `ready()`, else `install("resource://android/assets/extensions/ublock.xpi")`; on failure retry with `https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/latest.xpi` | `AkiApp.kt:102-118` | `install()` accepts `https:`, `file:` or `resource:` URIs and requires a Mozilla-signed extension ([WebExtensionController Javadoc](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/WebExtensionController.html)). The AMO xpi qualifies. A forum report and a Tor Browser change point the same way (Tor copies the xpi from assets to cache first), so whether `resource://…xpi` works directly is UNVERIFIED; the AMO fallback covers it if online |
| Prompt | `PromptDelegate` allows install and update only for id `uBlock0@raymondhill.net`, denies others | `AkiApp.kt:89-101`, `:159` | Good (nothing else can silently install) |
| Enable | enables if disabled, then `setAllowedInPrivateBrowsing(true)`; status becomes "on (version)" | `AkiApp.kt:121-129` | "on" only means install and enable callbacks succeeded, not that requests are blocked |
| Early requests | install is async from `Application.onCreate`; the first page load can start before uBO is ready | `AkiApp.kt:75`, `Browser.kt:85` | First-launch / cold-start ad leaks possible. UNVERIFIED |
| Manifest permissions | `webRequest`, `webRequestBlocking`, `<all_urls>`, `tabs`, `webNavigation`, `storage`, `unlimitedStorage`, `alarms`, `privacy`, `dns`, `publicSuffix`, `menus`, plus host patterns for easylist.to, fanboy.co.nz, filterlists.com, github.com/io | AMO API above | Whether every API is implemented in GeckoView is UNVERIFIED. The Mozilla pages I could read list no supported-API table. uBO is on AMO for Firefox Android (min Android 115), i.e. it runs in Fenix on the same engine |
| Embedder delegates | No `WebExtension.TabDelegate`/`SessionTabDelegate`/`ActionDelegate`, no `setTabActive` (grep: only `PromptDelegate` is set). Javadoc: `setTabActive` feeds `tabs.onActivated`; TabDelegate handles `tabs.create` ([WebExtension.TabDelegate](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/WebExtension.TabDelegate.html)) | `AkiApp.kt` | Core network blocking probably does not need them. UI does: the uBO popup, dashboard/filter-list screen, element picker and per-site switch are unreachable. UNVERIFIED |
| Updates | `WebExtensionController.update(extension)` "downloads and installs" a newer version from the manifest's `update_url`, but only when the app calls it. **No call exists.** `ready()` for an existing install never replaces it with a newer bundled xpi either | Javadoc above; `AkiApp.kt:103-104` | uBO's code stays at the version first installed. Filter lists have uBO's own updater (needs its background page and network, UNVERIFIED on GeckoView) |
| Counter | Shield counts only `ContentBlocking.Delegate.onContentBlocked` | `Browser.kt:212-217` | uBO blocks never appear in the UI (B15) |
| Settings label | "Ads are blocked by uBlock Origin: <status>" | `Settings.kt:126`, `Root.kt:420` | Over-claims until proven |

### YouTube in 2026 (web research)

- I found **no authoritative 2026 source** on uBO + YouTube on Firefox Android. Evidence is mixed and low quality:
  - A vendor blog says Firefox + uBO blocked YouTube pre-rolls/mid-rolls/Shorts in April 2026 (competitor SEO, treat with care).
  - AMO Android reviews report that uBO "no longer works on YouTube as of February 2026" with "This content isn't available" (a playback failure, not ads passing); see the [AMO Android reviews](https://addons.mozilla.org/en-GB/android/addon/ublock-origin/reviews/?score=1).
  - An Opera forum post says that since 2026-05-25 YouTube errors when its tracking requests to `youtube.com/api/stats/qoe` fail. That is Opera's blocker, but it shows the risk when a blocker (or Aki's STRICT ETP with ANALYTIC/CONTENT categories, `AkiApp.kt:58-63`) blocks YouTube telemetry.
- Default uBO lists include EasyList, EasyPrivacy, Peter Lowe's list, and uBlock filters ([AMO listing](https://addons.mozilla.org/firefox/addon/ublock-origin/)); YouTube handling relies on uBO scriptlets/filters that need frequent updates (see family.md: "arms race").
- GPL/AMO: the xpi is signed, so it cannot be modified and re-signed. Defaults can only be changed through uBO's own settings.

### GPL-3.0-only obligations of bundling (not legal advice)

1. Include the GPLv3 text and uBO copyright notice in the app (Licenses screen). Currently absent: About says only "Built on GeckoView… Based on Zen Browser" (`Settings.kt:151`).
2. Offer corresponding source: a link to `github.com/gorhill/uBlock` at the bundled version tag, plus a written offer valid for 3 years if distributing outside the store.
3. Keep Aki's own code separate from uBO (separate extension in its own process, communicating only through the browser) so the app stays MPL-2.0. Do not copy uBO code into `android/`.
4. Distribute the unmodified AMO file (required anyway by the signature).

### What a device test must check (copy into the review plan)

| # | Check | How |
|---|---|---|
| 1 | Install path | `adb logcat -s Aki` for "uBlock Origin install from…" warnings; Settings shows "on (1.77.x)". Test with the xpi absent (fallback) and offline |
| 2 | Real blocking | Load a public ad-block test page and a news site with ETP only (uBO disabled) vs ETP + uBO; compare. Use a debug build with `remoteDebuggingEnabled(true)` and desktop Firefox `about:debugging` over USB to open the extension's inspector and logger |
| 3 | Cold start race | Force-stop, launch with a VIEW intent to a heavy ad site; check the first load |
| 4 | Private tab | Same page in a private tab |
| 5 | Update behaviour | Install an older xpi, then ship a newer bundle: confirm the old one stays (expected today); call `update()` and confirm a bump |
| 6 | Filter-list refresh | Leave the app 48 h, reopen, check list timestamps (needs a way to see the dashboard: delegates above) |
| 7 | YouTube | m.youtube.com: 10 videos, home feed, Shorts, pre-roll/mid-roll, over three days; record "ad-blocker" nags and playback errors; repeat with ETP categories relaxed |
| 8 | Memory | Compare PSS with and without the extension on a 4 GB phone |
| 9 | Sites | Breakage from STRICT ETP + uBO on login/payment pages (UPI, banking) |

## 9. UNVERIFIED list (needs a build or device)

1. Runtime effect of B1, B2, B3, B5 (missing delegates) on real sites.
2. B8 per-run debug key behaviour of the GitHub runner.
3. B11 status-bar icon colours in system-light mode.
4. B12/B13 external-scheme and popup behaviour in GeckoView.
5. uBO: `install(resource://…xpi)` success, webRequest/blocking APIs inside this embedder, cold-start race, list refresh, memory cost, YouTube.
6. Safe Browsing actually functioning (S7).
7. 16 KB alignment of GeckoView native libs (`libxul.so` etc.) in the shipped APK/AAB, and the effect of `useLegacyPackaging`.
8. R8 with GeckoView consumer rules in a release build.
9. WhatsApp Web mobile-UA behaviour; PDF viewer; compose infinite animations under "remove animations".
10. Play policy items cited from memory: new-account testing requirement, API 37 for Aug 2027, Android 16 predictive back default.
11. Whether Gecko's own endpoints contact Mozilla by default in this embedder (data-safety wording).
12. Compile success against the floating "newest stable" GeckoView (the 4-argument `onInstallPromptRequest` signature at `AkiApp.kt:90-92` depends on the version; pin the version in git).

## 10. Sources

- [Google Play target API requirement](https://developer.android.com/google/play/requirements/target-sdk) (via search: API 36 from Aug 31 2026)
- [Support 16 KB page sizes](https://developer.android.com/guide/practices/page-sizes) (fetched: Feb 1 2027 deadline; ELF alignment; legacy packaging note)
- [Bugzilla 1902288](https://bugzilla.mozilla.org/show_bug.cgi?id=1902288), [Bugzilla 1981506](https://bugzilla.mozilla.org/show_bug.cgi?id=1981506) (Gecko 16 KB work; search snippets only)
- [WebExtensionController Javadoc](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/WebExtensionController.html), [GeckoView web-extensions doc](https://raw.githubusercontent.com/mozilla-firefox/firefox/main/mobile/android/docs/geckoview/consumer/web-extensions.md)
- [GeckoSession.PromptDelegate](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoSession.PromptDelegate.html), [GeckoSession.ContentDelegate](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoSession.ContentDelegate.html), [GeckoRuntimeSettings.Builder](https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoRuntimeSettings.Builder.html)
- [AMO API for uBlock Origin](https://addons.mozilla.org/api/v5/addons/addon/ublock-origin/) (fetched 2026-12-20: v1.77.4, GPL-3.0-only, permissions)
- [uBO AMO Android reviews](https://addons.mozilla.org/en-GB/android/addon/ublock-origin/reviews/?score=1), [uBO deployment wiki](https://github.com/gorhill/uBlock/wiki/Deploying-uBlock-Origin)
