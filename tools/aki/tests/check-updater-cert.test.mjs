/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  extractCerts,
  fingerprintOf,
  checkUpdaterTrusts,
} from "../qa/check-updater-cert.mjs";

// Public-cert fixtures (no private keys): one stands in for "our" cert, the
// other for a foreign cert (e.g. Zen's). Both are self-signed, distinct.
const OURS = readFileSync(new URL("../qa/fixtures/aki-test.der", import.meta.url));
const OTHER = readFileSync(new URL("../qa/fixtures/other-test.der", import.meta.url));

// Build a fake "updater.exe": junk, the embedded DER cert, more junk. Mirrors
// how the real updater carries the cert as a byte blob in .rodata.
function fakeUpdater(der, { junkBefore = 4096, junkAfter = 4096 } = {}) {
  return Buffer.concat([
    Buffer.alloc(junkBefore, 0xab),
    Buffer.from(der),
    Buffer.alloc(junkAfter, 0xcd),
  ]);
}

test("extractCerts finds an embedded cert and reads its subject", () => {
  const certs = extractCerts(fakeUpdater(OURS));
  assert.equal(certs.length, 1);
  assert.match(certs[0].subject, /Aki Test MAR Key/);
  assert.equal(certs[0].fingerprint256, fingerprintOf(OURS));
});

test("extractCerts returns nothing when no cert is embedded", () => {
  assert.deepEqual(extractCerts(Buffer.alloc(8192, 0x00)), []);
});

test("extractCerts dedupes a cert embedded twice", () => {
  const buf = Buffer.concat([fakeUpdater(OURS), fakeUpdater(OURS)]);
  assert.equal(extractCerts(buf).length, 1);
});

test("checkUpdaterTrusts PASSES when our cert is embedded", () => {
  const r = checkUpdaterTrusts(fakeUpdater(OURS), OURS);
  assert.equal(r.ok, true);
  assert.equal(r.found, true);
  assert.equal(r.expectedFp, fingerprintOf(OURS));
});

test("checkUpdaterTrusts FAILS when only a foreign cert is embedded (the Zen case)", () => {
  const r = checkUpdaterTrusts(fakeUpdater(OTHER), OURS);
  assert.equal(r.ok, false);
  assert.equal(r.found, false);
  // It still reports the foreign cert that IS there, so a CI failure is legible.
  assert.equal(r.embedded.length, 1);
  assert.match(r.embedded[0].subject, /Other Test MAR Key/);
});

test("checkUpdaterTrusts finds our cert even alongside a foreign one", () => {
  const buf = Buffer.concat([fakeUpdater(OTHER), fakeUpdater(OURS)]);
  const r = checkUpdaterTrusts(buf, OURS);
  assert.equal(r.found, true);
  assert.equal(r.embedded.length, 2);
});
