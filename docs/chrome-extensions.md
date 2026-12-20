# Running Chrome extensions on AkiBrowser

AkiBrowser uses **Gecko**, the Firefox engine. Gecko runs **WebExtensions**, the
same format Chrome uses, so many Chrome extensions work with little or no
change. But Chrome and Gecko differ in real ways, and some extensions cannot
work on Gecko at all. This page explains what works, how to install a Chrome
extension, and what will not work.

> **Status.** The command-line tools in `tools/chrome-compat/` are built and
> tested. There is **no in-browser "Add from Chrome Web Store" button**: a
> one-click Web Store flow would require turning off add-on signature
> enforcement, which would let any site drop an unsigned add-on on a user, so
> it was removed. Aki keeps `xpinstall.signatures.required = true`. Install a
> Chrome extension with the steps below; a safe, signed Web Store flow is a
> backlog item (see the end of this page).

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

`src/zen/chrome-compat/AkiChromeConvert.sys.mjs` (used by `convert-crx.mjs`;
tested in `tools/chrome-compat/tests/shim.test.mjs`) does this at convert time:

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

## Chrome Web Store: a one-click button (backlog, not built)

A one-click **"Add from the Chrome Web Store"** button used to be written in
the tree (`AkiWebStoreInstall` + an `AkiWebStore` actor + a per-site Chrome
user-agent). It was **removed** because the only way it could install the
converted extension was to turn off add-on signature enforcement
(`xpinstall.signatures.required = false`) browser-wide, which would also let
any web page drop an unsigned add-on on the user. That trade is not worth a
convenience button, so Aki keeps signature enforcement **on**.

The reusable, safe parts stayed: the `tools/chrome-compat/` converter and
checker, the CRX-format helpers (`crx-format.mjs`), and the API shim
(`AkiChromeConvert.sys.mjs`). Use the manual steps in
["Installing a Chrome extension today"](#installing-a-chrome-extension-today).

A future Web Store flow that keeps signatures on — for example, convert then
submit to AMO for signing (self-distribution), or a user-scoped install that
does not relax the global pref — is a backlog item. Until it exists, there is
no in-browser Web Store button.
