/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, spaceLightPercent, spaceEdgeColor, parseColor } from "../../../src/aki/v2/aki-v2-logic.mjs";

test("contrastRatio is symmetric and matches known pairs", () => {
  // Black on white is the WCAG maximum, 21:1.
  assert.ok(Math.abs(contrastRatio([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
  assert.equal(contrastRatio([0, 0, 0], [255, 255, 255]), contrastRatio([255, 255, 255], [0, 0, 0]));
  assert.equal(contrastRatio([128, 128, 128], [128, 128, 128]), 1);
});

// Real values from the Designer's tokens-chrome.css (light / dark).
const BG_LIGHT = "#f4f2ee";
const BG_DARK = "#100f14";
const FAINT_LIGHT = "#6b6670";
const FAINT_DARK = "#958fa2";

// The three Dawn space colours from the hand-off.
const CORAL = "#ff9e7a";
const VIOLET = "#8d7bff";
const CYAN = "#59d0ff";

test("the three default Dawn colours keep the full 7% tint on a light chrome", () => {
  for (const space of [CORAL, VIOLET, CYAN]) {
    assert.equal(spaceLightPercent({ space, bg: BG_LIGHT, textFaint: FAINT_LIGHT, start: 0.07 }), 0.07);
  }
});

test("the three default Dawn colours keep the full 6% tint on a dark chrome", () => {
  for (const space of [CORAL, VIOLET, CYAN]) {
    assert.equal(spaceLightPercent({ space, bg: BG_DARK, textFaint: FAINT_DARK, start: 0.06 }), 0.06);
  }
});

test("a dark user colour steps down to 3% when 7% would hurt faint text", () => {
  // #707070 on white is about 4.95:1. A near-black wash at 7% drops it under
  // 4.5:1; at 3% it still passes.
  const p = spaceLightPercent({ space: "#000000", bg: "#ffffff", textFaint: "#707070", start: 0.07 });
  assert.equal(p, 0.03);
});

test("when even 3% fails, the tint is dropped entirely", () => {
  // #767676 on white is 4.54:1, so any darkening wash fails.
  const p = spaceLightPercent({ space: "#202024", bg: "#ffffff", textFaint: "#767676", start: 0.07 });
  assert.equal(p, 0);
});

test("the clamp never returns a value above the start", () => {
  const p = spaceLightPercent({ space: CORAL, bg: BG_LIGHT, textFaint: FAINT_LIGHT, start: 0.07 });
  assert.ok(p <= 0.07);
});

test("unparseable or transparent inputs yield no tint, never a guess", () => {
  assert.equal(spaceLightPercent({ space: "not-a-colour", bg: BG_LIGHT, textFaint: FAINT_LIGHT }), 0);
  assert.equal(spaceLightPercent({ space: "rgba(255,158,122,0)", bg: BG_LIGHT, textFaint: FAINT_LIGHT }), 0);
  assert.equal(spaceLightPercent({}), 0);
});

test("spaceEdgeColor keeps an already-contrasting colour unchanged", () => {
  // Black on white is 21:1, well over the 3:1 UI threshold.
  assert.equal(spaceEdgeColor({ space: "#000000", bg: "#ffffff", ink: "#000" }), "rgb(0, 0, 0)");
});

test("spaceEdgeColor clamps a pale colour until the edge clears 3:1", () => {
  // A near-background pale colour would be an invisible edge on light chrome.
  const ink = "#17131f"; // dark chrome ink
  const out = spaceEdgeColor({ space: "#efe9e2", bg: BG_LIGHT, ink });
  assert.ok(out.startsWith("rgb("));
  assert.ok(contrastRatio(parseColor(out), parseColor(BG_LIGHT)) >= 3);
});

test("spaceEdgeColor works the other way on dark chrome (mix toward light ink)", () => {
  const out = spaceEdgeColor({ space: "#1b1a22", bg: BG_DARK, ink: "#f2eff6" });
  assert.ok(contrastRatio(parseColor(out), parseColor(BG_DARK)) >= 3);
});

test("spaceEdgeColor returns '' for unparseable or transparent space (CSS falls back)", () => {
  assert.equal(spaceEdgeColor({ space: "not-a-colour", bg: BG_LIGHT }), "");
  assert.equal(spaceEdgeColor({ space: "rgba(255,158,122,0)", bg: BG_LIGHT }), "");
  assert.equal(spaceEdgeColor({ space: CORAL, bg: "nope" }), "");
});
