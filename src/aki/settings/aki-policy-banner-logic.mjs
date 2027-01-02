/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The enterprise policies Aki ships by default (src/zen/distribution/policies.json):
 * uBlock Origin force-on + allowed in private windows, strict Enhanced Tracking
 * Protection (EnableTrackingProtection), and no Firefox default bookmarks. These
 * are product defaults, not an IT admin's deployment — so the "managed by your
 * organization" banner should not treat them as a managed setup.
 *
 * These are the policy keys Aki is allowed to set. The check below is a SUBSET
 * test (not exact equality): every active policy must be one of these, with
 * Aki's exact value. We can't require an exact match because the set of keys the
 * policy engine reflects back is not the set we ship.
 *
 * Verified over Marionette on build 2c89013 (the 2.0.0 candidate),
 * getActivePolicies() returns EXACTLY:
 *   ExtensionSettings: { "uBlock0@raymondhill.net": {...} }   // reflects, matches below
 *   EnableTrackingProtection: { Value: true, Category: "strict" } // reflects verbatim
 *   NoDefaultBookmarks: true                                   // reflects as plain true
 *   SitePolicies: []                                           // engine-internal, we never ship it
 * SitePolicies is added by the engine itself (empty array when no site policies
 * are set); it is not in policies.json. It must be in this baseline or the subset
 * check fails and the "managed by your organization" banner shows. deepEqual([], [])
 * is true, so if a real admin ever sets non-empty site policies the check fails and
 * the banner shows again (correct). Keep every reflected VALUE here in sync with
 * what the engine returns; a mismatch makes the banner reappear.
 */
export const AKI_POLICY_BASELINE = {
  ExtensionSettings: {
    "uBlock0@raymondhill.net": {
      installation_mode: "normal_installed",
      private_browsing: true,
    },
  },
  EnableTrackingProtection: {
    Value: true,
    Category: "strict",
  },
  NoDefaultBookmarks: true,
  // Shipped while the update host is dead (.invalid): without it Gecko checks
  // that host in the background and, after 10 failures, shows "Aki couldn't
  // update automatically". Goes away with the host switch;
  // tools/aki/tests/update-policy.test.mjs keeps the two in step.
  DisableAppUpdate: true,
  // Engine-internal, never shipped by us; reflects as [] when no site policies
  // are set. Required here or the subset check fails and the banner shows.
  SitePolicies: [],
};

/** Order-independent deep equality for plain JSON (objects, arrays, primitives). */
export function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const aArr = Array.isArray(a);
  if (aArr !== Array.isArray(b)) return false;
  if (aArr) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  if (ak.length !== bk.length) return false;
  return ak.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
}

/**
 * True when every active enterprise policy is one of Aki's own shipped defaults
 * (with Aki's exact value), so the "managed by your organization" banner may be
 * hidden. Any policy key Aki doesn't ship, or any of Aki's keys with a changed
 * value (an admin overriding uBlock, adding an extension, etc.) returns false —
 * a real admin is managing the browser, so the banner must show.
 *
 * This is a SUBSET check, not deep equality: a baseline key that never appears
 * in the active set (NoDefaultBookmarks) must not force a mismatch. Non-object
 * input, or no active policies at all, returns false: fail open, never hide on
 * doubt (and with no policies Firefox wouldn't show the banner anyway).
 */
export function akiPoliciesOnly(active, baseline = AKI_POLICY_BASELINE) {
  if (!active || typeof active !== "object" || Array.isArray(active)) {
    return false;
  }
  const keys = Object.keys(active);
  if (keys.length === 0) {
    return false;
  }
  return keys.every(
    (k) =>
      Object.prototype.hasOwnProperty.call(baseline, k) && deepEqual(active[k], baseline[k])
  );
}
