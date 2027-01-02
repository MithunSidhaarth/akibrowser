// The "Aki couldn't update automatically" popup came from Gecko checking a dead
// update host until it gave up. Keep these four in step, so a build either has a
// live host and the updater on, or a dead host and the updater fully off.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { akiPoliciesOnly } from "../../../src/aki/settings/aki-policy-banner-logic.mjs";

const read = p => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
const policies = JSON.parse(read("src/zen/distribution/policies.json")).policies;
const host = JSON.parse(read("surfer.json")).updateHostname;
const live = !host.endsWith(".invalid");

const pref = name => {
  const m = read("prefs/zen/aki-update.yaml").match(
    new RegExp(`^- name: ${name.replaceAll(".", "\\.")}[^\\n]*\\n\\s+value: (\\S+)`, "m")
  );
  assert.ok(m, `${name} not found in aki-update.yaml`);
  return m[1] === "true";
};

test("surfer.json and the engine patch name the same update host", () => {
  const m = read("src/build/moz-build.patch").match(
    /^\+\s+appini_defines\["MOZ_APPUPDATE_HOST"\] = "([^"]+)"/m
  );
  assert.equal(m?.[1], host);
});

test("Gecko's background checks are off exactly while the host is dead", () => {
  assert.equal(policies.DisableAppUpdate === true, !live);
});

test("exactly one update flow is on", () => {
  assert.equal(pref("aki.update.gecko-updater.enabled"), live);
  assert.equal(pref("aki.update.check.enabled"), !live);
});

test("the policies we ship never show the 'managed by your organization' banner", () => {
  assert.equal(akiPoliciesOnly({ ...policies, SitePolicies: [] }), true);
});
