/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { progressAt, formatTime, shortTitle, mediaTitle, orderEntries, LIVE_THRESHOLD_S } from "../../../src/aki/media/aki-media-state.mjs";

test("progress advances only while playing, clamped to 0..1", () => {
  const s = { position: 30, duration: 120, rate: 1, at: 1000, playing: true };
  assert.equal(progressAt(s, 1000), 0.25);
  assert.equal(progressAt(s, 31000), 0.5);
  assert.equal(progressAt({ ...s, playing: false }, 31000), 0.25);
  assert.equal(progressAt(s, 10_000_000), 1);
  assert.equal(progressAt({ ...s, rate: 2 }, 16000), 0.5);
});

test("no progress for live streams or unknown duration", () => {
  assert.equal(progressAt({ position: 1, duration: 0, playing: true, at: 0 }, 5), null);
  assert.equal(progressAt({ position: 1, duration: LIVE_THRESHOLD_S, playing: true, at: 0 }, 5), null);
  assert.equal(progressAt(null, 5), null);
});

test("time format", () => {
  assert.equal(formatTime(0), "0:00");
  assert.equal(formatTime(187), "3:07");
  assert.equal(formatTime(3729), "1:02:09");
  assert.equal(formatTime(NaN), "0:00");
});

test("short titles cut on a word and drop trailing separators", () => {
  assert.equal(shortTitle("Lo-fi beats"), "Lo-fi beats");
  assert.equal(shortTitle("Lo-fi beats to relax and study to, 24/7 radio"), "Lo-fi beats to relax…");
  assert.equal(shortTitle("Supercalifragilisticexpialidocious", 10), "Supercali…");
});

test("media title prefers metadata, then a cleaned tab label", () => {
  assert.equal(mediaTitle({ title: "Song" }, "x"), "Song");
  assert.equal(mediaTitle({ title: "" }, "(3) Lo-fi radio - YouTube"), "Lo-fi radio");
  assert.equal(mediaTitle(null, "Podcast | Spotify"), "Podcast");
  assert.equal(mediaTitle(null, "Plain page"), "Plain page");
});

test("ordering puts playing first, then newest", () => {
  const out = orderEntries([
    { id: "a", playing: false, since: 30 },
    { id: "b", playing: true, since: 10 },
    { id: "c", playing: true, since: 20 },
  ]);
  assert.deepEqual(out.map((e) => e.id), ["c", "b", "a"]);
});
