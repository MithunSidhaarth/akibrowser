/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { dawnPhaseForHour, msUntilNextPhase, DAWN_PHASES } from "../../../src/aki/design/aki-dawn.mjs";

test("phases follow the dawn arc", () => {
  assert.equal(dawnPhaseForHour(7), "morning");
  assert.equal(dawnPhaseForHour(14), "afternoon");
  assert.equal(dawnPhaseForHour(19), "dusk");
  assert.equal(dawnPhaseForHour(23), "night");
  assert.equal(dawnPhaseForHour(3), "night");
  assert.equal(dawnPhaseForHour(6), "morning");
  assert.equal(dawnPhaseForHour(-1), "night");
});

test("every phase has the full palette", () => {
  for (const p of Object.values(DAWN_PHASES)) {
    for (const k of ["chrome", "panel", "accent", "ink", "line"]) assert.match(p[k], /^#[0-9a-f]{6}$/);
  }
});

test("next phase boundary", () => {
  const d = new Date(2026, 11, 4, 11, 30, 0);
  assert.equal(msUntilNextPhase(d), 30 * 60 * 1000);
  const late = new Date(2026, 11, 4, 22, 0, 0);
  assert.equal(msUntilNextPhase(late), 8 * 60 * 60 * 1000);
});
