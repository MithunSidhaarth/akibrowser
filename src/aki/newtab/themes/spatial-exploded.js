/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  document.getElementById("clock").textContent = d.clock().hhmm;
  akiWireSearch(document.getElementById("l2"), document.getElementById("q"));

  var spaces = d.spaces();
  var sp = document.getElementById("spaces");
  var anyActive = spaces.some(function (s) { return s.active; });
  spaces.slice(0, 4).forEach(function (s, i) {
    var row = document.createElement("span");
    row.className = "sp" + ((s.active || (!anyActive && i === 0)) ? " on" : "");
    row.textContent = s.name;
    d.bindSpace(row, s);
    sp.appendChild(row);
  });
  var cards = document.getElementById("cards");
  var swatches = ["linear-gradient(135deg,#ff9e7a,#ff7eb0)", "linear-gradient(135deg,#ff7eb0,#8d7bff)", "linear-gradient(135deg,#8d7bff,#59d0ff)"];
  function renderCards() {
    var sites = d.tiles().slice(0, 3);
    cards.replaceChildren();
    swatches.forEach(function (g, i) {
      var site = sites[i];
      var c = document.createElement(site ? "a" : "span");
      c.style.background = g;
      if (site) {
        // Your most-visited sites, on the dawn swatches.
        c.href = site.url;
        c.title = site.title;
        c.setAttribute("aria-label", site.title);
        c.style.display = "grid";
        c.style.placeItems = "center";
        var img = document.createElement("img");
        img.alt = "";
        img.src = site.icon;
        img.style.cssText = "width:22px;height:22px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.25))";
        img.onerror = function () { img.remove(); };
        c.appendChild(img);
        c.addEventListener("click", function (e) { e.preventDefault(); d.open(site.url); });
      }
      cards.appendChild(c);
    });
  }
  renderCards();
  d.onUpdate(renderCards);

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
