# Aki v2 on Android — parity notes

Last updated: 2026-12-21. Branch: `android/v2-next` (off `release/v2.0-next`).

Which v2 features make sense on the Android app (a GeckoView shell with a
native Compose UI), what GeckoView actually supports, and what can only be
verified on a device. The Android app is **not** the desktop chrome: there is
no XUL, no `about:` chrome pages, no sidebar, no extensions UI. State lives in
`data/Store.kt` (SharedPreferences) and `browser/Browser.kt` (a list of
`Tab`s, each wrapping a `GeckoSession`). There is **no bookmarks store and no
session persistence today** — tabs are lost on every cold start.

## The six v2 items, scored for Android

| v2 item | Makes sense on Android? | GeckoView support | Needs a device | Verdict |
|---|---|---|---|---|
| **Session restore** | Yes — high. Android kills the app often; losing every tab on relaunch is the single worst gap. | `GeckoSession.saveState()` / `restoreState(SessionState)` for full state; or just reopen URLs. Serialization of the tab list is pure Kotlin. | Only the actual session recreate / `setActive` on launch. The list serializer is JVM-testable. | **Build first.** Cheapest high-value: reuses the existing `Tab`/`Browser` model, pure-logic core is testable, wiring is small. |
| **Import report** | Partly. Desktop imports bookmarks/passwords/history from other browsers. Android has **no bookmarks store** to import into, and no password manager. | GeckoView exposes no profile-import. Would mean parsing a user-picked Netscape HTML export (via the file chooser we already have) into a new store. | File read + new feature surface. | **Defer.** Needs a bookmarks feature built first; not cheap. |
| **Customization presets** | Weak. A preset is a bundle of settings; Android has few settings (engine, work hours, auto-spaces). | N/A — pure app state. | No. | **Defer.** Low incremental value until there are more settings worth bundling. |
| **AI-off switch** | Premature. The Android app has **no AI features yet**. | N/A. | No. | **Skip for now.** A master off-switch for features that don't exist is dead UI. Add alongside the first Android AI feature. |
| **Command bar / receipts** | Weak on mobile. A command palette is a desktop keyboard idiom; mobile already has the address bar + menu for the same actions. "Receipts" (an action log) has no obvious mobile home. | N/A. | Device (UX). | **Defer.** Reconsider only if a concrete mobile use shows up. |
| **Start-theme MCP consumer** | Does not apply as-is. The desktop start page is a web page that can consume a theme over MCP; the Android start page is **native Compose** (`ui/Home.kt`), not a web document. | No MCP client in the app. | Device. | **Skip.** Would need an MCP client and a themable native home; out of scope for parity. |

## Recommendation

Build **session restore** (URL-level first). It is the cheapest high-value
parity item and closes the most-felt gap on mobile.

- **MVP (this branch):** persist each non-private tab's `url` + `space` to
  SharedPreferences; on launch, reopen them in their spaces. Private tabs are
  never persisted — that keeps the "private tabs are forgotten when you close
  them" promise honest.
- **Pure, testable:** the list ↔ string serializer (`SessionSnapshot`), with a
  cap and http(s)-only filtering, runs on the JVM and has unit tests.
- **Device-only (unverified here):** the launch-time session recreate and
  `setActive`, and the exact save-trigger points. Full `GeckoSession.SessionState`
  (scroll position, form state, back/forward history) is the later upgrade; the
  MVP restores the URL only.

Everything in the app's in-browser behaviour is **unverified on a device** —
the Android app never compiles in this environment; trust CI once v1.2 is
published and v2 builds are turned on.
