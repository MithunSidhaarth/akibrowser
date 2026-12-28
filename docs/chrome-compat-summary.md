# Part 2 — Chrome compatibility summary

Gecko stays the engine. **RC1 (2026-12-20): the in-browser Web Store installer, "Add to Aki" and the per-site Chrome UA module were REMOVED** (research F: the UA pref is read by nothing, and the installer needed `xpinstall.signatures.required=false`). The tooling in 2.1 and the import notes in 2.3 stay.

## 2.1 Chrome extensions — built & tested
- `tools/chrome-compat/check-manifest.mjs` — flags Gecko blockers (gcm, debugger, declarativeContent, enterprise/Chrome-OS APIs), warnings (DNR
  limits, web_accessible_resources origin, MV3 background) and auto-fixables.
- `tools/chrome-compat/convert-crx.mjs` — adds a Gecko add-on id, rewrites MV3
  `service_worker` → `background.scripts`, drops `key`/`update_url`, maps
  `side_panel` → `sidebar_action`, and adds Aki's `chrome.sidePanel` /
  `chrome.offscreen` shim (`src/zen/chrome-compat/AkiChromeConvert.sys.mjs`).
- `docs/chrome-extensions.md` — install paths (about:debugging temporary, or
  sign) and the full "won't work on Gecko" list.

## 2.1b Add from Chrome Web Store — REMOVED in RC1 (history below)
- `tools/chrome-compat/crx-format.mjs` — CRX2/CRX3 header strip → ZIP, Web Store
  id parse, ondemand `.crx` download URL. **File and its test removed** after the
  flow was cut and nothing else imported them.
- `src/zen/chrome-compat/AkiWebStoreInstall.sys.mjs` — engine: sends a Chrome UA
  on `chromewebstore.google.com` so the store drops the "Switch to Chrome"
  banner, then downloads → converts (with the shim) → repacks → sideloads via
  `AddonManager`. The "Add to Aki" button is the `AkiWebStore` JSWindowActor
  (`src/zen/chrome-compat/actors/`). All written; runs only in a build.
- `prefs/zen/chrome-webstore.yaml` — `aki.chrome-compat.webstore-install.enabled`
  (on) and `xpinstall.signatures.required = false` (the reason this works on an
  Aki build but not on stock Firefox).
- Still blocked by Gecko: Chrome-only APIs, some MV3 service workers, themes,
  licence-checked extensions.

## 2.2 Per-site Chrome UA fallback — REMOVED in RC1 (history below)
- `prefs/zen/chrome-compat.yaml` — `aki.chrome-compat.ua-fallback.enabled`
  (off by default, syncable).
- `src/zen/chrome-compat/chrome-ua-overrides.json` — starter site list.
- `tools/chrome-compat/ua-overrides.mjs` — tested matching + UA building.
- `src/zen/chrome-compat/AkiChromeUA.sys.mjs` — applies per-domain UA override
  prefs. **UNBUILT/UNTESTED**: needs registering in the browser startup and a
  settings checkbox (en-US strings added).

## 2.3 Import from Chrome / Edge / Brave — built in; documented
- Gecko's own migrator already imports bookmarks, history and passwords from
  all three (Zen extends it in `src/zen/migration/`).
- `docs/chrome-import.md` — what imports and the OS-encryption limits on
  passwords (DPAPI/App-Bound on Windows, keyring on Linux).
- `tools/chrome-compat/parse-chrome-bookmarks.mjs` + sample profile + test
  (export/fallback helper).

## Tests
12 `node:test` cases in `tools/chrome-compat/tests/` — all pass.
Run: `node --test "tools/chrome-compat/tests/*.test.mjs"`.

## Not testable here
Anything needing the built browser: the UA module at runtime, the settings
toggle, and the live migrator. Verify after a build.
