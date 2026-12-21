/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Read a repo file with its /* comments */ removed, so prose never matches.
const read = path =>
  readFileSync(new URL("../../../" + path, import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");

// Pseudo-elements drawn on #zen-workspaces-button itself (not on its
// children), written flat (#zen-workspaces-button::before) or nested
// (&::before inside a #zen-workspaces-button { } block).
function containerPseudos(css) {
  const used = new Set();
  for (const m of css.matchAll(/#zen-workspaces-button::(before|after)/g)) {
    used.add(m[1]);
  }
  for (const block of css.matchAll(/#zen-workspaces-button\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    for (const m of block[1].matchAll(/&(?::[\w-]+(?:\([^)]*\))?)*::(before|after)\s*\{/g)) {
      used.add(m[1]);
    }
  }
  return used;
}

// The expanded switcher (aki-sidebar.css) and the rail (aki-rail.css) each
// draw a highlight on the space buttons' container. On one shared box,
// folding the sidebar would turn translateX(i * 100%) into
// translateY(i * 36px) and slide the highlight diagonally for 360ms.
test("rail highlight never shares a pseudo-element with the expanded switcher", () => {
  const sidebar = containerPseudos(read("src/aki/sidebar/aki-sidebar.css"));
  const rail = containerPseudos(read("src/aki/v2/aki-rail.css"));
  assert.ok(sidebar.size > 0, "expected the expanded switcher's highlight in aki-sidebar.css");
  assert.ok(rail.size > 0, "expected the rail highlight in aki-rail.css");
  const shared = [...rail].filter(p => sidebar.has(p));
  assert.deepEqual(shared, [], `both files draw on #zen-workspaces-button::${shared[0]}`);
});
