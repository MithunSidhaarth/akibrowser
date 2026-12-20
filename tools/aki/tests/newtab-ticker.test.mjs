/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * aki-live.js is a classic start-page script (loaded with a plain <script>
 * tag, not a module), so it cannot be imported and unit-driven here. This is
 * the regression guard for the idle-timer fix: the once-a-second clock must be
 * created only inside the guarded evaluateClock(), never unconditionally at
 * load, and there must be a path that clears it when nothing is running. The
 * Reviewer's sim harness covers the runtime behaviour.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(
  new URL("../../../src/aki/newtab/aki-live.js", import.meta.url),
  "utf8"
);

test("the clock is created exactly once, inside the guarded start", () => {
  const starts = src.match(/setInterval\(/g) || [];
  assert.equal(starts.length, 1, "exactly one setInterval in aki-live.js");
  // It must be the guarded start, not a bare top-level timer.
  assert.match(src, /if \(!clockTimer\) \{ clockTimer = setInterval\(clockTick, 1000\); \}/);
});

test("there is a stop path that clears the clock when idle", () => {
  assert.match(src, /clearInterval\(clockTimer\)/);
  assert.match(src, /clockTimer = 0;/);
});

test("the clock only runs for a live focus timer or playing media, and not when hidden", () => {
  const m = src.match(/function shouldClockRun\(\) \{\s*return ([^;]+);/);
  assert.ok(m, "shouldClockRun exists");
  const cond = m[1];
  assert.match(cond, /!document\.hidden/);
  assert.match(cond, /focus\.running\(\)/);
  assert.match(cond, /\.playing/);
});

test("evaluateClock is re-run on data changes and visibility changes", () => {
  // emit() must re-evaluate (so focus.start / media changes start/stop it)...
  assert.match(src, /evaluateClock\(\); \/\/ any state change/);
  // ...and the visibility handler must evaluate even when going hidden.
  assert.match(src, /evaluateClock\(\); \/\/ stop the clock when hidden/);
});
