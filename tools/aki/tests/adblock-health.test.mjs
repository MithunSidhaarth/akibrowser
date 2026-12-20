/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADBLOCK_WARNINGS,
  PRIVATE_PERMISSION,
  adblockHealth,
  adblockSnapshot,
} from "../../../src/aki/v2/aki-v2-logic.mjs";

test("snapshot is null when the add-on is missing", () => {
  assert.equal(adblockSnapshot(null, null), null);
  assert.equal(adblockSnapshot(undefined, { permissions: [] }), null);
});

test("snapshot reads active, userDisabled and the private-window grant", () => {
  const addon = { isActive: true, userDisabled: false };
  const yes = adblockSnapshot(addon, { permissions: [PRIVATE_PERMISSION] });
  assert.deepEqual(yes, { active: true, userDisabled: false, privateAllowed: true });

  const no = adblockSnapshot(addon, { permissions: [] });
  assert.equal(no.privateAllowed, false);
  // Missing perms object is treated as "not allowed", not a crash.
  assert.equal(adblockSnapshot(addon, null).privateAllowed, false);
});

test("missing add-on means ads are not blocked: offer install", () => {
  const h = adblockHealth(null);
  assert.equal(h.state, "missing");
  assert.equal(h.fix, "install");
  assert.equal(h.privateWindows, false);
});

test("user turned it off: their choice, no warning, no fix", () => {
  const h = adblockHealth({ active: false, userDisabled: true, privateAllowed: true });
  assert.equal(h.state, "off");
  assert.equal(h.fix, null);
  assert.equal(ADBLOCK_WARNINGS.off, undefined); // no toast copy for a choice
});

test("installed but not running is broken: open add-ons", () => {
  const h = adblockHealth({ active: false, userDisabled: false, privateAllowed: true });
  assert.equal(h.state, "broken");
  assert.equal(h.fix, "open-addons");
});

test("running is ok", () => {
  const h = adblockHealth({ active: true, userDisabled: false, privateAllowed: true });
  assert.equal(h.state, "ok");
  assert.equal(h.fix, null);
});

test("privateWindows is carried through from the snapshot", () => {
  assert.equal(adblockHealth({ active: true, userDisabled: false, privateAllowed: false }).privateWindows, false);
  assert.equal(adblockHealth({ active: true, userDisabled: false, privateAllowed: true }).privateWindows, true);
});

test("every warned state has user-facing copy", () => {
  for (const snap of [null, { active: false, userDisabled: false, privateAllowed: true }]) {
    const h = adblockHealth(snap);
    assert.equal(typeof ADBLOCK_WARNINGS[h.state], "string", `copy for ${h.state}`);
    assert.ok(ADBLOCK_WARNINGS[h.state].length > 0);
  }
});
