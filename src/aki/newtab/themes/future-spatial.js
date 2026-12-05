/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var c = d.clock();
  document.getElementById("clock").textContent = c.hhmm;
  document.getElementById("dateline").textContent = c.dateLine.replace(" ", " · ");
  setInterval(function () {
    var k = d.clock();
    document.getElementById("clock").textContent = k.hhmm;
  }, 15000);

  // Spaces: on a build each name switches to that space; the dot marks the
  // space you are in.
  var spacesEl = document.getElementById("spaces");
  function renderSpaces() {
    var sp = d.spaces().slice(0, 6);
    spacesEl.querySelectorAll(".sp").forEach(function (n) { n.remove(); });
    var anyActive = sp.some(function (s) { return s.active; });
    sp.forEach(function (s, i) {
      var b = document.createElement(s.sample ? "span" : "button");
      if (!s.sample) b.type = "button";
      b.className = "sp" + ((s.active || (!anyActive && i === 0)) ? " on" : "");
      b.textContent = s.name;
      if (!s.sample) {
        b.title = "Switch to " + s.name + (s.meta ? " · " + s.meta.toLowerCase() : "");
        b.addEventListener("click", function () { d.switchSpace(s); });
      }
      spacesEl.appendChild(b);
    });
  }

  // Continue: the last tab you used; click to jump back to it.
  var cont = document.getElementById("cont");
  var contId = null;
  function renderContinue() {
    var r = d.reading();
    document.getElementById("ctitle").textContent = r.title || "";
    document.getElementById("cleft").textContent = r.left || "";
    var bar = document.getElementById("cbar");
    if (typeof r.progress === "number") {
      bar.style.display = "";
      bar.firstElementChild.style.width = Math.round(r.progress * 100) + "%";
    } else {
      bar.style.display = "none";
    }
    contId = r.tabId || null;
    document.getElementById("cgo").style.display = contId ? "" : "none";
    if (contId) {
      cont.setAttribute("role", "button");
      cont.setAttribute("tabindex", "0");
      cont.title = "Go back to " + r.title;
    } else {
      cont.removeAttribute("role");
      cont.removeAttribute("tabindex");
    }
  }
  cont.addEventListener("click", function () { if (contId) d.selectTab(contId); });
  cont.addEventListener("keydown", function (e) { if (e.key === "Enter" && contId) d.selectTab(contId); });

  // Tiles: your most-visited sites (live), or the dawn swatches in a preview.
  var tilesEl = document.getElementById("tiles");
  function renderTiles() {
    var t = d.tiles().slice(0, 4);
    if (!t.length) return;
    tilesEl.replaceChildren();
    t.forEach(function (site) {
      var a = document.createElement("a");
      a.className = "tile";
      a.href = site.url;
      a.title = site.title;
      a.setAttribute("aria-label", site.title);
      var img = document.createElement("img");
      img.alt = "";
      img.src = site.icon;
      img.onerror = function () {
        img.remove();
        a.textContent = site.title.charAt(0).toUpperCase();
        a.style.font = "600 16px var(--aki-sans)";
        a.style.color = "#6a6a80";
      };
      a.appendChild(img);
      a.addEventListener("click", function (e) { e.preventDefault(); d.open(site.url); });
      tilesEl.appendChild(a);
    });
  }

  function renderAll() {
    renderSpaces();
    renderContinue();
    renderTiles();
    if (d.live) {
      document.getElementById("hint").textContent = "Pick a space, jump back to your last tab, or search";
    }
  }
  renderAll();
  d.onUpdate(renderAll);

  akiWireSearch(document.getElementById("searchform"), document.getElementById("q"));
  var scene = document.getElementById("scene");
  akiTilt(document.getElementById("stage"), function (rx, ry) {
    scene.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
  }, { ampX: 6, ampY: 8 });
})();
