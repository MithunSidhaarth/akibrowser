# Part 2 — Chrome compatibility summary

All on `main`, Gecko kept as the engine.

## 2.1 Chrome extensions — built & tested
- `tools/chrome-compat/check-manifest.mjs` — flags Gecko blockers (offscreen,
  gcm, debugger, declarativeContent, enterprise/Chrome-OS APIs), warnings (DNR
  limits, web_accessible_resources origin, MV3 background) and auto-fixables.
- `tools/chrome-compat/convert-crx.mjs` — adds a Gecko add-on id, rewrites MV3
  `service_worker` → `background.scripts`, drops `key`.
- `docs/chrome-extensions.md` — install paths (about:debugging temporary, or
  sign) and the full "won't work on Gecko" list. In-browser Web Store flow is
  labelled **Planned**.

## 2.2 Per-site Chrome UA fallback — logic built & tested; engine wire-up Planned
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
