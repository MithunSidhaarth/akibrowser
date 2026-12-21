/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the v2 customization data model against the Designer's spec
// (v2-customize.html): 7 dials in 3 groups (Look/Layout/Window) — Density,
// Interface-text-size and Sidebar "Auto" are withheld until a consumer reads
// their prefs — the 4 presets with the authoritative values, 6 AA accents,
// and that every pref a dial touches exists in prefs/zen/*.yaml (no dead prefs).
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
  optionIds,
  unknownDialsIn,
} from "../../../src/aki/customize/aki-customize-model.mjs";

test("seven dials in the three live groups, in order", () => {
  assert.deepEqual(GROUPS, ["look", "layout", "window"]);
  assert.deepEqual(
    DIALS.map(d => d.id),
    ["theme", "accent", "sidebar", "compact", "windowDots", "corners", "blur"]
  );
  assert.deepEqual(
    DIALS.map(d => d.group),
    ["look", "look", "layout", "layout", "window", "window", "window"]
  );
});

test("withheld + dropped dials are NOT present", () => {
  // Withheld until their consumers land (honesty bar: no dial that does nothing).
  assert.equal(dial("density"), undefined);
  assert.equal(dial("textSize"), undefined);
  // Never shipped.
  assert.equal(dial("toolbar"), undefined);
  assert.equal(dial("startTheme"), undefined);
  // "text" group is gone with its only dial.
  assert.ok(!GROUPS.includes("text"));
});

test("sidebar offers only Rail/Expanded — Auto is withheld", () => {
  assert.deepEqual(optionIds(dial("sidebar")), ["rail", "expanded"]);
});

test("blur owns one pref only (one blur max, no urlbar acrylic)", () => {
  assert.deepEqual(dialPrefs(dial("blur")), ["zen.theme.acrylic-sidebar"]);
});

test("four presets, default is quiet, each references only known dials", () => {
  assert.deepEqual(PRESET_IDS, ["quiet", "focus", "roomy", "high-contrast"]);
  assert.equal(DEFAULT_PRESET, "quiet");
  for (const id of PRESET_IDS) {
    assert.deepEqual(unknownDialsIn(PRESETS[id]), [], `${id} has unknown dials`);
  }
});

test("presets set the six look/layout/window dials but never windowDots", () => {
  const expected = ["theme", "accent", "sidebar", "compact", "corners", "blur"].sort();
  for (const id of PRESET_IDS) {
    assert.deepEqual(Object.keys(PRESETS[id]).sort(), expected, id);
    assert.ok(!("windowDots" in PRESETS[id]), `${id} must not set windowDots`);
  }
});

test("preset values match the Designer's table (default accent is violet)", () => {
  assert.equal(PRESETS.quiet.sidebar, "expanded");
  assert.equal(PRESETS.focus.sidebar, "rail");
  assert.equal(PRESETS.focus.compact, true);
  assert.equal(PRESETS.quiet.compact, false);
  assert.equal(PRESETS["high-contrast"].corners, "sharp");
  assert.equal(PRESETS.roomy.corners, "round");
  // Default accent is Violet, not Coral (coherent with v1.2 violet links/focus).
  assert.equal(PRESETS.quiet.accent, "violet");
  assert.equal(PRESETS.roomy.accent, "violet");
  assert.equal(PRESETS.focus.accent, "graphite");
  // #11 (Designer-corrected): high contrast keeps the user's scheme (System)
  // and uses the scheme-adaptive Ink accent, which clears 7:1 on BOTH
  // surfaces — not graphite (4.73 on dark) and not a forced Light theme.
  assert.equal(PRESETS["high-contrast"].theme, "system");
  assert.equal(PRESETS["high-contrast"].accent, "ink");
  {
    const ink = ACCENTS.find(a => a.id === "ink");
    assert.ok(ink, "an ink accent must exist");
    assert.ok(ink.ratioLight >= 7, "ink must be high-contrast on light");
    assert.ok(ink.ratioDark >= 7, "ink must be high-contrast on dark");
  }
  // Blur is off in every preset (north star: one blur max, default off).
  for (const id of PRESET_IDS) {
    assert.equal(PRESETS[id].blur, false, id);
  }
});

test("seven AA accents, graphite not amber, each with clamped text + ratios", () => {
  assert.deepEqual(ACCENTS.map(a => a.id), ["coral", "pink", "violet", "cyan", "moss", "graphite", "ink"]);
  assert.ok(!ACCENTS.some(a => a.id === "amber"));
  for (const a of ACCENTS) {
    assert.match(a.fill, /^#[0-9a-f]{6}$/i, a.id);
    assert.match(a.light, /^#[0-9a-f]{6}$/i, a.id);
    assert.match(a.dark, /^#[0-9a-f]{6}$/i, a.id);
    assert.ok(a.ratioLight >= 4.5, `${a.id} light ${a.ratioLight}`);
    assert.ok(a.ratioDark >= 4.5, `${a.id} dark ${a.ratioDark}`);
  }
});

test("enum dials offer two or three options; bools none", () => {
  for (const d of DIALS) {
    if (d.kind === "enum") {
      assert.ok(d.options.length >= 2 && d.options.length <= 3, `${d.id} options`);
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
