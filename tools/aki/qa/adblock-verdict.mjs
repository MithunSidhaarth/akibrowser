/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure ad-block verdict for the QA smoke pass (QA-1/2/3 fix).
 *
 * smoke.mjs collects ad-block facts from a running build, then passes the
 * collected `ad` object here. This turns those facts into a hard pass/fail so
 * the harness EXITS NONZERO when ad blocking is broken — the whole point of
 * trusting smoke.mjs as ad-block sign-off (QA-1: the old steps only recorded
 * data and never failed). Kept pure (no Marionette, no I/O) so it is
 * unit-tested on the Node runner without a build.
 *
 * The PRIMARY proof is the fetch probe (requests), not the filter count: a
 * cancelled fetch can't be faked, whereas a surrogate stub fakes onload and
 * can inflate counts. The count only proves the lists loaded at all.
 *
 * Fails (any one) when:
 *   - uBO is not running, or its add-on entry is disabled;
 *   - uBO is not allowed in private windows;
 *   - any of the 4 ad hosts was REACHED, the control was NOT reached, the probe
 *     timed out, or a result key is missing (ambiguous → do not pass);
 *   - network filters couldn't be read, or are below the "lists loaded" floor;
 *   - uBO was not ready before the first page load;
 *   - an ad resource/iframe appeared in Aki's own UI.
 *
 * NOT covered here: filter-list auto-update over time is a behavioural/time
 * test, not provable in a one-shot smoke run — the harness says so rather than
 * faking a pass.
 */

export const ADBLOCK_DEFAULTS = {
  // Below this, the lists plainly did not load (a no-lists uBO carries only a
  // few hundred built-ins; a loaded default is ~100k+). 20k separates the two
  // without breaking on normal list-size drift.
  minNetworkFilters: 20000,
  // Healthy is ~100k+; between the floor and this we pass but warn.
  warnNetworkFilters: 100000,
};

/** Ad hosts the requests probe tries; REACHED on any = not blocked. */
export const AD_HOSTS = ["doubleclick", "adservice", "pubmatic", "fbpixel"];
/** Every key the requests probe must report (ad hosts + the control). */
export const REQUEST_KEYS = [...AD_HOSTS, "control"];

/**
 * The requests probe writes the page title to a JSON map like
 * {"doubleclick":"blocked",...,"control":"REACHED"}, optionally with a
 * trailing " timeout". Parse it into { map, timeout }.
 */
export function parseRequests(title) {
  const raw = String(title == null ? "" : title);
  const timeout = / timeout\s*$/.test(raw);
  const jsonPart = raw.replace(/ timeout\s*$/, "").trim();
  let map = {};
  try {
    const parsed = JSON.parse(jsonPart);
    if (parsed && typeof parsed === "object") {
      map = parsed;
    }
  } catch {
    // leave map empty; the caller treats missing keys as a failure
  }
  return { map, timeout };
}

/**
 * @param {object} ad collected facts: { ublock, requests, filters, ready, ownUI }
 * @param {object} [opts] overrides for ADBLOCK_DEFAULTS
 * @returns {{ ok: boolean, failures: Array<{code,detail}>, warnings: Array<{code,detail}> }}
 */
export function evaluateAdblock(ad = {}, opts = {}) {
  const o = { ...ADBLOCK_DEFAULTS, ...opts };
  const failures = [];
  const warnings = [];
  const fail = (code, detail) => failures.push({ code, detail });
  const warn = (code, detail) => warnings.push({ code, detail });

  // 1. uBO running. ExtensionParent has no live extension => disabled / absent
  //    / not started. Belt-and-suspenders: the AddonManager entry must be
  //    active and not user/app-disabled, when the probe read it.
  const u = ad.ublock || {};
  if (u.running !== true) {
    fail("ublock-disabled", "uBlock Origin is not running (disabled, absent, or not started)");
  }
  const a = u.addon;
  if (a && !(a.isActive === true && !a.userDisabled && !a.appDisabled)) {
    fail("ublock-addon-inactive", `uBlock Origin add-on inactive (isActive=${a.isActive}, userDisabled=${a.userDisabled}, appDisabled=${a.appDisabled})`);
  }

  // 2. Allowed in private windows. Must be explicitly true, not undefined.
  if (u.running === true && u.privateAllowed !== true) {
    fail("private-not-allowed", `uBlock Origin is not allowed in private windows (privateAllowed=${u.privateAllowed})`);
  }

  // 3. Blocking — the real gate. All 4 ad hosts must be blocked, control must
  //    reach. A missing key, timeout, or unreachable control is ambiguous and
  //    must NOT pass.
  const { map, timeout } = parseRequests(ad.requests);
  const missing = REQUEST_KEYS.filter(k => !(k in map));
  if (missing.length) {
    fail("requests-incomplete", `ad-request probe missing result(s): ${missing.join(", ")} (ambiguous — not a pass)`);
  }
  if (timeout) {
    fail("requests-timeout", "the ad-request probe timed out before all hosts reported");
  }
  const reached = AD_HOSTS.filter(h => map[h] === "REACHED");
  if (reached.length) {
    fail("ads-reached", `ad hosts were NOT blocked: ${reached.join(", ")}`);
  }
  if ("control" in map && map.control !== "REACHED") {
    // The control (jsdelivr) must reach, else "all blocked" is meaningless: the
    // network was down or the probe broke, not ad-blocking proven.
    fail("control-unreachable", `control host did not reach (control=${map.control}) — inconclusive, verdict not trustworthy`);
  }

  // 4. Filter counts — proves the lists loaded (not the primary gate).
  const f = ad.filters || {};
  if (f.networkFilters == null) {
    fail("filters-unknown", "could not read uBlock Origin's network-filter count");
  } else if (f.networkFilters < o.minNetworkFilters) {
    fail("filters-not-loaded", `network filters ${f.networkFilters} < floor ${o.minNetworkFilters} — lists did not load`);
  } else if (f.networkFilters < o.warnNetworkFilters) {
    warn("filters-low", `network filters ${f.networkFilters} < healthy ${o.warnNetworkFilters}`);
  }

  // 5. Ready before the first page load. Best-effort: a probe may set
  //    beforeFirstLoad explicitly (uBO readyToFilter); if it couldn't, this is
  //    covered by "running before the first nav + that first nav blocks" (#1,#3)
  //    and the exact pre-first-byte race stays build-verify.
  if (ad.ready && ad.ready.beforeFirstLoad === false) {
    fail("not-ready", "uBlock Origin was not ready before the first page load (first page unprotected)");
  }

  // 6. No ad resource/iframe in Aki's own UI (about:newtab, about:preferences).
  if (ad.ownUI && ad.ownUI.adHits > 0) {
    fail("own-ui-ads", `${ad.ownUI.adHits} ad resource/iframe(s) in Aki's own UI: ${(ad.ownUI.samples || []).join(", ")}`);
  }

  return { ok: failures.length === 0, failures, warnings };
}
