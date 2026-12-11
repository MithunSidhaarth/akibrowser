# Aki for Android

A clean, fast Android browser on **GeckoView** (Mozilla's engine, the same
family as desktop Aki), with a native Jetpack Compose interface in the dawn
style. It lives in this repository so it shares the brand and the welcome
animation with desktop.

## Features

| Feature | Where |
| --- | --- |
| 5 home styles (Lite, Dock, Orb, Daylight, Spaces), picked in Settings | `ui/Home.kt`, `ui/Settings.kt` |
| Welcome: the desktop splash (dawn ink, crystal mark, decoding title), phone size | `assets/welcome/`, `ui/Welcome.kt` |
| Google by default (DuckDuckGo, Brave, Bing in Settings), suggestions, voice | `ui/Search.kt`, `data/Store.kt` |
| Ad blocking: uBlock Origin built in + strict tracking protection | `AkiApp.kt`, CI step "Bundle uBlock Origin" |
| Live tracker shield: pulses on each block, tap for who tried to follow you | `ui/Root.kt` (`ShieldButton`, `ShieldPanel`) |
| Spaces Job / Work / Home, each with its own cookies, logins, history, quick tabs | `browser/Browser.kt`, `data/Store.kt` |
| Spaces that switch themselves: work hours, and site rules (LinkedIn → Job) | `Browser.applySchedule`, `Browser.ruleSpace` |
| Peek: long-press a link, read it in a floating sheet, flick away or open as tab | `ui/Peek.kt` |
| Focus lock: timer hides distracting quick tabs and blocks feed sites | `Browser.onLoadRequest`, `ui/Root.kt` (`FocusRow`) |
| Home-screen widget: clock, space, quick tabs | `widget/AkiWidget.kt`, `res/layout/aki_widget.xml` |
| Hand-off with desktop (phone side): syncs open tabs through a pairing code | `handoff/Handoff.kt` |

Hand-off needs a small sync service and the desktop side, which are not
built yet; the phone side stays off until an address and code are set.

## Build

CI (`.github/workflows/android.yml`) builds on every PR touching `android/`:
it picks the newest stable GeckoView, downloads uBlock Origin from
addons.mozilla.org into `assets/extensions/ublock/`, and uploads one APK per
CPU type (`arm64-v8a` is the one for almost every phone).

Locally (Android SDK 37, JDK 17, Gradle 9.3, AGP 9.1):

    cd android
    gradle assembleRelease -PgeckoVersion=<version from maven.mozilla.org>

Without uBlock Origin in `assets/extensions/ublock/` the app still runs with
strict tracking protection; Settings shows the ad blocker as not available.

## Play Store

Set these repository secrets and the workflow also builds a signed `.aab`
for Google Play on pushes to `main`: `AKI_KEYSTORE_B64` (base64 of the
upload keystore), `AKI_KEYSTORE_PASSWORD`, `AKI_KEY_ALIAS`, `AKI_KEY_PASSWORD`.
Without them, release APKs are signed with the debug key (fine for
sideloading and testing, not for the store).
