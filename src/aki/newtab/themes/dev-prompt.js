/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
(function () {
  var d = window.AkiData;
  var dev = d.dev();

  // Top right: port status. Only shown from real browser data.
  var portsEl = document.getElementById("ports");
  if (dev.ports && dev.ports.length) {
    dev.ports.forEach(function (p, i) {
      if (i) portsEl.appendChild(document.createTextNode(" · "));
      var s = document.createElement("span");
      if (p.up === false) s.className = "down";
      s.textContent = ":" + p.port + (p.up === false ? " down" : " up");
      portsEl.appendChild(s);
    });
  } else {
    portsEl.textContent = dev.sample ? "local servers show here on a build" : "no local servers";
  }

  function nav(url) { window.AkiData.open(url); }
  var out = document.getElementById("out");
  function show(text) { out.textContent = text; out.style.display = "block"; }
  var prs = (dev.prs && dev.prs.length) || 0;

  // tag, example argument, description(arg), shortcut label, action(arg).
  var ALL = [
    { tag: "port", ex: "3000", what: function (a) { return "Open localhost:" + a + " in a split"; }, key: "Ctrl 1",
      run: function (a) { var n = parseInt(a, 10); if (n > 0 && n < 65536) nav("http://localhost:" + n + "/"); else show("Usage: /port 3000"); } },
    { tag: "mdn", ex: "grid", what: function (a) { return "MDN: " + a; }, key: "Tab",
      run: function (a) { nav("https://developer.mozilla.org/en-US/search?q=" + encodeURIComponent(a)); } },
    { tag: "gh", ex: "pr", what: function () { return prs ? "Your " + prs + " open pull requests" : "Your open pull requests"; }, key: "Ctrl G",
      run: function (a) { nav(!a || a === "pr" ? "https://github.com/pulls" : "https://github.com/search?q=" + encodeURIComponent(a)); } },
    { tag: "json", ex: "", what: function () { return "Format the JSON on your clipboard"; }, key: "Ctrl J",
      run: function () {
        if (!navigator.clipboard || !navigator.clipboard.readText) { show("The clipboard is not available here."); return; }
        navigator.clipboard.readText().then(function (t) {
          try { show(JSON.stringify(JSON.parse(t), null, 2)); } catch (e) { show("The clipboard does not hold valid JSON."); }
        }, function () { show("Aki was not allowed to read the clipboard."); });
      } },
    { tag: "ts", ex: String(Math.floor(Date.now() / 1000)), what: function (a) {
        var n = Number(a); if (!isFinite(n)) return "Unix time to a date";
        var dt = new Date(n < 1e12 ? n * 1000 : n);
        return isNaN(dt) ? "Unix time to a date" : dt.toUTCString().replace(" GMT", " UTC");
      }, key: "Enter", run: function (a) { show(this.what(a)); } },
    { tag: "space", ex: (d.spaces()[0] || { name: "work" }).name.toLowerCase(), what: function (a) { return "Switch to the " + a + " space"; }, key: "Enter",
      run: function (a) {
        var v = String(a || "").trim().toLowerCase();
        var s = d.spaces().filter(function (x) { return x.name.toLowerCase().indexOf(v) === 0; })[0];
        if (!s || s.sample || !d.switchSpace(s)) show(d.live ? "No space called " + a : "Switching spaces works on a build.");
      } },
    { tag: "npm", ex: "zod", what: function (a) { return "Package page for " + a + ", size and weekly downloads"; }, key: "Enter",
      run: function (a) { nav("https://www.npmjs.com/package/" + encodeURIComponent(a)); } },
  ];
  var CHIPS = ["port", "mdn", "gh", "space", "npm"];

  var q = document.getElementById("q");
  var hitsEl = document.getElementById("hits");
  var chipsEl = document.getElementById("chips");
  var hits = [], sel = 0;

  CHIPS.forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button";
    b.dataset.tag = k;
    b.textContent = "/" + k;
    b.addEventListener("click", function () { q.value = "/" + k + " "; render(); q.focus(); });
    chipsEl.appendChild(b);
  });

  function parse() {
    var v = q.value.trim();
    var m = v.match(/^\/(\S*)\s*(.*)$/);
    return m ? { slash: true, tag: m[1].toLowerCase(), arg: m[2], raw: v } : { slash: false, tag: "", arg: "", raw: v };
  }
  function row(cm, arg) {
    var a = arg || cm.ex;
    return { cm: cm, arg: a, cmd: "/" + cm.tag + (a ? " " + a : ""), what: cm.what(a), key: cm.key };
  }
  function render() {
    var p = parse();
    out.style.display = "none";
    hitsEl.textContent = "";
    var t = p.slash ? (p.tag + (p.arg ? " " + p.arg : "")).toLowerCase() : p.raw.toLowerCase();
    hits = ALL.map(function (cm) { return row(cm, p.slash && p.tag === cm.tag ? p.arg : ""); })
      .filter(function (h) { return !t || h.cmd.toLowerCase().indexOf(t) !== -1 || h.what.toLowerCase().indexOf(t) !== -1 || (p.slash && h.cm.tag === p.tag); })
      .slice(0, 4);
    sel = Math.min(sel, Math.max(hits.length - 1, 0));
    Array.prototype.forEach.call(chipsEl.children, function (b) { b.setAttribute("aria-pressed", String(p.slash && b.dataset.tag === p.tag)); });
    if (!hits.length) {
      var none = document.createElement("li");
      none.className = "none";
      none.textContent = "No command. Enter searches the web.";
      hitsEl.appendChild(none);
      return;
    }
    hits.forEach(function (h, i) {
      var li = document.createElement("li");
      li.className = "row";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === sel));
      [["cmd", h.cmd], ["what", h.what], ["key", h.key]].forEach(function (c) {
        var s = document.createElement("span"); s.className = c[0]; s.textContent = c[1]; li.appendChild(s);
      });
      li.addEventListener("click", function () { h.cm.run(h.arg); });
      hitsEl.appendChild(li);
    });
  }

  q.addEventListener("input", function () { sel = 0; render(); });
  q.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { sel = Math.min(sel + 1, hits.length - 1); render(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); render(); e.preventDefault(); }
    else if (e.key === "Tab" && hits[sel] && parse().slash) { q.value = "/" + hits[sel].cm.tag + " "; render(); e.preventDefault(); }
    else if (e.key === "Escape") { q.value = ""; render(); }
  });
  // Slash commands run here; plain text falls through to a normal search / URL.
  document.getElementById("searchform").addEventListener("submit", function (e) {
    if (!parse().slash) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (hits[sel]) hits[sel].cm.run(hits[sel].arg);
  }, true);
  akiWireSearch(document.getElementById("searchform"), q);
  render();
  // Local servers arrive from the browser a moment after load; redraw then.
  var portSig = JSON.stringify(dev.ports || []);
  d.onUpdate(function () { if (JSON.stringify(d.dev().ports || []) !== portSig) location.reload(); });
  q.focus();
})();
