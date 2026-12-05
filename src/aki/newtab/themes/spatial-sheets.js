/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var c = d.clock();
  document.getElementById("dateline").textContent = c.dateLine.replace(",", "") + " · " + c.hhmm;
  var L = d.spaces().slice(0, 4);
  var tabsEl = document.getElementById("tabs");
  var tilt = document.getElementById("tilt");
  var tabs = [], layers = [], i = 0;

  L.forEach(function (l, j) {
    var t = document.createElement("button");
    t.type = "button";
    t.className = "tab";
    var dot = document.createElement("i"); dot.style.background = l.c || "#8d7bff";
    t.append(dot, document.createTextNode(l.name));
    t.addEventListener("click", function () {
      if (i === j && d.switchSpace(l)) return; // front sheet: go to the space
      i = j; render();
    });
    tabsEl.appendChild(t);
    tabs.push(t);

    var layer = document.createElement("div");
    layer.className = "layer";
    var hd = document.createElement("div"); hd.className = "hd";
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = l.name;
    var sw = document.createElement("span"); sw.className = "sw"; sw.style.background = l.c || "#8d7bff";
    hd.append(nm, sw);
    var form = document.createElement("form");
    form.setAttribute("role", "search");
    form.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>';
    var input = document.createElement("input");
    input.type = "text"; input.autocomplete = "off";
    input.placeholder = "Search in " + l.name;
    input.setAttribute("aria-label", "Search in " + l.name);
    form.appendChild(input);
    akiWireSearch(form, input);
    var items = document.createElement("div"); items.className = "items";
    (l.tabs || []).slice(0, 4).forEach(function (name, k) {
      var it = document.createElement("div"); it.className = "it";
      var s = document.createElement("span"); s.textContent = name;
      var sm = document.createElement("small"); sm.textContent = "OPEN";
      it.append(s, sm);
      var tabId = l.tabIds && l.tabIds[k];
      if (tabId) {
        it.style.cursor = "pointer";
        it.tabIndex = 0;
        it.setAttribute("role", "button");
        it.addEventListener("click", function () { d.selectTab(tabId); });
        it.addEventListener("keydown", function (e) { if (e.key === "Enter") d.selectTab(tabId); });
      }
      items.appendChild(it);
    });
    layer.append(hd, form, items);
    tilt.appendChild(layer);
    layers.push(layer);
  });

  function render() {
    var n = L.length;
    layers.forEach(function (el, j) {
      var dd = (j - i + n) % n;
      el.style.zIndex = String(10 - dd);
      el.style.opacity = String(dd === 0 ? 1 : 0.55 - dd * 0.1);
      el.style.filter = "blur(" + (dd === 0 ? 0 : dd * 1.5) + "px)";
      el.style.transform = "translate3d(" + dd * 46 + "px," + -dd * 26 + "px," + -dd * 120 + "px)";
      el.inert = dd !== 0; // only the front sheet takes input
      tabs[j].setAttribute("aria-current", String(dd === 0));
    });
  }
  akiTilt(document.getElementById("stage"), function (rx, ry) {
    tilt.style.transform = "rotateX(" + rx + "deg) rotateY(" + (Number(ry) - 14).toFixed(2) + "deg)";
  }, { ampX: 7, ampY: 9 });
  render();
})();
