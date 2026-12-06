/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var THEMES = [
    "future-spatial", "future-orb",
    "spatial-carousel", "spatial-sheets", "spatial-night",
    "spatial-exploded", "spatial-orb",
    "dev-prompt", "dev-index",
    "launchpad",
    "ice", "shard", "deck", "ring", "cards", "quiet", "columns", "board",
  ];
  var DEFAULT = "launchpad";

  function pick() {
    var fromChrome = document.documentElement.getAttribute("aki-newtab-theme");
    if (THEMES.indexOf(fromChrome) !== -1) return fromChrome;
    try {
      var ls = window.localStorage.getItem("aki.newtab.theme");
      if (THEMES.indexOf(ls) !== -1) return ls;
    } catch (e) {}
    return DEFAULT;
  }

  // ?theme=<id> previews one theme (used by the Settings picker thumbnails).
  function fromQuery() {
    try {
      var t = new URLSearchParams(location.search).get("theme");
      return THEMES.indexOf(t) !== -1 ? t : null;
    } catch (e) { return null; }
  }

  function load() {
    var stage = document.getElementById("aki-stage");
    var next = "themes/" + (fromQuery() || pick()) + ".html";
    if (stage.getAttribute("src") !== next) stage.setAttribute("src", next);
  }
  window.akiNewtabLoadTheme = load;
  load();
})();
