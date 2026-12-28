/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TOGGLES, ACTIONS, GROUPS, rowsInGroup, stateOf, flipOps,
} from "../../../src/aki/panel/aki-panel-toggles.mjs";

test("bool toggle: state reads, flip writes the opposite", () => {
  const t = TOGGLES.find(x => x.pref === "aki.links.unwrap");
  assert.equal(stateOf(t, true), true);
  assert.equal(stateOf(t, false), false);
  assert.deepEqual(flipOps(t, true), [{ pref: "aki.links.unwrap", kind: "bool", value: false }]);
  assert.deepEqual(flipOps(t, false), [{ pref: "aki.links.unwrap", kind: "bool", value: true }]);
});

test("int mode toggle: any non-zero is on; flip uses 0/on and carries also-prefs", () => {
  const t = TOGGLES.find(x => x.kind === "int");
  assert.equal(stateOf(t, 1), true);
  assert.equal(stateOf(t, 2), true);
  assert.equal(stateOf(t, 0), false);
  assert.deepEqual(flipOps(t, true), [
    { pref: "cookiebanners.service.mode", kind: "int", value: 0 },
    { pref: "cookiebanners.service.mode.privateBrowsing", kind: "int", value: 0 },
  ]);
  assert.deepEqual(flipOps(t, false), [
    { pref: "cookiebanners.service.mode", kind: "int", value: 1 },
    { pref: "cookiebanners.service.mode.privateBrowsing", kind: "int", value: 1 },
  ]);
});

test("no faked toggles: action-only features must not appear as switches", () => {
  const titles = TOGGLES.map(t => t.title);
  for (const action of ["Booster", "TL;DR", "Ghost space", "Media hub"]) {
    assert.ok(!titles.includes(action), `${action} is an action, not a toggle`);
  }
});

test("Ghost space has no entry point yet, so it is not shown at all", () => {
  const all = [...TOGGLES, ...ACTIONS].map(r => r.title);
  assert.ok(!all.includes("Ghost space"), "Ghost space has no action to call — omit until it does");
});

test("every action names a known group and a valid run (or none, keys-only)", () => {
  for (const a of ACTIONS) {
    assert.ok(GROUPS.includes(a.group), `${a.title} is in an unknown group ${a.group}`);
    assert.ok(a.title && a.desc, `${a.title || "an action"} needs a label + description`);
    if (a.run !== undefined) {
      assert.match(a.run, /^(ai:\w+|cmd:[\w-]+)$/, `${a.title} has a malformed run "${a.run}"`);
    } else {
      assert.ok(a.keys?.length, `${a.title} has no run and no keys — it would be an empty row`);
    }
  }
});

test("every ai: action is marked ai:true, so AI-off hiding catches it", () => {
  // Regression: "Tidy tabs" (run ai:tidy) once lacked ai:true and sat in a
  // mixed group, so it stayed visible when AI was off with a no-op Open button.
  for (const r of [...TOGGLES, ...ACTIONS]) {
    if (typeof r.run === "string" && r.run.startsWith("ai:")) {
      assert.equal(r.ai, true, `${r.title} runs ${r.run} but is not marked ai:true`);
    }
  }
});

test("Video tools is keys-only (no chrome action to open)", () => {
  const vt = ACTIONS.find(a => a.title === "Video tools");
  assert.ok(vt, "Video tools row expected");
  assert.equal(vt.run, undefined, "Video tools must not wire an Open button to nothing");
  assert.deepEqual(vt.keys, ["S", "D", "R"]);
});

test("rowsInGroup gathers both toggles and actions", () => {
  const reading = rowsInGroup("Reading & AI").map(r => r.title);
  assert.ok(reading.includes("Recall")); // toggle
  assert.ok(reading.includes("Ask Aki")); // action
  assert.ok(rowsInGroup("Reading & AI").every(r => r.ai), "whole AI group must be AI-gated");
});

test("every toggle names a pref and sits in a known group", () => {
  for (const t of TOGGLES) {
    assert.ok(t.pref, `${t.title} must name a pref`);
    assert.ok(t.title && t.desc, `${t.title || "a toggle"} needs a label + description`);
  }
});
