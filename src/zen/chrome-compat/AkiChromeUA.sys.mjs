/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiChromeUA — per-site Chrome user-agent fallback (AkiBrowser).
 *
 * STATUS: engine integration is UNBUILT/UNTESTED. The Firefox source is not
 * part of this repo, so this module has not been loaded or run. The matching
 * and UA-building logic it relies on is implemented and tested in
 * tools/chrome-compat/ua-overrides.mjs. It is registered as
 * resource:///modules/aki/AkiChromeUA.sys.mjs (src/zen/chrome-compat/moz.build)
 * and initialised at startup from ZenPreloadedScripts.js. Still to verify in a
 * build: that current Gecko honours general.useragent.override.<domain>.
 *
 * When enabled via the pref aki.chrome-compat.ua-fallback.enabled, this reads
 * chrome-ua-overrides.json and sets Gecko's per-domain UA override prefs
 * (general.useragent.override.<domain>) for each listed site, so those sites
 * receive a Chrome UA. Clearing the toggle removes the overrides it set.
 */

const PREF_ENABLED = "aki.chrome-compat.ua-fallback.enabled";
const UA_PREF_PREFIX = "general.useragent.override.";
const OVERRIDES_URL = "chrome://browser/content/zen-components/chrome-compat/chrome-ua-overrides.json";

export const AkiChromeUA = {
  _applied: new Set(),

  _initialized: false,

  // App-wide; called from every window's startup, so only the first call acts.
  async init() {
    if (this._initialized) return;
    this._initialized = true;
    Services.prefs.addObserver(PREF_ENABLED, this);
    await this._sync();
  },

  observe(_subject, _topic, data) {
    if (data === PREF_ENABLED) this._sync();
  },

  async _loadOverrides() {
    const res = await fetch(OVERRIDES_URL);
    return res.json();
  },

  _platform() {
    const os = Services.appinfo.OS; // "WINNT" | "Linux" | "Darwin"
    return os === "Darwin" ? "macOS" : os === "Linux" ? "Linux" : "Windows";
  },

  // Mirror of tools/chrome-compat/ua-overrides.mjs chromeUA().
  _chromeUA(version, platform) {
    const plat = { Windows: "Windows NT 10.0; Win64; x64", Linux: "X11; Linux x86_64", macOS: "Macintosh; Intel Mac OS X 10_15_7" }[platform];
    return `Mozilla/5.0 (${plat}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`;
  },

  async _sync() {
    this._clear();
    if (!Services.prefs.getBoolPref(PREF_ENABLED, false)) return;
    let data;
    try {
      data = await this._loadOverrides();
    } catch (e) {
      console.error("AkiChromeUA: could not load overrides", e);
      return;
    }
    const platform = this._platform();
    for (const [domain, val] of Object.entries(data.sites || {})) {
      const ua = val === "chrome" ? this._chromeUA(data.chromeVersion || "131.0.0.0", platform) : val;
      Services.prefs.setStringPref(UA_PREF_PREFIX + domain, ua);
      this._applied.add(domain);
    }
  },

  _clear() {
    for (const domain of this._applied) {
      Services.prefs.clearUserPref(UA_PREF_PREFIX + domain);
    }
    this._applied.clear();
  },
};
