/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// The command bar's space scope (docs/upgrade/design/features/commandbar.html).
import test from "node:test";
import assert from "node:assert/strict";
import { SCOPES, nextScope, normalizeScope, showsTabs, scopeTabs, showsChips } from "../../../src/aki/urlbar/aki-commandbar-scope.mjs";

test("Tab cycles space -> all -> history -> space", () => {
  assert.deepEqual(SCOPES, ["space", "all", "history"]);
  assert.equal(nextScope("space"), "all");
  assert.equal(nextScope("all"), "history");
  assert.equal(nextScope("history"), "space");
});
test("an unknown stored scope is treated as space", () => {
  assert.equal(normalizeScope("ledger"), "space");
  assert.equal(normalizeScope(undefined), "space");
  assert.equal(normalizeScope("all"), "all");
});
test("history scope shows no open tabs, others do", () => {
  assert.equal(showsTabs("space"), true);
  assert.equal(showsTabs("all"), true);
  assert.equal(showsTabs("history"), false);
});
test("scopeTabs: current space + essentials first, others only when 'all'", () => {
  const tabs = [
    { id: 1, space: "home" },
    { id: 2, space: "work" },
    { id: 3, essential: true, space: "home" },
    { id: 4, space: "work" },
  ];
  assert.deepEqual(scopeTabs(tabs, "work", "space").map(t => t.id), [2, 3, 4]);
  assert.deepEqual(scopeTabs(tabs, "work", "all").map(t => t.id), [2, 3, 4, 1]);
  assert.deepEqual(scopeTabs(tabs, "work", "history"), []);
});
test("chips hidden on a near-empty first run", () => {
  assert.equal(showsChips({ historyCount: 2, otherTabCount: 0 }), false);
  assert.equal(showsChips({ historyCount: 5, otherTabCount: 0 }), true);
  assert.equal(showsChips({ historyCount: 0, otherTabCount: 1 }), true);
});
