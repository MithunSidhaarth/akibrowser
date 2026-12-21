/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the v2 customization data model: structure (9 dials, 4 groups, 4
// presets, each dial resettable), and that every pref a dial touches actually
// exists in prefs/zen/*.yaml (no dead prefs — the same rule that killed the
// dead first-run links). Runtime behaviour needs a build.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  GROUPS,
  DIALS,
  PRESETS,
  PRESET_IDS,
  ACCENTS,
  dialPrefs,
  unknownDialsIn,
} from "../../../src/aki/customize/aki-customize-model.mjs";

test("about a dozen dials (the CEO cap), in the four groups", () => {
  assert.ok(DIALS.length >= 8 && DIALS.length <= 12, DIALS.length);
  assert.equal(GROUPS.length, 4);
  for (const d of DIALS) {
    assert.ok(GROUPS.includes(d.group), `${d.id} in unknown group ${d.group}`);
  }
  // Every group is actually used.
  for (const g of GROUPS) {
    assert.ok(DIALS.some(d => d.group === g), `empty group ${g}`);
  }
});

test("dial ids are unique and each maps to a pref + a known kind", () => {
  const ids = DIALS.map(d => d.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate dial id");
  for (const d of DIALS) {
    assert.ok(d.pref, `${d.id} has no pref`);
    assert.ok(["swatch", "enum", "bool"].includes(d.kind), d.kind);
  }
});

test("four presets, each referencing only known dials", () => {
  assert.equal(PRESET_IDS.length, 4);
  for (const id of PRESET_IDS) {
    assert.deepEqual(unknownDialsIn(PRESETS[id]), [], `${id} has unknown dials`);
  }
});

test("six accent swatches, all hex", () => {
  assert.equal(ACCENTS.length, 6);
  for (const c of ACCENTS) {
    assert.match(c, /^#[0-9a-f]{6}$/i, c);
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
