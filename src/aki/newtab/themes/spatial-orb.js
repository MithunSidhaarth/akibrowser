/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  akiWireSearch(document.getElementById("searchform"), document.getElementById("q"));
  var sp = d.spaces();
  var st = d.stats();
  var rd = d.reading();
  var pl = d.playing();
  // Five things worth a glance, drawn from the same data the other themes use.
  var P = [
    { k: (sp[0] ? sp[0].name : "WORK").toUpperCase(), v: (sp[0] && sp[0].tabs && sp[0].tabs[0]) || (sp[0] && sp[0].last) || "", space: sp[0] },
    { k: rd.sample ? "SAVED" : "CONTINUE", v: rd.title, tabId: rd.tabId },
    { k: "MUSIC", v: pl.title, tabId: pl.tabId },
    { k: (sp[2] ? sp[2].name : sp[1] ? sp[1].name : "PERSONAL").toUpperCase(), v: ((sp[2] || sp[1]) && (sp[2] || sp[1]).last) || "", space: sp[2] || sp[1] },
    { k: "PRIVACY", v: st.trackersBlocked + " blocked" },
  ];
  var orbit = document.getElementById("orbit");
  P.forEach(function (p, i) {
    var pane = document.createElement("div");
    pane.className = "pane";
    pane.style.transform = "rotateY(" + i * 72 + "deg) translateZ(320px)";
    var k = document.createElement("span"); k.className = "k"; k.textContent = p.k;
    var v = document.createElement("span"); v.className = "v"; v.textContent = p.v;
    pane.append(k, v);
    // Click a pane to go there: a space switches, a tab comes to the front.
    if (p.space && !p.space.sample) {
      d.bindSpace(pane, p.space);
    } else if (p.tabId) {
      pane.style.cursor = "pointer";
      pane.tabIndex = 0;
      pane.setAttribute("role", "button");
      pane.addEventListener("click", function () { d.selectTab(p.tabId); });
      pane.addEventListener("keydown", function (e) { if (e.key === "Enter") d.selectTab(p.tabId); });
    }
    orbit.appendChild(pane);
  });
  if (sp[0] && sp[0].sample) document.getElementById("hint").textContent += " (Sample items until your own load.)";
  var tilt = document.getElementById("tilt");
  akiTilt(document.getElementById("stage"), function (rx, ry) {
    tilt.style.transform = "rotateX(" + (Number(rx) + 8).toFixed(2) + "deg) rotateY(" + ry + "deg)";
  }, { ampX: 7, ampY: 9 });
})();
