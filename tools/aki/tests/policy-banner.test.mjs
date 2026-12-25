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

test("active set with the strict ETP policy (expected post-fix/etp-strict-policy) -> hidden", () => {
  // The expected getActivePolicies() shape once EnableTrackingProtection ships.
  // VERIFY against a real build: if the engine reflects extra default fields,
  // update AKI_POLICY_BASELINE.EnableTrackingProtection to match, or this + the
  // live banner check will fail.
  const active = {
    ExtensionSettings: {
      "uBlock0@raymondhill.net": { installation_mode: "normal_installed", private_browsing: true },
    },
    EnableTrackingProtection: { Value: true, Category: "strict" },
  };
  assert.equal(akiPoliciesOnly(active), true);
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
