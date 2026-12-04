# Running Chrome extensions on AkiBrowser

AkiBrowser uses **Gecko**, the Firefox engine. Gecko runs **WebExtensions**, the
same format Chrome uses, so many Chrome extensions work with little or no
change. But Chrome and Gecko differ in real ways, and some extensions cannot
work on Gecko at all. This page explains what works, how to install a Chrome
extension, and what will not work.

> **Status.** The command-line tools in `tools/chrome-compat/` are built and
> tested. The in-browser **"Add from Chrome Web Store"** flow is now built as
> code (CRX download + convert + sideload, plus the Web Store UA so the store
> stops blocking Aki) but **needs a real Aki build to verify** — see
> "Add from the Chrome Web Store" below.

## The short version

- Gecko supports both **Manifest V2 and V3** extensions, and keeps supporting
  MV2 (including blocking `webRequest`), unlike Chrome, which is phasing MV2
  out. Full ad blockers such as uBlock Origin therefore keep working.
- A Chrome extension usually needs two mechanical fixes to load on Gecko:
  a Gecko add-on id, and (for MV3) its background **service worker** rewritten
  to a background **script**. Our converter does both.
- Aki also **shims two Chrome-only APIs** that many popular extensions use:
  `chrome.sidePanel` (the panel opens in Aki's sidebar) and `chrome.offscreen`
  (run as a hidden frame in the background page). See "Aki's shim" below.
- Extensions that rely on other **Chrome-only APIs** (`gcm`, `debugger`,
  `declarativeContent`, `identity.getAuthToken`, enterprise/Chrome-OS APIs)
  will not fully work until the author replaces those calls. No browser
  outside Chrome can make every Chrome extension work.

## Installing a Chrome extension today

1. **Get the unpacked extension.** Download the extension's `.crx` from the
   Chrome Web Store (for example with a "download CRX" site or by copying it
   from a Chrome profile's `Extensions/` folder), then unzip it — a `.crx` is a
   ZIP with a short header. Put the files in an empty folder with a
   `manifest.json` at the top.

2. **Check compatibility:**
   ```sh
   node tools/chrome-compat/check-manifest.mjs path/to/manifest.json
   ```
   It prints blockers (won't load), warnings (loads but differs) and
   auto-fixable items, and a verdict.

3. **Convert the mechanical issues:**
   ```sh
   node tools/chrome-compat/convert-crx.mjs path/to/unpacked-extension --write
   ```
   This adds a stable `browser_specific_settings.gecko.id`, rewrites an MV3
   `background.service_worker` into `background.scripts`, and drops the
   Chrome-only `key` field. The original manifest is backed up as
   `manifest.json.chrome.bak`. It does **not** change the extension's
   JavaScript, so any Chrome-only API calls are still yours to fix.

4. **Load it:**
   - **Temporary (no signing):** open `about:debugging` → *This Firefox* →
     *Load Temporary Add-on* → pick the `manifest.json`. The extension stays
     until you restart. Good for trying one out.
   - **Permanent:** zip the folder into an `.xpi` and sign it through
     [addons.mozilla.org](https://addons.mozilla.org) (self-distribution is
     fine; you don't have to list it publicly). AkiBrowser's release build is
     configured to allow signed add-ons installed at the app and system scope.

   AkiBrowser keeps Firefox's default `xpinstall.signatures.required = true`.
   We do **not** ship with signing turned off, because that would let any site
   drop an unsigned add-on on a user. The temporary-load path above needs no
   signing and is the right way to test.

## Aki's shim: `chrome.sidePanel` and `chrome.offscreen`

`src/zen/chrome-compat/AkiChromeConvert.sys.mjs` (shared by the Web Store
installer and `convert-crx.mjs`; tested in
`tools/chrome-compat/tests/shim.test.mjs`) does this at convert time:

- `side_panel.default_path` → `sidebar_action.default_panel`, so the panel
  opens in Aki's sidebar.
- Adds `aki-chrome-shim.js` as the **first background script**. It provides:
  - `chrome.sidePanel.setOptions / getOptions / open / setPanelBehavior /
    getPanelBehavior`, on top of `sidebarAction`;
  - `chrome.offscreen.createDocument / closeDocument / hasDocument` (plus
    `runtime.getContexts` for the offscreen check), as one hidden iframe in
    the background page. The offscreen page talks to the extension with
    `runtime.sendMessage` as on Chrome;
  - no-op `skipWaiting()` / `clients.claim()` so service-worker lifecycle code
    does not throw in an event page.
- Drops the `offscreen` and `sidePanel` permissions Gecko does not know.

Limits: `sidePanel.open()` must come from a user action (same as Chrome); the
sidebar is per window, not per tab, so a per-tab `enabled:false` closes it.
Background **pages** (MV2 `background.page`) need the shim's `<script>` added
by hand; the converter says so.

## What will not work on Gecko

`chrome.offscreen` and `chrome.sidePanel` used to be in this table; Aki now
shims them (next section). These Chrome APIs have **no Gecko equivalent**. An extension that depends on one
will fail that feature (the checker flags them):

| Chrome API | Why / what to do |
| --- | --- |
| `chrome.gcm` | Google Cloud Messaging is Chrome-only. |
| `chrome.debugger` | Not implemented (Gecko bug 1316741). |
| `chrome.declarativeContent` | Use content scripts with your own matching. |
| `chrome.tabGroups` | Not implemented. |
| `chrome.enterprise.*`, `chrome.platformKeys` | Managed-policy APIs, not implemented. |
| `chrome.printing`, `chrome.readingList`, `chrome.documentScan`, `chrome.fileSystemProvider`, `chrome.wallpaper`, `chrome.vpnProvider` | Chrome / Chrome OS only. |

Behaviour that **differs** (loads, but test it):

- **`declarativeNetRequest`:** supported, but static rule and ruleset limits
  differ from Chrome. Very large rulesets can hit caps.
- **`web_accessible_resources`:** served from `moz-extension://<random-uuid>/`,
  not a fixed id. Code that hard-codes `chrome-extension://<id>/` URLs or
  allow-lists a fixed extension origin in a page CSP will break.
- **MV3 background:** runs as an event page, not a service worker. Code using
  `ServiceWorkerGlobalScope`-only globals (`clients`, `importScripts`, etc.)
  needs adapting.
- **`chrome.*` namespace:** fine. Modern Gecko exposes `chrome.*` with promises,
  and the `browser.*` namespace also works.

Full reference: MDN
[Chrome incompatibilities](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Chrome_incompatibilities)
and the
[porting guide](https://extensionworkshop.com/documentation/develop/porting-a-google-chrome-extension/).

## Add from the Chrome Web Store

**Status: built as code, needs a real Aki build to verify.** This is why Aki can
install extensions where stock Firefox can't — Aki is its own Gecko build, so it
turns off AMO signature enforcement (`xpinstall.signatures.required = false`,
set in `prefs/zen/chrome-webstore.yaml`) and can install the converted add-on.

### Why the store blocks Aki, and what we do about it

The Chrome Web Store checks the user-agent and shows non-Chrome browsers a
"Switch to Chrome to install extensions and themes" banner instead of the
install UI. When `aki.chrome-compat.webstore-install.enabled` is on, Aki sends a
Chrome user-agent **only** on `chromewebstore.google.com`
(`AkiWebStoreInstall._sync` sets `general.useragent.override.…`), so the store
serves its normal listing and install UI.

### What the user does

1. Open any extension page on `chromewebstore.google.com` in Aki.
2. The store now shows the listing normally (no "Switch to Chrome" banner).
   Aki adds an **"Add to Aki"** button next to the store's own install button.
3. Click **Add to Aki**. Aki downloads the extension, converts it for Gecko, and
   shows the normal add-on install prompt. Confirm it.
4. The extension appears in `about:addons` like any other.

That's it — no `about:debugging`, no manual CRX download, no signing step.

### How it works under the hood

- **Download.** `buildCrxDownloadUrl(id)` builds the Web Store "ondemand"
  endpoint (`clients2.google.com/service/update2/crx?…`), the same one Chrome
  uses; it 302-redirects to the raw `.crx`.
- **Unwrap.** A `.crx` is a short header followed by a ZIP. `stripCrxHeader`
  (CRX2 and CRX3) returns the ZIP. Both live in
  `tools/chrome-compat/crx-format.mjs` and are unit-tested
  (`tools/chrome-compat/tests/crx.test.mjs`); `AkiWebStoreInstall.sys.mjs`
  mirrors them.
- **Convert.** `convertManifest` (from `convert-crx.mjs`) adds a stable Gecko
  add-on id, rewrites an MV3 `service_worker` into `background.scripts`, and
  drops the Chrome-only `key`. The ZIP is repackaged as an `.xpi`.
- **Install.** The `.xpi` is handed to `AddonManager`, which prompts the user.
  Installing an unsigned add-on is only possible because of the signing pref
  above.

The repackaging step (unzip → convert → rezip with `nsIZipReader`/`nsIZipWriter`)
is written in `src/zen/chrome-compat/AkiWebStoreInstall.sys.mjs`, and the module
is registered (`resource:///modules/aki/`, `src/zen/chrome-compat/moz.build`) and
started from `ZenPreloadedScripts.js`. It can only run inside a build, so it is
not yet verified.

The **"Add to Aki" button** is the `AkiWebStore` JSWindowActor
(`src/zen/chrome-compat/actors/AkiWebStoreChild.sys.mjs` + `…Parent.sys.mjs`,
shipped to `resource:///actors/`, registered in
`src/zen/common/sys/ZenActorsManager.sys.mjs` on
`https://chromewebstore.google.com/*`, enabled by
`aki.chrome-compat.webstore-install.enabled`). On a `/detail/…/<id>` page the
child finds the store's own "Add to Chrome" button by its text, relabels it
"Add to Aki" and takes over its click; if there is none it adds a floating
dawn-gradient button. It re-checks as the store navigates (it is a single-page
app). The click sends the id to the parent, which checks the id and that the
page is the store, then runs `installFromId`. Errors show on the button.
Written, not yet run in a build.

### What still won't work

Installing succeeds, but Chrome-only behaviour inside an extension still fails on
Gecko — exactly what `check-manifest.mjs` flags. Run it on anything important
before relying on it. The common blockers:

- **Chrome-only APIs** — `chrome.gcm`, `chrome.debugger`,
  `chrome.declarativeNetRequest` beyond Gecko's rule limits,
  `chrome.identity` getAuthToken (Google-account tied), and
  others. Features using them silently break.
- **MV3 service workers** that depend on Chrome-specific lifecycle details may
  not survive the rewrite to an event page.
- **Themes.** The store banner also mentions themes; Chrome themes are a
  different packaging and are out of scope for this flow.
- **Enterprise/policy-pinned or paid/licensed extensions** that phone home to
  Google for a licence check.

Fetching from the Chrome Web Store is subject to Google's terms; the download is
always started by an explicit user click, never in the background.
