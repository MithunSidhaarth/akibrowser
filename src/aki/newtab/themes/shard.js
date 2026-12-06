/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Shard dock (Launchpad design B). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);

  function renderTop() {
    const c = L.clock();
    const active = L.spaces().find((s) => s.active);
    $("when").textContent = (active ? active.name + " · " : "") + c.dateLine + " · " + c.hhmm;
    const n = L.todo.list().filter((t) => !t.done).length;
    $("todo-n").textContent = n ? n + " left" : "";
    $("focus-st").textContent = L.focus.running() ? "running" : "";
  }

  // ---- peek: what's behind a quick tab
  const peek = $("peek");
  function showPeek(q) {
    peek.textContent = "";
    const f = W.face(q);
    f.style.background = "linear-gradient(135deg," + q.c1 + "," + q.c2 + ")";
    const t = W.el("div");
    t.style.minWidth = "0";
    t.appendChild(W.el("b", null, q.name + (q.key ? "  ·  " + q.key : "")));
    if (q.openTab) {
      t.appendChild(W.el("span", null, (q.openTab.playing ? "Playing · " : "Open · ") + q.openTab.title));
      t.appendChild(W.el("span", null, (q.openTab.spaceName ? q.openTab.spaceName + " · " : "") + (q.openTab.resting ? "resting" : L.util.ago(q.openTab.lastAccessed))));
    } else {
      t.appendChild(W.el("span", null, q.host + " · not open"));
      t.appendChild(W.el("span", null, "Click to open · drag to reorder"));
    }
    if (q.badge) t.appendChild(W.el("span", null, q.badge + " new"));
    peek.append(f, t);
    peek.hidden = false;
  }
  const hidePeek = () => { peek.hidden = true; };

  let tileSig = "";
  function renderDock() {
    const sigNow = L.quick.signature();
    if (sigNow === tileSig) return;
    tileSig = sigNow;
    const dock = $("dock");
    dock.textContent = "";
    for (const q of L.quick.list()) {
      const s = W.el("div", "shard lv-tile", null, { role: "button", tabindex: "0", "aria-label": "Open " + q.name + (q.badge ? ", " + q.badge + " new" : "") });
      s.appendChild(W.face(q));
      if (q.badge) s.appendChild(W.el("span", "badge", q.badge));
      if (q.openTab) s.appendChild(W.el("span", "live", null, { title: "Open in a tab" }));
      s.appendChild(W.el("button", "rm", "×", { type: "button", "data-remove": "", "aria-label": "Remove " + q.name, hidden: document.body.classList.contains("lv-edit") ? null : "" }));
      L.wireTile(s, q);
      s.addEventListener("mouseenter", () => showPeek(q));
      s.addEventListener("focus", () => showPeek(q));
      s.addEventListener("mouseleave", hidePeek);
      s.addEventListener("blur", hidePeek);
      s.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); L.quick.open(q.i); } });
      dock.appendChild(s);
    }
    if (L.quick.list().length < L.quick.max) {
      const a = W.el("button", "shard add", "+", { type: "button", "aria-label": "Add quick tab", title: "Add quick tab" });
      a.addEventListener("click", () => L.ui.addQuickTab());
      dock.appendChild(a);
    }
    dock.appendChild(W.el("span", "sep", null, { "aria-hidden": "true" }));
    const ed = W.btn("tool", "EDIT", () => L.toggleEdit(), { "aria-pressed": String(document.body.classList.contains("lv-edit")), title: "Remove or reorder quick tabs" });
    if (document.body.classList.contains("lv-edit")) ed.textContent = "DONE";
    dock.appendChild(ed);
  }

  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  W.mount($("w-gh"), "github", { compact: true, weeks: 22 });
  W.mount($("w-prs"), "prs", { limit: 4, nohead: true });
  W.mount($("w-today"), "today");
  W.mount($("w-inbox"), "inbox");
  W.mount($("w-focus"), "focus", { compact: true });
  W.mount($("w-media"), "media", { limit: 2 });
  W.mount($("w-wx"), "weather");
  W.mount($("w-rest"), "rest");
  renderTop(); renderDock();
  L.onChange(() => { renderTop(); renderDock(); });
  setInterval(renderTop, 30000);
})();
