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
    status.textContent = v
      ? (v.indexOf(".") !== -1 ? "Go to " + v : "Enter to search the web")
      : "The orb sharpens and grows as you type";
  });
  akiWireSearch(document.getElementById("searchform"), q);
})();
