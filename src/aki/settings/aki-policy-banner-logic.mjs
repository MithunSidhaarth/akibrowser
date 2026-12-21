/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The enterprise policies Aki ships by default (src/zen/distribution/policies.json):
 * uBlock Origin force-on + allowed in private windows, and no Firefox default
 * bookmarks. These are product defaults, not an IT admin's deployment — so the
 * "managed by your organization" banner should not treat them as a managed setup.
 *
 * KEEP THIS IN EXACT SYNC WITH policies.json. If they drift, the structural
 * compare below stops matching and the banner simply shows (fail open) — safe,
 * but the suppression stops working until they line up again.
 */
export const AKI_POLICY_BASELINE = {
  ExtensionSettings: {
    "uBlock0@raymondhill.net": {
      installation_mode: "normal_installed",
      private_browsing: true,
    },
  },
  NoDefaultBookmarks: true,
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
 * True when the active enterprise policies are EXACTLY Aki's shipped defaults, so
 * the "managed by your organization" banner may be hidden. Any extra, missing or
 * changed policy returns false — a real admin is managing the browser, so the
 * banner must show. Non-object input (the policy API was unavailable or threw)
 * returns false too: fail open, never hide on doubt.
 */
export function akiPoliciesOnly(active, baseline = AKI_POLICY_BASELINE) {
  if (!active || typeof active !== "object" || Array.isArray(active)) {
    return false;
  }
  return deepEqual(active, baseline);
}
