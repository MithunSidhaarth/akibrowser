/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the Private "night line" layout contract (docs/upgrade/design/features/private.html).
// It checks the written CSS/JS; the real layout needs a build to verify.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../../src/aki/private/aki-private.css", import.meta.url), "utf8");
const mjs = readFileSync(new URL("../../../src/aki/private/AkiPrivate.mjs", import.meta.url), "utf8");

test("night line is 2px, violet into sky, 8px above the field", () => {
  assert.match(css, /--aki-night-line: linear-gradient\(90deg, var\(--aki-dawn-violet\), var\(--aki-dawn-cyan\)\)/);
  assert.match(css, /#aki-night-line \{[^}]*height: 2px;[^}]*margin-bottom: var\(--aki-s-3\)/s);
});
test("pill never wraps or shrinks and is 24px", () => {
  assert.match(css, /#aki-private-pill \{[^}]*flex: none;[^}]*height: 24px;[^}]*white-space: nowrap/s);
});
test("banner wraps and the 32px dismiss button never covers the text", () => {
  assert.match(css, /padding-inline-end: calc\(var\(--aki-s-4\) \+ 32px\)/);
  assert.match(css, /#aki-private-banner button \{[^}]*width: 32px;[^}]*height: 32px/s);
});
test("banner is once per profile and says nothing about anonymity", () => {
  assert.match(mjs, /aki\.private\.intro-seen/);
  const text = mjs.match(/body\.textContent =\s*"([^"]+)"/)[1];
  assert.doesNotMatch(text, /anonymous|untraceable|invisible/i);
});
