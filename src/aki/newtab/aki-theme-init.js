/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Sets data-theme (light/dark) for aki-tokens.css from the OS setting, and keeps it live.
(function () {
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  var set = function () { document.documentElement.dataset.theme = mq.matches ? "dark" : "light"; };
  set();
  mq.addEventListener("change", set);
})();
