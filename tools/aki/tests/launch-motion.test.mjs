/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EASINGS, spring, bezier, prog, toCssLinear, arcLength, markPathLengths,
  introTracks, exitTracks, reducedTracks, tracksEnd, introSpeed, revealAt, shouldPlay, TIMING,
} from "../../../src/aki/launch/aki-launch-motion.mjs";

const near = (a, b, eps = 1e-3) => Math.abs(a - b) < eps;

test("every easing starts at 0 and ends at 1 (motionspec contract)", () => {
  for (const [name, fn] of Object.entries(EASINGS)) {
    if (name === "punch") continue; // a pulse: 1 -> 1+a -> 1
    assert.ok(near(fn(0), 0), `${name}(0)`);
    assert.ok(near(fn(1), 1), `${name}(1)`);
  }
  assert.equal(EASINGS.punch(0), 1);
  assert.equal(EASINGS.punch(1), 1);
  assert.ok(EASINGS.punch(0.5) > 1);
});

test("spring matches motionspec: overshoots once, settles", () => {
  const xs = Array.from({ length: 101 }, (_, i) => spring(i / 100, 0.55, 2.5));
  assert.ok(Math.max(...xs) > 1, "overshoots");
  assert.ok(Math.max(...xs) < 1.3, "but gently");
  assert.ok(near(xs[90], 1, 0.03), "settled near the end");
  // same reference point as motionspec/ease.py spring(0.25)
  assert.ok(near(spring(0.25), 0.8003, 1e-3), String(spring(0.25)));
});

test("bezier matches CSS cubic-bezier endpoints and shape", () => {
  const f = bezier(0.6, 0, 0.2, 1);
  assert.equal(f(0), 0);
  assert.equal(f(1), 1);
  assert.ok(f(0.25) < 0.25, "slow start");
  assert.ok(f(0.75) > 0.75, "fast finish");
  assert.equal(prog(0.5, 0, 1), 0.5);
  assert.equal(prog(-1, 0, 1), 0);
  assert.equal(prog(3, 0, 0), 1);
});

test("toCssLinear makes a valid linear() list", () => {
  const s = toCssLinear(EASINGS.markSpring, 40);
  assert.match(s, /^linear\(0, [-\d., ]+, 1\)$/);
  assert.equal(s.slice(7, -1).split(", ").length, 40);
});

test("mark path lengths come from the arc geometry", () => {
  const L = markPathLengths();
  assert.ok(near(L.stem, 24.99, 0.01));
  assert.ok(L.outer > 180 && L.outer < 195, String(L.outer)); // ~3/4 of a 45-radius circle
  assert.ok(L.inner > 55 && L.inner < 70, String(L.inner));
  assert.ok(near(arcLength(10, [10, 0], [-10, 0], false), Math.PI * 10));
});

// The only properties a keyframe may animate: compositor-only (quality bar).
const COMPOSITOR = new Set(["opacity", "transform", "offset"]);
const noncompositorProps = tracks => {
  const bad = new Set();
  for (const tr of tracks) {
    for (const k of tr.keyframes) {
      for (const key of Object.keys(k)) {
        if (key !== "offset" && key !== "easing" && !COMPOSITOR.has(key)) {
          bad.add(key);
        }
      }
    }
  }
  return [...bad];
};

test("intro is short, compositor-only, and follows the rubric", () => {
  const tracks = introTracks();
  const first = Math.min(...tracks.map(t => t.start));
  assert.ok(first <= 0.6, "first motion within 0.6 s");
  assert.ok(tracksEnd(tracks) / introSpeed(tracks) <= TIMING.introEnd + 1e-9, "plays within the intro cap");
  assert.ok(TIMING.introEnd <= 0.8 && TIMING.maxWait <= 0.8, "light and quick: well under ~800 ms");
  // No draw-on, no blur: every keyframe animates opacity/transform only.
  assert.deepEqual(noncompositorProps(tracks), [], "intro animates compositor properties only");
  // no still stretch: some track is running at every 0.1 s step
  for (let t = 0; t < tracksEnd(tracks); t += 0.1) {
    assert.ok(tracks.some(tr => t >= tr.start - 1e-9 && t <= tr.start + tr.dur), `motion at ${t}`);
  }
  for (const tr of tracks) {
    assert.ok(tr.ease in EASINGS, `${tr.part} uses a known easing`);
    assert.ok(tr.keyframes.length >= 2);
  }
  // the wordmark letters still stagger in order
  const start = p => tracks.find(t => t.part === p).start;
  assert.ok(start("letter-0") < start("letter-1") && start("letter-1") < start("letter-2"));
});

test("exit and reduced motion are compositor-only too", () => {
  assert.ok(tracksEnd(exitTracks()) <= TIMING.exit + 1e-9);
  assert.deepEqual(noncompositorProps(exitTracks()), [], "exit animates compositor properties only");
  const r = reducedTracks();
  assert.equal(r.intro.length, 0);
  for (const tr of r.exit) {
    for (const k of tr.keyframes) assert.equal(k.transform, undefined, "no movement");
  }
});

test("revealAt waits for the intro, never past maxWait", () => {
  assert.equal(revealAt(0.3), TIMING.introEnd);
  assert.equal(revealAt(TIMING.introEnd + 0.05), TIMING.introEnd + 0.05);
  assert.equal(revealAt(30), TIMING.maxWait);
  assert.equal(revealAt(null), TIMING.maxWait);
  assert.equal(revealAt(0.1, { reduced: true }), TIMING.reducedHold);
});

test("shouldPlay gating", () => {
  assert.equal(shouldPlay({}), true);
  assert.equal(shouldPlay({ enabled: false }), false);
  assert.equal(shouldPlay({ firstWindow: false }), false);
  assert.equal(shouldPlay({ firstWindow: false, everyWindow: true }), true);
  assert.equal(shouldPlay({ welcomePending: true }), false);
  for (const k of ["headless", "kiosk", "automation", "popup"]) {
    assert.equal(shouldPlay({ [k]: true, everyWindow: true }), false, k);
  }
});
