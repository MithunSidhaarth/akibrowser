/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isOldSeededDawnFill,
  defaultSpaceAccent,
  carrierDarkAccent,
  DAWN_SEED,
} from "../../../src/zen/aki-v2/aki-default-fill.mjs";

// The exact shape #createFirstRunWorkspaces used before the paper default.
function oldSeed(color) {
  return {
    opacity: 0.35,
    gradientColors: [
      {
        c: color,
        isCustom: false,
        algorithm: "",
        isPrimary: true,
        lightness: Math.round((Math.max(...color) / 255) * 100),
        type: "explicit-lightness",
      },
    ],
  };
}

test("isOldSeededDawnFill matches each exact dawn seed", () => {
  for (const c of DAWN_SEED) {
    assert.equal(isOldSeededDawnFill(oldSeed(c)), true, `seed ${c}`);
  }
});

test("isOldSeededDawnFill rejects a user-themed space", () => {
  // Different opacity (user moved the slider).
  const a = oldSeed([238, 127, 192]);
  a.opacity = 0.6;
  assert.equal(isOldSeededDawnFill(a), false);

  // User-custom colour flag.
  const b = oldSeed([238, 127, 192]);
  b.gradientColors[0].isCustom = true;
  assert.equal(isOldSeededDawnFill(b), false);

  // A colour that isn't a dawn seed.
  assert.equal(isOldSeededDawnFill(oldSeed([10, 20, 30])), false);

  // Extra gradient stops (user added colours).
  const d = oldSeed([238, 127, 192]);
  d.gradientColors.push({ c: [0, 0, 0], isPrimary: false });
  assert.equal(isOldSeededDawnFill(d), false);

  // Wrong stored lightness (not our computed seed).
  const e = oldSeed([238, 127, 192]);
  e.gradientColors[0].lightness = 50;
  assert.equal(isOldSeededDawnFill(e), false);
});

test("isOldSeededDawnFill rejects the empty (paper) theme and junk", () => {
  assert.equal(isOldSeededDawnFill({ opacity: 0.5, gradientColors: [] }), false);
  assert.equal(isOldSeededDawnFill(null), false);
  assert.equal(isOldSeededDawnFill(undefined), false);
  assert.equal(isOldSeededDawnFill({}), false);
});

test("defaultSpaceAccent maps the default icons (with or without path)", () => {
  assert.equal(
    defaultSpaceAccent("chrome://browser/skin/zen-icons/selectable/rocket.svg"),
    "rgb(238, 127, 192)"
  );
  assert.equal(defaultSpaceAccent("briefcase.svg"), "rgb(255, 150, 136)");
  assert.equal(defaultSpaceAccent("heart.svg"), "rgb(170, 125, 230)");
});

test("defaultSpaceAccent returns null for a custom/unknown icon", () => {
  assert.equal(defaultSpaceAccent("star.svg"), null);
  assert.equal(defaultSpaceAccent(""), null);
  assert.equal(defaultSpaceAccent(undefined), null);
  assert.equal(defaultSpaceAccent(null), null);
});

test("carrierDarkAccent maps default dot colours to the dark palette", () => {
  assert.equal(carrierDarkAccent("rgb(238, 127, 192)"), "#d87ec4"); // Job
  assert.equal(carrierDarkAccent("rgb(255, 150, 136)"), "#ff9e7a"); // Work
  assert.equal(carrierDarkAccent("rgb(170, 125, 230)"), "#8d7bff"); // Home
});

test("carrierDarkAccent passes a non-default colour through unchanged", () => {
  // A user-themed space keeps its own accent as the carrier.
  assert.equal(carrierDarkAccent("rgb(10, 20, 30)"), "rgb(10, 20, 30)");
  assert.equal(carrierDarkAccent("#123456"), "#123456");
  assert.equal(carrierDarkAccent(""), null);
  assert.equal(carrierDarkAccent(null), null);
});
