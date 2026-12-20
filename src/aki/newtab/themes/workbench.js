/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Workbench: one command palette. Favorites, recent tabs, /space /rest /focus.
   No match falls back to a web search through the default engine (AkiLive.go). */
(function () {
  const L = window.AkiLive;
  const $ = (id) => document.getElementById(id);
  const input = $("q"), list = $("list");
  let rows = [], sel = 0;

  const has = (s, q) => String(s || "").toLowerCase().includes(q);

  // Build the groups for the current query. Pure data, no DOM.
  function build(text) {
    const v = text.trim(), low = v.toLowerCase();
    if (v.startsWith("/")) {
      const [cmd, ...rest] = low.slice(1).split(/\s+/);
      const arg = rest.join(" ");
      const out = [];
      if ("space".startsWith(cmd) || cmd === "space") {
        const spaces = L.spaces().filter((s) => !arg || has(s.name, arg));
        for (const s of spaces) out.push({ g: "Spaces", code: "/space", label: s.name, sub: s.sample ? "needs a build" : "switch", run: () => L.switchSpace(s) });
      }
      if ("rest".startsWith(cmd)) out.push({ g: "Commands", code: "/rest", label: "Rest other spaces", sub: "free memory", run: () => { const n = L.restOthers(); say(n + (n === 1 ? " tab" : " tabs") + " resting"); } });
      if ("focus".startsWith(cmd)) out.push({ g: "Commands", code: "/focus", label: L.focus.running() ? "Pause focus " + L.focus.label() : "Start focus " + L.focus.get().minutes + " min", sub: "rests other spaces", run: () => { L.focus.toggle(); say(L.focus.running() ? "Focus running" : "Focus paused"); } });
      return out;
    }
    const fav = L.quick.list().filter((q) => !v || has(q.name, low) || has(q.host, low)).slice(0, 8)
      .map((q) => ({ g: "Favorites", letter: q.letter, label: q.name, sub: q.host, key: q.key, run: () => L.quick.open(q.i) }));
    const tabs = L.tabs().filter((t) => !v || has(t.title, low) || has(t.host, low)).slice(0, 5)
      .map((t) => ({ g: "Recent tabs", letter: (t.host || "?").charAt(0).toUpperCase(), label: t.title || t.host, sub: t.host + (t.resting ? " · resting" : ""), run: () => L.selectTab(t.id) }));
    const out = fav.concat(tabs);
    if (v) out.push({ g: "Search", letter: "↵", label: "Search for “" + v + "”", sub: "default search engine", run: () => L.go(v) });
    return out;
  }

  function say(t) { $("msg").textContent = t; }

  function render() {
    rows = build(input.value);
    if (sel >= rows.length) sel = Math.max(0, rows.length - 1);
    list.textContent = "";
    let g = "", ul = null;
    rows.forEach((r, i) => {
      if (r.g !== g) {
        g = r.g;
        const sec = document.createElement("div"); sec.className = "grp";
        const h = document.createElement("h2"); h.textContent = g;
        ul = document.createElement("ul"); sec.append(h, ul); list.appendChild(sec);
      }
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === sel));
      if (i === sel) li.className = "sel";
      if (r.code) { const c = document.createElement("code"); c.textContent = r.code; li.appendChild(c); }
      else { const c = document.createElement("span"); c.className = "lt"; c.setAttribute("aria-hidden", "true"); c.textContent = r.letter; li.appendChild(c); }
      const b = document.createElement("b"); b.textContent = r.label;
      const s = document.createElement("i"); s.textContent = r.sub || "";
      li.append(b, s);
      if (r.key) { const k = document.createElement("kbd"); k.textContent = r.key; li.appendChild(k); }
      li.addEventListener("click", () => run(r));
      ul.appendChild(li);
    });
    if (!rows.length) { const p = document.createElement("div"); p.className = "grp"; const h = document.createElement("h2"); h.textContent = input.value.startsWith("/") ? "No command matches. Try /space, /rest or /focus." : "Nothing here yet. Quick tabs and open tabs appear here."; p.appendChild(h); list.appendChild(p); }
  }

  function run(r) { if (r) { r.run(); input.value = ""; sel = 0; render(); } }

  input.addEventListener("input", () => { sel = 0; say(""); render(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && rows.length) { e.preventDefault(); sel = (sel + 1) % rows.length; render(); }
    else if (e.key === "ArrowUp" && rows.length) { e.preventDefault(); sel = (sel - 1 + rows.length) % rows.length; render(); }
    else if (e.key === "Escape") { input.value = ""; sel = 0; render(); }
    else if (e.key === "Enter") { e.preventDefault(); if (rows[sel]) run(rows[sel]); else if (input.value.trim()) { L.go(input.value); input.value = ""; render(); } }
  });
  // "/" or a letter focuses the palette from anywhere on the page.
  document.addEventListener("keydown", (e) => {
    if (document.activeElement === input || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "/" ) { e.preventDefault(); input.focus(); input.value = "/"; sel = 0; render(); }
  });
  render();
  input.focus();
  L.onChange(() => { if (document.activeElement !== input || !input.value) render(); });
})();
