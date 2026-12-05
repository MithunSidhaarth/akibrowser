/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var c = d.clock();
  document.getElementById("clock").textContent = c.hhmm;
  document.getElementById("dateline").textContent = c.dateLine.replace(" ", " · ");
  var sp = d.spaces();
  for (var i = 0; i < 3; i++) {
    var el = document.getElementById("sp" + i);
    if (sp[i]) el.childNodes[0].nodeValue = sp[i].name + (i === 0 ? " " : "");
  }
  akiWireSearch(document.getElementById("searchform"), document.getElementById("q"));
  var scene = document.getElementById("scene");
  akiTilt(document.getElementById("stage"), function (rx, ry) {
    scene.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
  }, { ampX: 6, ampY: 8 });
})();
