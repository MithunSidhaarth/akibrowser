/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Space columns (Launchpad design G). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  const PINS = "aki.columns.pins"; // { [space uuid or name]: [{url, name}] }
  const TINTS = ["#4c93d6", "#ee7fc0", "#3ba776", "#aa7de6", "#ff9688", "#59d0ff"];

  const readPins = () => { try { return JSON.parse(localStorage.getItem(PINS)) || {}; } catch (e) { return {}; } };
  const writePins = (p) => { try { localStorage.setItem(PINS, JSON.stringify(p)); } catch (e) {} L.emit(); };
  const keyOf = (s) => s.uuid || s.name;

  async function addPin(s) {
    let added = false;
    await L.ui.dialog({
      title: "Pin a site to " + s.name, submit: "Pin",
      fields: [{ id: "url", label: "Address", placeholder: "linear.app" }, { id: "name", label: "Name (optional)" }],
      validate: (v) => {
        const u = L.util.normalizeUrl(v.url);
        if (!u) return "That doesn't look like a web address.";
        const p = readPins(), list = p[keyOf(s)] || [];
        if (list.length >= 8) return "8 pins per space. Remove one first.";
        if (list.some((x) => x.url === u)) return "Already pinned here.";
        list.push({ url: u, name: v.name.trim() || L.util.host(u).split(".")[0].replace(/^./, (c) => c.toUpperCase()) });
        p[keyOf(s)] = list; writePins(p); added = true; return "";
      },
    });
    if (added) L.ui.toast("Pinned to " + s.name);
  }
  function removePin(s, i) { const p = readPins(); (p[keyOf(s)] || []).splice(i, 1); writePins(p); }
  // Open a pin: its tab in that space if open, else load it here.
  function openPin(s, pin) {
    const h = L.util.host(pin.url);
    const t = L.tabs().find((t) => (!s.uuid || t.space === s.uuid) && (t.host === h || t.host.endsWith("." + h)));
    if (t) L.selectTab(t.id); else window.AkiData.open(pin.url);
  }

  // ---- header quick tabs
  let qsig = "";
  function renderQuick() {
    const next = L.quick.signature();
    if (next === qsig) return;
    qsig = next;
    const box = $("quick");
    box.textContent = "";
    for (const q of L.quick.list()) {
      const b = W.el("button", "qt lv-tile", null, { type: "button" });
      const f = W.face(q); f.style.background = "linear-gradient(135deg," + q.c1 + "," + q.c2 + ")";
      b.append(f, W.el("span", null, q.name));
      if (q.badge) b.appendChild(W.el("span", "b", q.badge));
      if (q.key) b.appendChild(W.el("kbd", null, q.key));
      const rm = W.el("span", "rm", "×", { "data-remove": "", role: "button", "aria-label": "Remove " + q.name });
      if (!document.body.classList.contains("lv-edit")) rm.hidden = true;
      b.appendChild(rm);
      L.wireTile(b, q);
      box.appendChild(b);
    }
    if (L.quick.list().length < L.quick.max) box.appendChild(W.btn("qt add", "+ Quick tab", () => L.ui.addQuickTab()));
    const ed = W.btn("tb", document.body.classList.contains("lv-edit") ? "DONE" : "EDIT", () => L.toggleEdit(), { "aria-pressed": String(document.body.classList.contains("lv-edit")) });
    box.appendChild(ed);
  }

  // ---- columns
  let stops = [], csig = "";
  function renderCols() {
    const spaces = L.spaces().slice(0, 6);
    const tabs = L.tabs();
    const pins = readPins();
    const next = JSON.stringify([spaces.map((s) => [keyOf(s), s.name, s.active]), pins, document.body.classList.contains("lv-edit"),
      tabs.map((t) => [t.id, t.space, t.resting, t.playing])]);
    if (next === csig) return;
    csig = next;
    stops.forEach((f) => f()); stops = [];
    const box = $("cols");
    const keep = box.scrollLeft;
    box.textContent = "";
    spaces.forEach((s, idx) => {
      const own = tabs.filter((t) => s.uuid && t.space === s.uuid);
      const c = W.el("section", "col" + (s.active ? " on" : ""), null, { role: "listitem", "aria-label": s.name });
      const h = W.el("button", "ch", null, { type: "button", title: s.active ? "Current space" : "Switch to " + s.name });
      const tx = W.el("span");
      tx.append(W.el("span", "mono", (s.active ? "Here · " : "") + (s.meta || "")), W.el("h2", null, s.name));
      const dot = W.el("i"); dot.style.background = TINTS[idx % TINTS.length];
      h.append(tx, dot);
      h.addEventListener("click", () => { if (!s.sample && !s.active) L.switchSpace(s); });
      c.appendChild(h);

      const st = W.el("div", "stat");
      const cell = (v, k) => { const d = W.el("div"); d.append(W.el("b", null, String(v)), W.el("span", null, k)); st.appendChild(d); };
      cell(s.sample ? "—" : own.length, "open");
      cell(s.sample ? "—" : own.filter((t) => t.resting).length, "resting");
      cell(s.sample ? "—" : own.filter((t) => t.playing).length, "playing");
      c.appendChild(st);

      const pl = W.el("div", "pins");
      (pins[keyOf(s)] || []).forEach((p, i) => {
        const b = W.el("button", "pin", null, { type: "button", title: p.url });
        b.append(W.face({ letter: p.name.charAt(0).toUpperCase(), icon: L.live ? "page-icon:" + new URL(p.url).origin + "/" : "" }), W.el("span", null, p.name), W.el("span", "x", "×"));
        b.addEventListener("click", () => (document.body.classList.contains("lv-edit") ? removePin(s, i) : openPin(s, p)));
        pl.appendChild(b);
      });
      pl.appendChild(W.btn("pin add", "+ Pin a site", () => addPin(s)));
      c.appendChild(pl);

      const tl = W.el("div", "tabs");
      if (s.sample) tl.appendChild(W.el("div", "lw-mute", "Your spaces and their tabs show here in Aki."));
      else if (!own.length) tl.appendChild(W.el("div", "lw-mute", "No tabs in " + s.name + " yet."));
      else {
        const ul = W.el("div", "lw lw-list");
        for (const t of own.slice(0, 8)) {
          const r = W.el("div", "lw-row lw-tab");
          const ic = W.el("span", "lw-fav");
          if (t.icon) { const i = W.el("img", null, null, { alt: "" }); i.src = t.icon; ic.appendChild(i); } else ic.textContent = (t.host || "?").charAt(0).toUpperCase();
          const b = W.el("button", "lw-plain", null, { type: "button", title: t.title });
          b.append(W.el("span", "lw-ellipsis lw-strong lw-block", t.title), W.el("span", "lw-ellipsis lw-mute lw-small lw-block", [t.host, t.playing ? "playing" : t.resting ? "resting" : L.util.ago(t.lastAccessed)].join(" · ")));
          b.addEventListener("click", () => L.selectTab(t.id));
          r.append(ic, b, W.btn("lw-x", "×", () => L.closeTab(t.id), { "aria-label": "Close " + t.title, title: "Close tab" }));
          ul.appendChild(r);
        }
        if (own.length > 8) ul.appendChild(W.el("div", "lw-mute lw-small", "+" + (own.length - 8) + " more"));
        tl.appendChild(ul);
      }
      c.appendChild(tl);

      const act = W.el("div", "actions");
      if (!s.sample && !s.active) act.appendChild(W.btn("pri", "Go to " + s.name, () => L.switchSpace(s)));
      if (s.active) {
        const f = W.el("div"); f.style.flex = "1";
        stops.push(W.mount(f, "focus", { compact: true }));
        c.insertBefore(f, tl);
      }
      if (act.children.length) c.appendChild(act);
      box.appendChild(c);
    });
    box.scrollLeft = keep;
  }

  function renderTop() {
    const c = L.clock(), active = L.spaces().find((s) => s.active);
    $("crumb").textContent = "AKI · ALL SPACES · " + c.dateLine.toUpperCase() + " " + c.hhmm + (active ? " · IN " + active.name.toUpperCase() : "");
  }

  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  renderTop(); renderQuick(); renderCols();
  L.onChange(() => { renderTop(); renderQuick(); renderCols(); });
  setInterval(renderTop, 30000);
})();
