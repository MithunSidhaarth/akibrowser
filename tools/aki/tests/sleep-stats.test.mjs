/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import test from "node:test";
import { restingNote, estimateSavedMB, accumulate, formatSaved, utcDayStart, sumTrackerRows, unloadPrefCorrection } from "../aki-sleep-stats.mjs";

test("unloadPrefCorrection corrects only when enabled and the pref is not true", () => {
  // The bug: enabled but the engine pref reads false -> correct + warn.
  assert.deepEqual(unloadPrefCorrection(true, false), { correct: true, warn: true });
  // Already on -> nothing to do.
  assert.deepEqual(unloadPrefCorrection(true, true), { correct: false, warn: false });
  // Feature off -> leave the pref alone even if false.
  assert.deepEqual(unloadPrefCorrection(false, false), { correct: false, warn: false });
  assert.deepEqual(unloadPrefCorrection(false, true), { correct: false, warn: false });
  // User deliberately set it false: still re-assert the default, but don't warn.
  assert.deepEqual(unloadPrefCorrection(true, false, true), { correct: true, warn: false });
  // Upstream override (no user value): warn as before.
  assert.deepEqual(unloadPrefCorrection(true, false, false), { correct: true, warn: true });
});

test("estimateSavedMB converts bytes to MB and guards bad input", () => {
  assert.equal(estimateSavedMB(120 * 1024 * 1024), 120);
  assert.equal(estimateSavedMB(0), 0);
  assert.equal(estimateSavedMB(-5), 0);
  assert.equal(estimateSavedMB(NaN), 0);
});

test("accumulate adds within a day and resets on a new day", () => {
  let s = accumulate(null, 120, "2026-12-04");
  s = accumulate(s, 80, "2026-12-04");
  assert.equal(s.mb, 200); assert.equal(s.count, 2);
  s = accumulate(s, 50, "2026-12-05"); // new day resets
  assert.equal(s.mb, 50); assert.equal(s.count, 1); assert.equal(s.dayKey, "2026-12-05");
});

test("formatSaved uses MB then GB", () => {
  assert.equal(formatSaved(320), "320 MB");
  assert.equal(formatSaved(2048), "2.0 GB");
  assert.equal(formatSaved(-1), "0 MB");
});

test("utcDayStart is UTC midnight, not local (India is UTC+5:30)", () => {
  // 02:00 IST on 21 Dec = 20:30 UTC on 20 Dec: still the 20th in the database.
  assert.equal(utcDayStart(Date.UTC(2026, 11, 20, 20, 30)), Date.UTC(2026, 11, 20));
});

test("sumTrackerRows counts only the wanted types", () => {
  const row = (type, count) => ({ getResultByName: k => (k === "type" ? type : count) });
  const rows = [row(1, 10), row(2, 500), row(4, 3)];
  assert.equal(sumTrackerRows(rows, [1, 3, 4, 5]), 13);
  assert.equal(sumTrackerRows(null, [1]), 0);
});

test("resting note is plural-aware and never mentions memory", () => {
  assert.equal(restingNote(1), "1 tab is resting.");
  assert.equal(restingNote(3), "3 tabs are resting.");
  assert.doesNotMatch(restingNote(3), /MB|GB|freed/);
});
