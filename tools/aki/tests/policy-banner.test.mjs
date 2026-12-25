import { test } from "node:test";
import assert from "node:assert/strict";
import { akiPoliciesOnly, deepEqual, AKI_POLICY_BASELINE } from "../../../src/aki/settings/aki-policy-banner-logic.mjs";

// A fresh deep copy of the baseline, so a test can mutate it safely.
const clone = (o) => JSON.parse(JSON.stringify(o));

test("baseline only -> banner hidden", () => {
  assert.equal(akiPoliciesOnly(clone(AKI_POLICY_BASELINE)), true);
});

test("key order doesn't matter", () => {
  const reordered = {
    NoDefaultBookmarks: true,
    ExtensionSettings: {
      "uBlock0@raymondhill.net": { private_browsing: true, installation_mode: "normal_installed" },
    },
  };
  assert.equal(akiPoliciesOnly(reordered), true);
});

test("an extra policy -> banner shown", () => {
  const active = clone(AKI_POLICY_BASELINE);
  active.BlockAboutConfig = true; // an admin added something
  assert.equal(akiPoliciesOnly(active), false);
});

test("a changed uBlock entry -> banner shown", () => {
  const active = clone(AKI_POLICY_BASELINE);
  active.ExtensionSettings["uBlock0@raymondhill.net"].private_browsing = false;
  assert.equal(akiPoliciesOnly(active), false);
});

test("a different extension id -> banner shown", () => {
  const active = clone(AKI_POLICY_BASELINE);
  active.ExtensionSettings["evil@example.com"] = { installation_mode: "force_installed" };
  assert.equal(akiPoliciesOnly(active), false);
});

test("a baseline key absent from the active set -> still hidden (the real case)", () => {
  // The engine never reflects NoDefaultBookmarks back in getActivePolicies(),
  // so the real active set is ExtensionSettings only. That must still suppress.
  const active = clone(AKI_POLICY_BASELINE);
  delete active.NoDefaultBookmarks;
  assert.equal(akiPoliciesOnly(active), true);
});

test("the actual active policies from a build (Marionette, 5826f8f) -> hidden", () => {
  // What getActivePolicies() returned before EnableTrackingProtection was added.
  // Still a valid subset case (the baseline may carry extra keys).
  const active = {
    ExtensionSettings: {
      "uBlock0@raymondhill.net": { installation_mode: "normal_installed", private_browsing: true },
    },
  };
  assert.equal(akiPoliciesOnly(active), true);
});

test("the VERIFIED active set from build 2c89013 (Marionette) -> hidden", () => {
  // Exactly what getActivePolicies() returned on the 2.0.0 candidate. Note the
  // engine-added SitePolicies: [] — the reason the banner showed before this fix.
  const active = {
    ExtensionSettings: {
      "uBlock0@raymondhill.net": { installation_mode: "normal_installed", private_browsing: true },
    },
    EnableTrackingProtection: { Value: true, Category: "strict" },
    NoDefaultBookmarks: true,
    SitePolicies: [],
  };
  assert.equal(akiPoliciesOnly(active), true);
});

test("a real admin's non-empty SitePolicies -> banner shown", () => {
  const active = clone(AKI_POLICY_BASELINE);
  active.SitePolicies = [{ origin: "https://example.com", cookiePolicy: "reject" }];
  assert.equal(akiPoliciesOnly(active), false);
});

test("API unavailable or errored -> banner shown (fail open)", () => {
  assert.equal(akiPoliciesOnly(null), false);
  assert.equal(akiPoliciesOnly(undefined), false);
  assert.equal(akiPoliciesOnly("managed"), false);
  assert.equal(akiPoliciesOnly([]), false);
  assert.equal(akiPoliciesOnly({}), false);
});

test("deepEqual basics", () => {
  assert.equal(deepEqual({ a: [1, 2] }, { a: [1, 2] }), true);
  assert.equal(deepEqual({ a: [1, 2] }, { a: [2, 1] }), false);
  assert.equal(deepEqual({ a: 1 }, { a: 1, b: 2 }), false);
});
