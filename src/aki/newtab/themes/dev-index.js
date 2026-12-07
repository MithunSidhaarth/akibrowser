/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var c = d.clock();
  var dev = d.dev();
  var tz = "";
  try {
    tz = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" }).formatToParts(new Date())
      .filter(function (p) { return p.type === "timeZoneName"; })[0].value;
  } catch (e) {}
  document.getElementById("head").textContent = "AKI / INDEX — " + c.hhmm + (tz ? " " + tz : "");

  // Each item: [label, href or null, muted]. Dev data only ever comes from the
  // browser; without it the row says so instead of showing made-up servers.
  var NEEDS = [["shown on a build", null, true]];
  var ports = (dev.ports || []).map(function (p) {
    return [":" + p.port + " " + (p.up === false ? "stopped" : (p.title || "up")), "http://localhost:" + p.port + "/", p.up === false];
  });
  var prs = (dev.prs || []).map(function (p) {
    return ["#" + p.number + " " + (p.status || p.title || ""), p.url || "https://github.com/pulls", false];
  });
  var spaces = d.spaces().slice(0, 4).map(function (s) {
    return [s.name + " " + String(s.meta || "").replace(/\D+/g, "") + (s.sample ? " (sample)" : ""), null, false, s];
  });
  var rows = [
    ["Localhost", ports.length ? ports : (dev.sample ? NEEDS : [["nothing running", null, true]])],
    ["Pull requests", prs.length ? prs : (dev.sample ? NEEDS : [["Your pull requests", "https://github.com/pulls", false], ["Review requests", "https://github.com/pulls/review-requested", false]])],
    ["Docs", [["MDN", "https://developer.mozilla.org/", false], ["Gecko prefs", "https://searchfox.org/mozilla-central/source/modules/libpref/init/StaticPrefList.yaml", false], ["Rust book", "https://doc.rust-lang.org/book/", false]]],
    // Snippets copy to the clipboard on click (see pill()).
    ["Snippets", [["curl -I", null, false, null, true], ["git rebase -i", null, false, null, true], ["docker ps", null, false, null, true]]],
    ["Spaces", spaces],
  ];

  function pill(it) {
    var el = document.createElement(it[1] ? "a" : "span");
    el.className = "pill" + (it[2] ? " muted" : "");
    el.textContent = it[0];
    if (it[1]) { el.href = it[1]; el.target = "_top"; el.addEventListener("click", function (e) { e.stopPropagation(); }); }
    if (it[4]) {
      el.setAttribute("role", "button");
      el.title = "Copy";
      el.style.cursor = "copy";
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        Promise.resolve(navigator.clipboard && navigator.clipboard.writeText(it[0])).then(function () {
          el.textContent = "copied"; setTimeout(function () { el.textContent = it[0]; }, 900);
        }, function () {});
      });
    }
    if (it[3] && !it[3].sample) {
      // A space pill switches to that space.
      d.bindSpace(el, it[3]);
      el.addEventListener("click", function (e) { e.stopPropagation(); });
    }
    return el;
  }

  var list = document.getElementById("list");
  var grid = document.getElementById("grid");
  var buttons = [];
  rows.forEach(function (r, i) {
    var no = "0" + (i + 1), count = "(" + r[1].filter(function (x) { return !x[2] || x[1]; }).length + ")";
    var b = document.createElement("div");
    b.className = "ix";
    b.tabIndex = 0;
    b.setAttribute("role", "button");
    b.setAttribute("aria-expanded", String(i === 0));
    var line = document.createElement("span"); line.className = "line";
    [["no", no], ["nm", r[0]], ["ct", count]].forEach(function (x) {
      var s = document.createElement("span"); s.className = x[0]; s.textContent = x[1]; line.appendChild(s);
    });
    var items = document.createElement("span"); items.className = "items";
    r[1].forEach(function (it) { items.appendChild(pill(it)); });
    b.append(line, items);
    function toggle() {
      var open = b.getAttribute("aria-expanded") !== "true";
      buttons.forEach(function (o) { o.setAttribute("aria-expanded", "false"); });
      b.setAttribute("aria-expanded", String(open));
    }
    b.addEventListener("click", toggle);
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    list.appendChild(b);
    buttons.push(b);

    var card = document.createElement("div"); card.className = "card";
    var meta = document.createElement("span"); meta.className = "meta"; meta.textContent = no + " · " + count;
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = r[0];
    var flat = document.createElement("span"); flat.className = "flat"; flat.textContent = r[1].map(function (x) { return x[0]; }).join("  ·  ");
    card.append(meta, nm, flat);
    grid.appendChild(card);
  });

  var stage = document.getElementById("stage");
  var bl = document.getElementById("b-list"), bg = document.getElementById("b-grid");
  function setView(isGrid) {
    stage.classList.toggle("grid", isGrid);
    bl.setAttribute("aria-pressed", String(!isGrid));
    bg.setAttribute("aria-pressed", String(isGrid));
    try { localStorage.setItem("aki.newtab.dev-index.view", isGrid ? "grid" : "list"); } catch (e) {}
  }
  bl.addEventListener("click", function () { setView(false); });
  bg.addEventListener("click", function () { setView(true); });
  var saved = "list";
  try { saved = localStorage.getItem("aki.newtab.dev-index.view") || "list"; } catch (e) {}
  setView(saved === "grid");
  akiWireSearch(document.getElementById("searchform"), document.getElementById("q"));
  // Local servers arrive from the browser a moment after load; redraw then.
  // ponytail: full reload of this small page, fine for a once-per-show probe.
  var portSig = JSON.stringify(dev.ports || []);
  d.onUpdate(function () { if (JSON.stringify(d.dev().ports || []) !== portSig) location.reload(); });
})();
