/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Widget board (Launchpad design H). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  const LAYOUT = "aki.board.layout";
  const NAMES = { github: "GitHub", prs: "Pull requests", media: "Playing", focus: "Focus", weather: "Weather", note: "Note", today: "Today", recent: "Jump back in", inbox: "Inbox", rest: "Resting" };
  const DEFAULT = [{ k: "github", s: "m" }, { k: "focus", s: "m" }, { k: "today", s: "s" }, { k: "weather", s: "s" }, { k: "media", s: "m" }, { k: "recent", s: "m" }, { k: "note", s: "m" }];
  const read = () => { try { const v = JSON.parse(localStorage.getItem(LAYOUT)); return Array.isArray(v) ? v.filter((x) => NAMES[x.k]) : DEFAULT.slice(); } catch (e) { return DEFAULT.slice(); } };
  const write = (v) => { try { localStorage.setItem(LAYOUT, JSON.stringify(v)); } catch (e) {} renderBoard(); renderTray(); };

  // ---- quick tabs
  let qsig = "";
  function renderQuick() {
    const next = L.quick.signature();
    if (next === qsig) return;
    qsig = next;
    const box = $("quick");
    box.textContent = "";
    for (const q of L.quick.list()) {
      const b = W.el("button", "qt lv-tile", null, { type: "button", "aria-label": "Open " + q.name });
      const f = W.face(q); f.style.background = "linear-gradient(135deg," + q.c1 + "," + q.c2 + ")";
      b.append(f, W.el("span", "nm", q.name));
      if (q.key) b.appendChild(W.el("kbd", null, q.key));
      if (q.badge) b.appendChild(W.el("span", "b", q.badge));
      const rm = W.el("span", "rm", "×", { "data-remove": "", role: "button", "aria-label": "Remove " + q.name });
      if (!document.body.classList.contains("lv-edit")) rm.hidden = true;
      b.appendChild(rm);
      L.wireTile(b, q);
      box.appendChild(b);
    }
    if (L.quick.list().length < L.quick.max) box.appendChild(W.btn("qt add", "+ Add quick tab", () => L.ui.addQuickTab()));
  }

  // ---- board
  let stops = [], dragFrom = -1;
  function renderBoard() {
    stops.forEach((f) => f()); stops = [];
    const box = $("board");
    box.textContent = "";
    const layout = read();
    if (!layout.length) box.appendChild(W.el("div", "mono", "Empty board. Press Edit board and add widgets from the tray."));
    layout.forEach((w, i) => {
      const card = W.el("section", "wd " + w.s, null, { "aria-label": NAMES[w.k] });
      const top = W.el("div", "top");
      top.appendChild(W.el("span", "mono", NAMES[w.k]));
      const ctl = W.el("div", "ctl");
      for (const sz of ["s", "m", "l"]) {
        ctl.appendChild(W.btn(null, sz.toUpperCase(), () => { const l = read(); l[i].s = sz; write(l); }, { "aria-pressed": String(w.s === sz), "aria-label": "Size " + sz.toUpperCase() }));
      }
      ctl.appendChild(W.btn("del", "×", () => { const l = read(); l.splice(i, 1); write(l); }, { "aria-label": "Remove " + NAMES[w.k] }));
      top.appendChild(ctl);
      const body = W.el("div");
      card.append(top, body);
      stops.push(W.mount(body, w.k, { compact: w.s === "s", weeks: w.s === "l" ? 26 : w.s === "m" ? 20 : 10, limit: w.s === "l" ? 6 : 3, rows: w.s === "l" ? 14 : 5 }));
      // Drag to reorder while editing.
      card.addEventListener("dragstart", (e) => { if (!editing()) { e.preventDefault(); return; } dragFrom = i; card.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", w.k); });
      card.addEventListener("dragend", () => { card.classList.remove("dragging"); document.querySelectorAll(".wd.over").forEach((x) => x.classList.remove("over")); });
      card.addEventListener("dragover", (e) => { if (dragFrom < 0) return; e.preventDefault(); card.classList.add("over"); });
      card.addEventListener("dragleave", () => card.classList.remove("over"));
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        if (dragFrom < 0 || dragFrom === i) return;
        const l = read(); const [m] = l.splice(dragFrom, 1); l.splice(i, 0, m); dragFrom = -1; write(l);
      });
      card.draggable = editing();
      box.appendChild(card);
    });
  }
  function renderTray() {
    const t = $("tray");
    t.textContent = "";
    t.appendChild(W.el("span", "mono", "Add"));
    const have = new Set(read().map((w) => w.k));
    for (const k of Object.keys(NAMES)) {
      if (have.has(k)) continue;
      t.appendChild(W.btn(null, "+ " + NAMES[k], () => { const l = read(); l.push({ k, s: "m" }); write(l); }));
    }
    if (have.size === Object.keys(NAMES).length) t.appendChild(W.el("span", "lw-mute", "Every widget is on the board."));
    t.appendChild(W.btn("reset", "Reset layout", () => write(DEFAULT.slice())));
  }
  const editing = () => document.body.classList.contains("edit-board");
  $("editb").addEventListener("click", () => {
    const on = !editing();
    document.body.classList.toggle("edit-board", on);
    // Editing the board also edits quick tabs (× to remove, drag to reorder).
    if (on !== document.body.classList.contains("lv-edit")) L.toggleEdit();
    $("editb").textContent = on ? "Done" : "Edit board";
    $("editb").setAttribute("aria-pressed", String(on));
    document.querySelectorAll(".wd").forEach((c) => { c.draggable = on; });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && editing() && !document.querySelector(".aki-lv-back")) $("editb").click(); });

  function renderTop() {
    const c = L.clock(), active = L.spaces().find((s) => s.active);
    $("hello").textContent = c.greeting;
    $("when").textContent = (active ? active.name + " · " : "") + c.dateLine + " " + c.hhmm;
  }

  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  renderTop(); renderQuick(); renderBoard(); renderTray();
  L.onChange(() => { renderTop(); renderQuick(); });
  setInterval(renderTop, 30000);
})();
