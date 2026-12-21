/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// #3 "count theatre" guard: a FRESH profile must read as Quiet with nothing
// edited. Feeds the shipped prefs/zen/*.yaml defaults through optionFromPrefs
// and asserts editedDials('quiet') === []. If a default drifts from Quiet, a
// brand-new window would open "Quiet, edited: N", which this catches.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  DIALS,
  DEFAULT_PRESET,
  dialPrefs,
} from "../../../src/aki/customize/aki-customize-model.mjs";
import {
  optionFromPrefs,
  editedDials,
} from "../../../src/aki/customize/aki-customize-apply.mjs";

// Minimal YAML reader for the "- name: X / value: Y" pairs these files use.
function loadDefaults() {
  const dir = new URL("../../../prefs/zen/", import.meta.url);
  const text = readdirSync(dir)
    .filter(f => f.endsWith(".yaml"))
    .map(f => readFileSync(new URL(f, dir), "utf8"))
    .join("\n");
  const defaults = new Map();
  // name, then any intervening lines (comments, hidden:, cpptype: ...) that
  // don't start a new entry, then the first value: line.
  const re = /^- name:\s*(\S+)\s*\n(?:(?!- name:)[^\n]*\n)*?\s*value:\s*(.+?)\s*$/gm;
  for (const m of text.matchAll(re)) {
    defaults.set(m[1], coerce(m[2]));
  }
  return defaults;
}

function coerce(raw) {
  let v = raw.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+$/.test(v)) return Number(v);
  return v;
}

test("a fresh profile reads as Quiet with nothing edited (#3)", () => {
  const defaults = loadDefaults();
  // Every pref each dial reads must have a shipped default (no implicit Gecko
  // fallback that could silently differ).
  for (const d of DIALS) {
    for (const p of dialPrefs(d)) {
      assert.ok(defaults.has(p), `no shipped default for ${p} (dial ${d.id})`);
    }
  }
  const get = p => defaults.get(p);
  const current = {};
  for (const d of DIALS) {
    current[d.id] = optionFromPrefs(d.id, get);
  }
  assert.deepEqual(
    editedDials(DEFAULT_PRESET, current),
    [],
    `fresh profile is not Quiet; current = ${JSON.stringify(current)}`
  );
});
