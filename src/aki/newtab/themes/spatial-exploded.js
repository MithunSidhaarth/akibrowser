/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  document.getElementById("clock").textContent = d.clock().hhmm;
  akiWireSearch(document.getElementById("l2"), document.getElementById("q"));

  var spaces = d.spaces();
  var sp = document.getElementById("spaces");
  spaces.slice(0, 3).forEach(function (s, i) {
    var row = document.createElement("span");
    row.className = "sp" + (i === 0 ? " on" : "");
    row.textContent = s.name;
    sp.appendChild(row);
  });
  var cards = document.getElementById("cards");
  ["linear-gradient(135deg,#ff9e7a,#ff7eb0)", "linear-gradient(135deg,#ff7eb0,#8d7bff)", "linear-gradient(135deg,#8d7bff,#59d0ff)"].forEach(function (g) {
    var c = document.createElement("span");
    c.style.background = g;
    cards.appendChild(c);
  });

  var open = true, rx = 0, ry = 0;
  var tilt = document.getElementById("tilt");
  var L = ["l0", "l1", "l2", "l3"].map(function (id) { return document.getElementById(id); });
  var btn = document.getElementById("toggle");
  function render() {
    tilt.style.transform = "rotateX(" + (open ? 52 + rx : rx).toFixed(2) + "deg) rotateY(" + ry + "deg) rotateZ(" + (open ? -28 : 0) + "deg)";
    var z = open ? [0, 60, 150, 100] : [0, 1, 2, 1];
    L.forEach(function (el, k) { el.style.transform = "translateZ(" + z[k] + "px)"; });
    btn.textContent = open ? "Put it back together" : "Take it apart";
    btn.setAttribute("aria-pressed", String(open));
  }
  btn.addEventListener("click", function () { open = !open; render(); });
  akiTilt(document.getElementById("stage"), function (x, y) { rx = Number(x); ry = Number(y); render(); }, { ampX: 7, ampY: 9 });
  render();
})();
