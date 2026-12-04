/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Shared pointer-tilt helper for the spatial start-page themes. The mockups all
 * map the pointer position over a 1040x680 stage to small rotateX/rotateY
 * values; this reproduces that. Disabled entirely under prefers-reduced-motion.
 *
 *   akiTilt(stageEl, (rx, ry) => { ... apply to your scene ... },
 *           { ampX: 7, ampY: 9 });
 */
function akiTilt(stage, apply, opts) {
  const o = opts || {};
  const ampX = o.ampX ?? 7; // rotateX amplitude (from vertical pointer)
  const ampY = o.ampY ?? 9; // rotateY amplitude (from horizontal pointer)
  const reduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Neutral starting pose.
  apply("0.00", "0.00");
  if (reduced) return; // no tilt when the user asked for less motion

  stage.addEventListener("mousemove", (e) => {
    const r = stage.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 1040;
    const my = ((e.clientY - r.top) / r.height) * 680;
    const ry = (((mx - 520) / 520) * ampY).toFixed(2);
    const rx = ((-(my - 340) / 340) * ampX).toFixed(2);
    apply(rx, ry);
  });
}
