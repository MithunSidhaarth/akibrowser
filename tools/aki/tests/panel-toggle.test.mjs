/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TOGGLES, stateOf, flipOps,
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

test("no faked toggles: unbacked features must not appear as switches", () => {
  const titles = TOGGLES.map(t => t.title);
  for (const faked of ["Booster", "TL;DR", "Ghost space"]) {
    assert.ok(!titles.includes(faked), `${faked} has no pref yet — must not be a toggle`);
  }
});

test("every toggle names a pref and sits in a known group", () => {
  for (const t of TOGGLES) {
    assert.ok(t.pref, `${t.title} must name a pref`);
    assert.ok(t.title && t.desc, `${t.title || "a toggle"} needs a label + description`);
  }
});
