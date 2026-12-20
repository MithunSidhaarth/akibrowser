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
  readHealth,
} from "../../../src/aki/v2/aki-v2-logic.mjs";

const addon = (over = {}) => ({ isActive: true, userDisabled: false, ...over });
const perms = (allowed) => ({ permissions: allowed ? [PRIVATE_PERMISSION] : [] });

test("snapshot is null when the add-on is missing", () => {
  assert.equal(adblockSnapshot(null, null), null);
  assert.equal(adblockSnapshot(undefined, perms(true)), null);
});

test("snapshot reads active, userDisabled and the private-window grant", () => {
  assert.deepEqual(adblockSnapshot(addon(), perms(true)), {
    active: true,
    userDisabled: false,
    privateAllowed: true,
  });
  assert.equal(adblockSnapshot(addon(), perms(false)).privateAllowed, false);
  // Missing perms object is treated as "not allowed", not a crash.
  assert.equal(adblockSnapshot(addon(), null).privateAllowed, false);
});

test("missing add-on: ads are not blocked, open add-ons", () => {
  const h = adblockHealth(null);
  assert.equal(h.state, "missing");
  assert.equal(h.fix, "open-addons");
  assert.equal(h.privateWindows, false);
});

test("user turned it off: a choice, surfaced with turn-on, no warning toast", () => {
  const h = adblockHealth({ active: false, userDisabled: true, privateAllowed: true });
  assert.equal(h.state, "off");
  assert.equal(h.fix, "turn-on"); // UI offers one-click turn-on
  assert.equal(ADBLOCK_WARNINGS.off, undefined); // but no nag toast
});

test("installed but not running is broken: open add-ons", () => {
  const h = adblockHealth({ active: false, userDisabled: false, privateAllowed: true });
  assert.equal(h.state, "broken");
  assert.equal(h.fix, "open-addons");
});

test("running but not in private windows is private-off, never ok (BLOCKER)", () => {
  const h = adblockHealth({ active: true, userDisabled: false, privateAllowed: false });
  assert.equal(h.state, "private-off");
  assert.equal(h.fix, "grant-private");
  assert.equal(h.privateWindows, false);
});

test("running and allowed in private windows is ok", () => {
  const h = adblockHealth({ active: true, userDisabled: false, privateAllowed: true });
  assert.equal(h.state, "ok");
  assert.equal(h.fix, null);
  assert.equal(h.privateWindows, true);
});

test("readHealth: happy path reflects the injected readers", async () => {
  const ok = await readHealth(async () => addon(), async () => perms(true));
  assert.equal(ok.state, "ok");
  const priv = await readHealth(async () => addon(), async () => perms(false));
  assert.equal(priv.state, "private-off");
  const gone = await readHealth(async () => null, async () => perms(true));
  assert.equal(gone.state, "missing");
});

test("readHealth: a failed add-on read is unknown, never missing (MEDIUM)", async () => {
  const h = await readHealth(async () => {
    throw new Error("transient");
  }, async () => perms(true));
  assert.equal(h.state, "unknown");
  assert.equal(h.fix, null);
  assert.equal(ADBLOCK_WARNINGS.unknown !== undefined, true); // "will try again" copy
});

test("readHealth: a failed perms read is not mistaken for private-off (MEDIUM)", async () => {
  const h = await readHealth(async () => addon(), async () => {
    throw new Error("perms unavailable");
  });
  assert.equal(h.state, "ok"); // treated as allowed, not a false private-off
});

test("warned states have copy; choice/ok states do not", () => {
  for (const state of ["missing", "broken", "private-off", "unknown"]) {
    assert.equal(typeof ADBLOCK_WARNINGS[state], "string", `copy for ${state}`);
    assert.ok(ADBLOCK_WARNINGS[state].length > 0);
  }
  assert.equal(ADBLOCK_WARNINGS.off, undefined);
  assert.equal(ADBLOCK_WARNINGS.ok, undefined);
});

test("warning copy follows the house rules (no contractions, tracking protection noted)", () => {
  for (const state of ["missing", "broken"]) {
    const s = ADBLOCK_WARNINGS[state];
    assert.doesNotMatch(s, /n't\b/, `${state} must not use contractions`);
    assert.match(s, /tracking protection is still on/i, `${state} must say tracking protection stays on`);
  }
});
