/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure logic for AkiBrowser's per-site Chrome user-agent fallback.
 * No browser globals, so it is unit-testable. The engine module
 * src/zen/chrome-compat/AkiChromeUA.sys.mjs reuses these functions.
 */

/** Build a desktop Chrome UA string for the current platform. */
export function chromeUA(chromeVersion, platform = "Windows") {
  const plat = {
    Windows: "Windows NT 10.0; Win64; x64",
    Linux: "X11; Linux x86_64",
    macOS: "Macintosh; Intel Mac OS X 10_15_7",
  }[platform] || "Windows NT 10.0; Win64; x64";
  return `Mozilla/5.0 (${plat}) AppleWebKit/537.36 (KHTML, like Gecko) ` +
    `Chrome/${chromeVersion} Safari/537.36`;
}

/** eTLD+1-ish base domain. Good enough for host matching; the engine uses
 * Services.eTLD for the real public-suffix list. */
export function baseDomain(host) {
  host = String(host || "").toLowerCase().replace(/\.$/, "");
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const twoLevelTlds = new Set(["co.uk", "com.au", "co.jp", "com.br", "co.in"]);
  const last2 = parts.slice(-2).join(".");
  return (twoLevelTlds.has(last2) ? parts.slice(-3) : parts.slice(-2)).join(".");
}

/**
 * Resolve the UA override for a host, or null for none.
 * @param {string} host  request host
 * @param {object} overrides  parsed chrome-ua-overrides.json
 * @param {string} platform
 */
export function resolveOverride(host, overrides, platform = "Windows") {
  if (!overrides || !overrides.sites) return null;
  const sites = overrides.sites;
  const candidates = [String(host || "").toLowerCase(), baseDomain(host)];
  for (const key of candidates) {
    if (key in sites) {
      const val = sites[key];
      return val === "chrome" ? chromeUA(overrides.chromeVersion || "131.0.0.0", platform) : val;
    }
  }
  return null;
}
