/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Privacy gate: AI is OFF on a clean install (family.md — a clean install
 * shows no AI; the user opts in with one switch). These are source-level
 * invariants, not runtime behaviour: they fail loudly if a future change flips
 * the default back on or drops one of the gates. The in-browser behaviour still
 * needs a build to verify (CLAUDE.md §6).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = p => readFileSync(resolve(ROOT, p), "utf8");

/** Value of a `- name: <pref>` / `value: <v>` pair in a ffprefs YAML file. */
function prefValue(yaml, name) {
  const re = new RegExp(`- name:\\s*${name.replace(/\./g, "\\.")}\\s*\\n\\s*value:\\s*(\\S+)`);
  const m = yaml.match(re);
  return m ? m[1] : undefined;
}

test("aki.ai.enabled defaults to false (opt-in)", () => {
  assert.equal(prefValue(read("prefs/zen/aki-ai.yaml"), "aki.ai.enabled"), "false");
});

test("Recall stays off by default (double opt-in)", () => {
  assert.equal(prefValue(read("prefs/zen/aki-ai.yaml"), "aki.ai.recall.enabled"), "false");
});

test("CSS hides every AI chrome surface when :root has no aki-ai attribute", () => {
  const css = read("src/aki/ai/aki-ai.css");
  // One rule, selector then body, that display:none's the AI surfaces off.
  const m = css.match(/:root:not\(\[aki-ai\]\)\s+:is\(([^)]*)\)\s*\{\s*display:\s*none\s*!important;/);
  assert.ok(m, "missing the :root:not([aki-ai]) display:none gate");
  for (const id of ["#aki-ai-urlbar-button", ".aki-ai-menuitem", "#aki-ai-sep", "#aki-ai-tab-sep"]) {
    assert.ok(m[1].includes(id), `AI gate must cover ${id}`);
  }
});

test("AkiAI controller refuses to act while disabled", () => {
  const js = read("src/aki/ai/AkiAI.mjs");
  // open() and screenshotAndAsk() early-return; the key handler is guarded.
  assert.match(js, /open\(mode = "ask"\)\s*\{\s*\n\s*if \(!this\.enabled\)/);
  assert.match(js, /async screenshotAndAsk\(browser\)\s*\{\s*\n\s*if \(!this\.enabled/);
  assert.match(js, /if \(this\.enabled\)\s*\{\s*\n\s*fn\(\);/);
});

test("AkiAI actor is registered only while the pref is on", () => {
  assert.match(read("src/zen/common/sys/ZenActorsManager.sys.mjs"), /enablePreference:\s*"aki\.ai\.enabled"/);
});

test("enabled checks fail safe: a missing pref reads as OFF", () => {
  // The fallback must be false everywhere aki.ai.enabled is read, so a profile
  // somehow missing the pref gets AI off, not on.
  assert.match(read("src/aki/ai/AkiAI.mjs"), /getBoolPref\(PREF_ON, false\)/);
  assert.doesNotMatch(read("src/aki/ai/AkiAI.mjs"), /getBoolPref\(PREF_ON, true\)/);
  assert.doesNotMatch(read("src/zen/aki-ai/actors/AkiAIChild.sys.mjs"), /getBoolPref\("aki\.ai\.enabled", true\)/);
});
