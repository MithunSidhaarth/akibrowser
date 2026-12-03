# Running Chrome extensions on AkiBrowser

AkiBrowser uses **Gecko**, the Firefox engine. Gecko runs **WebExtensions**, the
same format Chrome uses, so many Chrome extensions work with little or no
change. But Chrome and Gecko differ in real ways, and some extensions cannot
work on Gecko at all. This page explains what works, how to install a Chrome
extension, and what will not work.

> **Status.** The command-line tools in `tools/chrome-compat/` are built and
> tested. A one-click "install from the Chrome Web Store" button inside the
> browser is **Planned**, not built — see the end of this page.

## The short version

- Gecko supports both **Manifest V2 and V3** extensions, and keeps supporting
  MV2 (including blocking `webRequest`), unlike Chrome, which is phasing MV2
  out. Full ad blockers such as uBlock Origin therefore keep working.
- A Chrome extension usually needs two mechanical fixes to load on Gecko:
  a Gecko add-on id, and (for MV3) its background **service worker** rewritten
  to a background **script**. Our converter does both.
- Extensions that rely on **Chrome-only APIs** (`offscreen`, `gcm`,
  `debugger`, `declarativeContent`, `sidePanel`, enterprise/Chrome-OS APIs)
  will not fully work until the author replaces those calls.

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

## What will not work on Gecko

These Chrome APIs have **no Gecko equivalent**. An extension that depends on one
will fail that feature (the checker flags them):

| Chrome API | Why / what to do |
| --- | --- |
| `chrome.offscreen` | No equivalent. Use a background script, hidden tab, or extension page. |
| `chrome.sidePanel` + `side_panel` | Use Firefox's `sidebar_action` + `sidebarAction` instead. |
| `chrome.gcm` | Google Cloud Messaging is Chrome-only. |
| `chrome.debugger` | Not implemented (Gecko bug 1316741). |
| `chrome.declarativeContent` | Use content scripts with your own matching. |
| `chrome.tabGroups` | Not implemented. |
| `chrome.enterprise.*`, `chrome.platformKeys` | Managed-policy APIs, not implemented. |
| `chrome.offscreen`, `chrome.printing`, `chrome.readingList`, `chrome.documentScan`, `chrome.fileSystemProvider`, `chrome.wallpaper`, `chrome.vpnProvider` | Chrome / Chrome OS only. |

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

## Planned: in-browser Chrome Web Store install

A built-in flow (paste a Chrome Web Store link → AkiBrowser downloads the CRX,
runs the compatibility check and converter, and offers to load or sign it) is
**Planned**. It is not built yet. The logic the tools in `tools/chrome-compat/`
already implement is what that flow would reuse. Fetching from the Chrome Web
Store is subject to Google's terms, so that step stays an explicit user action.
