/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Scales a theme's fixed 1040x680 #stage to fill the viewport (contain), so the
 * designs keep their proportions on any window size. Scaling is not motion, so
 * it also applies under prefers-reduced-motion.
 */
(function () {
  function fit() {
    var stage = document.getElementById("stage");
    if (!stage) return;
    var s = Math.min(window.innerWidth / 1040, window.innerHeight / 680);
    stage.style.transform = "scale(" + Math.max(0.3, s).toFixed(4) + ")";
  }
  window.addEventListener("resize", fit);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fit);
  } else {
    fit();
  }
})();
