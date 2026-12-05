/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var c = d.clock();
  document.getElementById("clock").textContent = c.hhmm;
  document.getElementById("greet").textContent = c.greeting.toUpperCase();
  var st = d.stats();
  document.getElementById("trackers").textContent = Number(st.trackersBlocked).toLocaleString();
  // "1.2 GB" → big number + small unit, like the mockup.
  var m = String(st.memoryRested).match(/^([\d.,]+)\s*(\S*)$/);
  var mem = document.getElementById("memory");
  if (m) { mem.textContent = m[1]; var u = document.createElement("small"); u.textContent = " " + m[2]; mem.appendChild(u); }
  else mem.textContent = st.memoryRested;
  if (st.sample) document.getElementById("stat-note").textContent = "SAMPLE · LIVE ON A BUILD";
  var pl = d.playing();
  document.getElementById("read-title").textContent = pl.title;
  document.getElementById("read-left").textContent = pl.from + (pl.sample ? " · sample" : "");
  if (pl.tabId) {
    var card = document.getElementById("read-title").parentElement;
    card.style.cursor = "pointer";
    card.title = "Go to the tab that is playing";
    card.addEventListener("click", function () { d.selectTab(pl.tabId); });
  }

  var glow = ["rgba(255,126,176,.5)", "rgba(141,123,255,.5)", "rgba(89,208,255,.5)"];
  var wrap = document.getElementById("swatches");
  d.spaces().slice(0, 3).forEach(function (s, i) {
    var p = document.createElement("span");
    p.className = "sw";
    p.title = s.name;
    p.style.background = s.c || "#8d7bff";
    d.bindSpace(p, s);
    if (s.active) p.style.outline = "2px solid rgba(255,255,255,.7)";
    p.style.boxShadow = "0 0 24px " + glow[i];
    wrap.appendChild(p);
  });
  if (!d.live) {
    var add = document.createElement("span");
    add.className = "sw";
    add.style.background = "rgba(255,255,255,.08)";
    add.style.boxShadow = "inset 0 0 0 1px rgba(255,255,255,.15)";
    wrap.appendChild(add);
  }

  akiWireSearch(document.getElementById("searchform"), document.getElementById("q"));
  var scene = document.getElementById("scene");
  akiTilt(document.getElementById("stage"), function (rx, ry) {
    scene.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
  }, { ampX: 7, ampY: 9 });
})();
