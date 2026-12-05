/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var c = d.clock();
  document.getElementById("when").textContent = c.hhmm + " · " + c.dateLine.split(/[ ,]/)[0];
  var orb = document.getElementById("orb");
  var q = document.getElementById("q");
  var status = document.getElementById("status");
  q.addEventListener("input", function () {
    var v = q.value;
    var n = Math.min(v.length, 30);
    var os = 260 + n * 4;
    orb.style.width = orb.style.height = os + "px";
    orb.style.left = (520 - os / 2) + "px";
    orb.style.top = (230 - os / 2) + "px";
    orb.style.filter = "blur(" + Math.max(2, 14 - n / 2) + "px) saturate(1.2)";
    // The assistant is optional and not wired yet, so Enter always searches.
    var hit = spaceFor(v);
    status.textContent = v
      ? (hit ? "Enter to switch to " + hit.name : v.indexOf(".") !== -1 ? "Go to " + v : "Enter to search the web")
      : "The orb sharpens and grows as you type";
  });
  // Typing a space's name and pressing Enter switches to it (on a build).
  function spaceFor(v) {
    v = String(v || "").trim().toLowerCase();
    if (!v || !d.live) return null;
    return d.spaces().filter(function (s) { return !s.sample && s.name.toLowerCase() === v; })[0] || null;
  }
  document.getElementById("searchform").addEventListener("submit", function (e) {
    var hit = spaceFor(q.value);
    if (!hit) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    q.value = "";
    d.switchSpace(hit);
  }, true);
  akiWireSearch(document.getElementById("searchform"), q);
})();
