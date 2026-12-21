/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the pure apply/reset/diff logic for the v2 picker.
import test from "node:test";
import assert from "node:assert/strict";
import {
  writesFor,
  presetWrites,
  resetWrites,
  resetAllWrites,
  editedDials,
  countEdited,
} from "../../../src/aki/customize/aki-customize-apply.mjs";

test("enum with a value writes the backing pref", () => {
  assert.deepEqual(writesFor("corners", "soft"), [
    { pref: "zen.theme.border-radius", value: 10 },
  ]);
  assert.deepEqual(writesFor("textSize", "125"), [
    { pref: "aki.ui-text-scale", value: 125 },
  ]);
});

test("swatch writes the accent fill hex", () => {
  assert.deepEqual(writesFor("accent", "graphite"), [
    { pref: "zen.theme.accent-color", value: "#4a4553" },
  ]);
});

test("bool writes primary + sibling prefs together", () => {
  assert.deepEqual(writesFor("compact", true), [
    { pref: "zen.view.compact.hide-tabbar", value: true },
    { pref: "zen.view.compact.hide-toolbar", value: true },
  ]);
  assert.deepEqual(writesFor("blur", false), [
    { pref: "zen.theme.acrylic-sidebar", value: false },
    { pref: "zen.theme.acrylic-urlbar", value: false },
  ]);
});

test("windowDots maps the three states to the two prefs", () => {
  assert.deepEqual(writesFor("windowDots", "right"), [
    { pref: "zen.view.hide-window-controls", value: false },
    { pref: "zen.view.experimental-force-window-controls-left", value: false },
  ]);
  assert.deepEqual(writesFor("windowDots", "left"), [
    { pref: "zen.view.hide-window-controls", value: false },
    { pref: "zen.view.experimental-force-window-controls-left", value: true },
  ]);
  assert.deepEqual(writesFor("windowDots", "hidden"), [
    { pref: "zen.view.hide-window-controls", value: true },
    { pref: "zen.view.experimental-force-window-controls-left", value: false },
  ]);
});

test("sidebar keeps the Zen expanded bool in step", () => {
  assert.deepEqual(writesFor("sidebar", "expanded"), [
    { pref: "aki.sidebar.mode", value: "expanded" },
    { pref: "zen.view.sidebar-expanded", value: true },
  ]);
  assert.deepEqual(writesFor("sidebar", "rail"), [
    { pref: "aki.sidebar.mode", value: "rail" },
    { pref: "zen.view.sidebar-expanded", value: false },
  ]);
  assert.deepEqual(writesFor("sidebar", "auto"), [
    { pref: "aki.sidebar.mode", value: "auto" },
    { pref: "zen.view.sidebar-expanded", value: false },
  ]);
});

test("unknown dial/option throw (no silent no-op write)", () => {
  assert.throws(() => writesFor("nope", "x"));
  assert.throws(() => writesFor("corners", "nope"));
  assert.throws(() => writesFor("accent", "amber"));
});

test("presetWrites expands Quiet to its eight dials, never windowDots", () => {
  const writes = presetWrites("quiet");
  const prefs = writes.map(w => w.pref);
  // 8 dials; compact/blur/sidebar each add a sibling pref -> 11 writes.
  assert.equal(writes.length, 11);
  assert.ok(!prefs.includes("zen.view.hide-window-controls"), "no windowDots");
  assert.ok(prefs.includes("zen.theme.accent-color"));
  assert.ok(prefs.includes("aki.density"));
});

test("reset: per-dial returns the active preset's value; reset-all is Quiet", () => {
  // In Focus, density resets to compact.
  assert.deepEqual(resetWrites("focus", "density"), [
    { pref: "aki.density", value: "compact" },
  ]);
  // windowDots is not in any preset -> no reset writes.
  assert.deepEqual(resetWrites("focus", "windowDots"), []);
  // Reset all == apply Quiet.
  assert.deepEqual(resetAllWrites(), presetWrites("quiet"));
});

test("editedDials/countEdited compare current against the active preset", () => {
  // Start from Focus; user switched density to roomy and accent to pink.
  const current = {
    theme: "system", accent: "pink", sidebar: "rail", density: "roomy",
    compact: true, corners: "soft", blur: false, textSize: "100",
  };
  assert.deepEqual(editedDials("focus", current).sort(), ["accent", "density"]);
  assert.equal(countEdited("focus", current), 2);
  // windowDots differences are ignored (not part of the preset).
  assert.equal(countEdited("focus", { ...current, windowDots: "left" }), 2);
});
