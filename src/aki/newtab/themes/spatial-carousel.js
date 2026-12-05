/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var q = document.getElementById("q");
  akiWireSearch(document.getElementById("searchform"), q);

  var P = d.spaces();
  var n = P.length;
  var step = 360 / n;
  var ring = document.getElementById("ring");
  var pivot = document.getElementById("pivot");
  var panes = [];
  var i = 0, ry = 0;

  P.forEach(function (p, j) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "pane";
    b.setAttribute("role", "listitem");
    b.style.transform = "rotateY(" + (j * step) + "deg) translateZ(420px)";
    var sw = document.createElement("span"); sw.className = "sw"; sw.style.background = p.c || "#8d7bff";
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = p.name;
    var mt = document.createElement("span"); mt.className = "mt"; mt.textContent = (p.meta || "") + (p.sample ? " · SAMPLE" : "");
    var ls = document.createElement("span"); ls.className = "ls"; ls.textContent = p.last || "";
    b.append(sw, nm, mt, ls);
    // First click turns the room to a space; clicking the front one opens it.
    b.addEventListener("click", function () {
      if (i === j && d.switchSpace(p)) return;
      i = j; render();
    });
    if (!p.sample) b.title = "Click again to switch to " + p.name;
    ring.appendChild(b);
    panes.push(b);
  });

  function render() {
    ring.style.transform = "translateZ(-420px) rotateY(" + (-i * step + ry * 1.5) + "deg)";
    panes.forEach(function (b, j) {
      var dd = Math.abs(((j - i) % n + n) % n);
      dd = Math.min(dd, n - dd);
      b.style.opacity = dd === 0 ? "1" : dd === 1 ? ".75" : ".35";
      b.setAttribute("aria-current", String(dd === 0));
    });
  }

  // "Say a space": typing a space's name turns the room to it.
  q.addEventListener("input", function () {
    var v = q.value.trim().toLowerCase();
    if (!v) return;
    for (var k = 0; k < n; k++) {
      if (P[k].name.toLowerCase().indexOf(v) === 0) { i = k; render(); break; }
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.target === q) return;
    if (e.key === "ArrowRight") { i = (i + 1) % n; render(); }
    if (e.key === "ArrowLeft") { i = (i - 1 + n) % n; render(); }
  });
  akiTilt(document.getElementById("stage"), function (rx, y) {
    pivot.style.transform = "rotateX(" + rx + "deg)";
    ry = Number(y);
    render();
  }, { ampX: 7, ampY: 9 });
  render();
})();
