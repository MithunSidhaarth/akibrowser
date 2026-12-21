/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the v2 customization data model against the Designer's spec
// (v2-customize.html): 9 dials in 4 groups (Look/Layout/Window/Text), the
// exact dial set, 4 presets with the authoritative values, 6 AA accents, and
// that every pref a dial touches exists in prefs/zen/*.yaml (no dead prefs).
// Runtime behaviour needs a build.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  GROUPS,
  DIALS,
  PRESETS,
  PRESET_IDS,
  DEFAULT_PRESET,
  ACCENTS,
  dial,
  dialPrefs,
  unknownDialsIn,
} from "../../../src/aki/customize/aki-customize-model.mjs";

test("nine dials in the four spec groups, in order", () => {
  assert.deepEqual(GROUPS, ["look", "layout", "window", "text"]);
  assert.deepEqual(
    DIALS.map(d => d.id),
    ["theme", "accent", "sidebar", "density", "compact", "windowDots", "corners", "blur", "textSize"]
  );
  assert.deepEqual(
    DIALS.map(d => d.group),
    ["look", "look", "layout", "layout", "layout", "window", "window", "window", "text"]
  );
});

test("the dropped dials are NOT present (toolbar, start-page)", () => {
  assert.equal(dial("toolbar"), undefined);
  assert.equal(dial("startTheme"), undefined);
});

test("four presets, default is quiet, each references only known dials", () => {
  assert.deepEqual(PRESET_IDS, ["quiet", "focus", "roomy", "high-contrast"]);
  assert.equal(DEFAULT_PRESET, "quiet");
  for (const id of PRESET_IDS) {
    assert.deepEqual(unknownDialsIn(PRESETS[id]), [], `${id} has unknown dials`);
  }
});

test("presets set the eight look/layout/window/text dials but never windowDots", () => {
  const expected = ["theme", "accent", "sidebar", "density", "compact", "corners", "blur", "textSize"].sort();
  for (const id of PRESET_IDS) {
    assert.deepEqual(Object.keys(PRESETS[id]).sort(), expected, id);
    assert.ok(!("windowDots" in PRESETS[id]), `${id} must not set windowDots`);
  }
});

test("preset values match the Designer's table", () => {
  assert.equal(PRESETS.quiet.density, "comfortable");
  assert.equal(PRESETS.focus.density, "compact");
  assert.equal(PRESETS.roomy.density, "roomy");
  assert.equal(PRESETS.focus.compact, true);
  assert.equal(PRESETS.quiet.compact, false);
  assert.equal(PRESETS["high-contrast"].corners, "sharp");
  assert.equal(PRESETS.roomy.corners, "round");
  assert.equal(PRESETS.focus.accent, "graphite");
  assert.equal(PRESETS.quiet.accent, "coral");
  assert.equal(PRESETS["high-contrast"].textSize, "125");
  // Blur is off in every preset (north star: one blur max, default off).
  for (const id of PRESET_IDS) {
    assert.equal(PRESETS[id].blur, false, id);
  }
});

test("six AA accents, graphite not amber, each with clamped text + ratios", () => {
  assert.deepEqual(ACCENTS.map(a => a.id), ["coral", "pink", "violet", "cyan", "moss", "graphite"]);
  assert.ok(!ACCENTS.some(a => a.id === "amber"));
  for (const a of ACCENTS) {
    assert.match(a.fill, /^#[0-9a-f]{6}$/i, a.id);
    assert.match(a.light, /^#[0-9a-f]{6}$/i, a.id);
    assert.match(a.dark, /^#[0-9a-f]{6}$/i, a.id);
    assert.ok(a.ratioLight >= 4.5, `${a.id} light ${a.ratioLight}`);
    assert.ok(a.ratioDark >= 4.5, `${a.id} dark ${a.ratioDark}`);
  }
});

test("every enum dial offers exactly three options; bools none", () => {
  for (const d of DIALS) {
    if (d.kind === "enum") {
      assert.equal(d.options.length, 3, `${d.id} options`);
    }
    if (d.kind === "bool") {
      assert.ok(!d.options, `${d.id} is a toggle, no options`);
    }
  }
});

test("no dead prefs: every pref a dial touches exists in prefs/zen/*.yaml", () => {
  const dir = new URL("../../../prefs/zen/", import.meta.url);
  const yaml = readdirSync(dir)
    .filter(f => f.endsWith(".yaml"))
    .map(f => readFileSync(new URL(f, dir), "utf8"))
    .join("\n");
  const declared = new Set(
    [...yaml.matchAll(/^- name:\s*(\S+)\s*$/gm)].map(m => m[1])
  );
  for (const d of DIALS) {
    for (const p of dialPrefs(d)) {
      assert.ok(declared.has(p), `pref ${p} (dial ${d.id}) not declared in prefs/zen`);
    }
  }
});
