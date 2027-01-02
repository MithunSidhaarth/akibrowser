/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure, Gecko-free helpers for the Aki update check (Phase 1, notify-only).
 *
 * The two security-critical decisions live here on purpose — "is this version
 * strictly newer?" (downgrade protection) and "is this URL one we are allowed
 * to touch?" (host pinning) — so they can be unit-tested in Node without a
 * build (tools/aki/tests/update-logic.test.mjs). The Gecko controller
 * (AkiUpdateCheck.mjs) imports these and does the network + UI.
 *
 * STATUS: this logic is unit-tested in Node; the controller that uses it, and
 * all of its UI, need a real build to verify.
 */

// Hosts Aki is allowed to talk to for updates. EXACT host match only — no
// suffix or subdomain wildcards — so "api.github.com.evil.com" is rejected.
// Phase 1 uses only the API host (the release list) and the page hosts
// (opening the release page in a tab). No user-settable URL anywhere.
export const UPDATE_API_HOST = "api.github.com";
export const UPDATE_PAGE_HOSTS = Object.freeze(["github.com", "www.github.com"]);

// The one endpoint we fetch. GitHub's releases/latest skips pre-releases, and
// every Aki release is currently a pre-release, so we read the list and choose.
export const RELEASES_URL =
  "https://api.github.com/repos/MithunSidhaarth/akibrowser/releases?per_page=10";

/**
 * Setup's "Check for new versions" switch. Setup leaves UpdateCheck=0 under
 * HKCU\Software\AkiBrowser when the user switched it off. Take it once and
 * remove it, so the switch in Settings is in charge from then on.
 *
 * @param {object} key an open nsIWindowsRegKey
 * @returns {boolean} true when the check must be switched off
 */
export function takeSetupOptOut(key) {
  if (!key.hasValue("UpdateCheck")) {
    return false;
  }
  const off = key.readIntValue("UpdateCheck") === 0;
  key.removeValue("UpdateCheck");
  return off;
}

/** Strip a leading v/V and surrounding whitespace: "v2.0.1" -> "2.0.1". */
export function normalizeVersion(tag) {
  if (typeof tag !== "string") {
    return "";
  }
  return tag.trim().replace(/^[vV]/, "").trim();
}

/**
 * Dotted-numeric version compare, returning -1 / 0 / 1 like
 * Services.vc.compare (which the Gecko side could use instead). Kept pure so
 * downgrade protection is testable. Our tags are numeric MAJOR.MINOR.PATCH
 * (optionally more parts); missing parts count as 0, so 2.0.1 == 2.0.1.0.
 */
export function compareVersions(a, b) {
  const pa = normalizeVersion(a).split(".");
  const pb = normalizeVersion(b).split(".");
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = parseInt(pa[i] ?? "0", 10) || 0;
    const y = parseInt(pb[i] ?? "0", 10) || 0;
    if (x < y) {
      return -1;
    }
    if (x > y) {
      return 1;
    }
  }
  return 0;
}

/**
 * True only when `candidate` is STRICTLY newer than `current`. Equal or older
 * returns false, so an attacker cannot offer the same or an older build
 * (downgrade protection, research section 4 item 4).
 */
export function isNewer(current, candidate) {
  return compareVersions(candidate, current) > 0;
}

/**
 * Is `url` one Aki may fetch or open for updates? HTTPS only, no userinfo, and
 * the host must EXACTLY equal one of `allowedHosts`. Rejects cleartext
 * (non-TLS) addresses, "https://api.github.com@evil.com" and lookalike suffixes.
 */
export function isAllowedUrl(url, allowedHosts) {
  let u;
  try {
    u = new URL(String(url));
  } catch {
    return false;
  }
  if (u.protocol !== "https:") {
    return false;
  }
  if (u.username || u.password) {
    return false;
  }
  return Array.isArray(allowedHosts) && allowedHosts.includes(u.hostname);
}

/** The release-list endpoint host-check, used before the one fetch. */
export function isAllowedApiUrl(url) {
  return isAllowedUrl(url, [UPDATE_API_HOST]);
}

/**
 * From the GitHub releases list, pick the newest release STRICTLY newer than
 * `currentVersion`. Always skips drafts; skips pre-releases unless
 * `prereleases` is true. A release whose html_url is not a pinned github.com
 * page is skipped (we never surface a link we would not open). Returns
 * { tag, version, url } or null when there is nothing newer to offer.
 */
export function pickUpdate(releases, currentVersion, { prereleases = false } = {}) {
  if (!Array.isArray(releases)) {
    return null;
  }
  let best = null;
  for (const r of releases) {
    if (!r || typeof r !== "object") {
      continue;
    }
    if (r.draft) {
      continue;
    }
    if (r.prerelease && !prereleases) {
      continue;
    }
    const tag = typeof r.tag_name === "string" ? r.tag_name : "";
    const version = normalizeVersion(tag);
    if (!version) {
      continue;
    }
    if (!isNewer(currentVersion, version)) {
      continue;
    }
    const url = typeof r.html_url === "string" ? r.html_url : "";
    if (!isAllowedUrl(url, UPDATE_PAGE_HOSTS)) {
      continue;
    }
    if (!best || isNewer(best.version, version)) {
      best = { tag, version, url };
    }
  }
  return best;
}
