/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Proof that the QA smoke pass FAILS (exit nonzero) when ad blocking is broken
 * (QA-1). evaluateAdblock is the pure gate smoke.mjs runs; a failing verdict
 * makes its `adblock-verdict` step throw, which makes steps.every(pass) false,
 * which sets process.exitCode = 1. So "verdict not ok" == "smoke exits nonzero".
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateAdblock, parseRequests, HARD_AD_HOSTS } from "../qa/adblock-verdict.mjs";

/** A fully healthy run — the only shape that must pass. */
const HEALTHY = () => ({
  ublock: { running: true, privateAllowed: true, addon: { isActive: true, userDisabled: false, appDisabled: false } },
  requests: JSON.stringify({ doubleclick: "blocked", adservice: "blocked", pubmatic: "blocked", fbpixel: "blocked", control: "REACHED" }),
  filters: { networkFilters: 400000, cosmeticFilters: 90000 },
  ready: { beforeFirstLoad: true },
  ownUI: { adHits: 0, samples: [] },
});

const codes = r => r.failures.map(f => f.code);
/** Deep-set a path like "ublock.running" to a value on a fresh HEALTHY clone. */
const broke = (pathVal) => {
  const ad = HEALTHY();
  for (const [p, v] of Object.entries(pathVal)) {
    const keys = p.split(".");
    let o = ad;
    while (keys.length > 1) o = o[keys.shift()];
    o[keys[0]] = v;
  }
  return ad;
};

test("a healthy run passes with no failures", () => {
  const r = evaluateAdblock(HEALTHY());
  assert.equal(r.ok, true);
  assert.deepEqual(r.failures, []);
  assert.deepEqual(r.warnings, []);
  // doubleclick is reported as informational, never as a pass/fail signal.
  assert.ok(r.info.map(i => i.code).includes("doubleclick-informational"));
});

// --- one broken condition per fail branch: each must make ok=false (exit!=0) --

test("uBO disabled fails", () => {
  const r = evaluateAdblock(broke({ "ublock.running": false }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("ublock-disabled"));
});

test("uBO add-on inactive fails (belt-and-suspenders)", () => {
  const r = evaluateAdblock(broke({ "ublock.addon": { isActive: false, userDisabled: true, appDisabled: false } }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("ublock-addon-inactive"));
});

test("not allowed in private fails", () => {
  for (const v of [false, undefined]) {
    const r = evaluateAdblock(broke({ "ublock.privateAllowed": v }));
    assert.equal(r.ok, false, `privateAllowed=${v}`);
    assert.ok(codes(r).includes("private-not-allowed"));
  }
});

test("any HARD ad host reached fails", () => {
  for (const host of HARD_AD_HOSTS) {
    const req = { doubleclick: "blocked", adservice: "blocked", pubmatic: "blocked", fbpixel: "blocked", control: "REACHED" };
    req[host] = "REACHED";
    const r = evaluateAdblock(broke({ requests: JSON.stringify(req) }));
    assert.equal(r.ok, false, `${host} reached`);
    assert.ok(codes(r).includes("ads-reached"));
  }
});

test("doubleclick REACHED does NOT fail — it is informational only", () => {
  const req = { doubleclick: "REACHED", adservice: "blocked", pubmatic: "blocked", fbpixel: "blocked", control: "REACHED" };
  const r = evaluateAdblock(broke({ requests: JSON.stringify(req) }));
  assert.equal(r.ok, true, "doubleclick reaching is inconclusive, not a miss");
  assert.ok(!codes(r).includes("ads-reached"));
  const dc = r.info.find(i => i.code === "doubleclick-informational");
  assert.ok(dc, "an info note is recorded");
  assert.match(dc.detail, /doubleclick=REACHED/);
});

test("control unreachable fails (inconclusive, not a pass)", () => {
  const req = { doubleclick: "blocked", adservice: "blocked", pubmatic: "blocked", fbpixel: "blocked", control: "blocked" };
  const r = evaluateAdblock(broke({ requests: JSON.stringify(req) }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("control-unreachable"));
});

test("timeout fails", () => {
  const r = evaluateAdblock(broke({ requests: JSON.stringify({ doubleclick: "blocked", adservice: "blocked", pubmatic: "blocked", fbpixel: "blocked", control: "REACHED" }) + " timeout" }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("requests-timeout"));
});

test("missing result key fails (ambiguous)", () => {
  const r = evaluateAdblock(broke({ requests: JSON.stringify({ doubleclick: "blocked", adservice: "blocked", pubmatic: "blocked", control: "REACHED" }) }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("requests-incomplete"));
});

test("unreadable or empty requests fails (every key missing)", () => {
  assert.equal(evaluateAdblock(broke({ requests: "pending" })).ok, false);
  assert.equal(evaluateAdblock(broke({ requests: "" })).ok, false);
});

test("filter count unreadable fails", () => {
  const r = evaluateAdblock(broke({ filters: { networkFilters: null } }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("filters-unknown"));
});

test("filter count below the loaded floor fails", () => {
  const r = evaluateAdblock(broke({ filters: { networkFilters: 500 } }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("filters-not-loaded"));
});

test("filter count between floor and healthy passes but warns", () => {
  const r = evaluateAdblock(broke({ filters: { networkFilters: 320000 } }));
  assert.equal(r.ok, true);
  assert.ok(r.warnings.map(w => w.code).includes("filters-low"));
});

test("not ready before first load fails", () => {
  const r = evaluateAdblock(broke({ "ready.beforeFirstLoad": false }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("not-ready"));
});

test("ad in Aki's own UI fails", () => {
  const r = evaluateAdblock(broke({ ownUI: { adHits: 2, samples: ["https://googleads.g.doubleclick.net/x"] } }));
  assert.equal(r.ok, false);
  assert.ok(codes(r).includes("own-ui-ads"));
});

test("a totally broken run reports every gate at once", () => {
  // uBO is off here, so private-not-allowed is intentionally suppressed (moot
  // when uBO isn't running — it has its own running=true test above).
  const r = evaluateAdblock({
    ublock: { running: false, privateAllowed: false },
    requests: JSON.stringify({ doubleclick: "REACHED", adservice: "REACHED", pubmatic: "REACHED", fbpixel: "REACHED", control: "blocked" }),
    filters: { networkFilters: 0 },
    ready: { beforeFirstLoad: false },
    ownUI: { adHits: 1, samples: ["ad"] },
  });
  assert.equal(r.ok, false);
  for (const c of ["ublock-disabled", "ads-reached", "control-unreachable", "filters-not-loaded", "not-ready", "own-ui-ads"]) {
    assert.ok(codes(r).includes(c), `expected ${c}`);
  }
  assert.ok(!codes(r).includes("private-not-allowed"), "private check is suppressed when uBO is off");
});

test("parseRequests handles JSON and a trailing timeout", () => {
  assert.deepEqual(parseRequests('{"control":"REACHED"}'), { map: { control: "REACHED" }, timeout: false });
  const t = parseRequests('{"control":"REACHED"} timeout');
  assert.equal(t.timeout, true);
  assert.equal(t.map.control, "REACHED");
  assert.deepEqual(parseRequests("pending"), { map: {}, timeout: false });
  assert.deepEqual(parseRequests(null), { map: {}, timeout: false });
});
