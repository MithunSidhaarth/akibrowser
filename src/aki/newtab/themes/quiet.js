/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Quiet line (Launchpad design F). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  let adding = false, drawer = null, stopDrawer = null, msgT = 0;

  const say = (t) => { $("msg").textContent = t; clearTimeout(msgT); msgT = setTimeout(() => { $("msg").textContent = ""; }, 2600); };

  // ---- round quick tabs + inline add
  let sig = "";
  function renderDots(force) {
    const next = L.quick.signature() + adding;
    if (!force && next === sig) return;
    sig = next;
    const box = $("dots");
    box.textContent = "";
    for (const q of L.quick.list()) {
      const d = W.el("div", "d lv-tile", null, { role: "listitem" });
      const b = W.el("button", "dot", null, { type: "button", "aria-label": "Open " + q.name + (q.badge ? ", " + q.badge + " new" : "") });
      b.appendChild(W.face(q));
      if (q.badge) b.appendChild(W.el("span", "new", null, { title: q.badge + " new" }));
      if (q.openTab) b.appendChild(W.el("span", "on", null, { title: "Open in a tab" }));
      const rm = W.el("button", "rm", "×", { type: "button", "data-remove": "", "aria-label": "Remove " + q.name });
      if (!document.body.classList.contains("lv-edit")) rm.hidden = true;
      d.append(rm, b, W.el("span", "n", q.name));
      L.wireTile(d, q);
      // Right-click a dot to edit the set.
      d.addEventListener("contextmenu", (e) => { e.preventDefault(); L.toggleEdit(); say(document.body.classList.contains("lv-edit") ? "Click a dot to remove it · Esc when done" : ""); });
      box.appendChild(d);
    }
    if (L.quick.list().length >= L.quick.max) return;
    const a = W.el("div", "d");
    if (adding) {
      const f = W.el("form", "addf", null, { autocomplete: "off" });
      const i = W.el("input", null, null, { placeholder: "site.com", "aria-label": "New quick tab address" });
      const ok = W.el("button", null, "Add", { type: "submit" });
      const c = W.el("button", "c", "Cancel", { type: "button" });
      c.addEventListener("click", () => { adding = false; renderDots(true); });
      i.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); adding = false; renderDots(true); } });
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const r = L.quick.add(i.value);
        if (!r.ok) { say(r.err); i.focus(); return; }
        adding = false;
        const q = L.quick.list()[r.index];
        say(q.name + " added" + (q.key ? " · press " + q.key : ""));
        renderDots(true);
      });
      f.append(i, ok, c);
      a.style.width = "auto";
      a.appendChild(f);
      box.appendChild(a);
      i.focus();
      return;
    }
    const p = W.el("button", "dot plus", "+", { type: "button", "aria-label": "Add quick tab" });
    p.addEventListener("click", () => { adding = true; renderDots(true); });
    a.append(p, W.el("span", "n", "Add"));
    box.appendChild(a);
  }

  // ---- the status line
  function parts() {
    const out = [];
    const g = L.gh.data();
    out.push({ k: "github", label: "GitHub", v: g ? (g.reviewCount ? g.reviewCount + " review" + (g.reviewCount === 1 ? "" : "s") : g.failing ? g.failing + " failing" : g.streak + "d streak") : "connect", c: "#4c93d6" });
    const mail = L.tabs().filter((t) => /mail\.google|outlook\.|proton\.me|mail\.yahoo|fastmail|hey\.com/.test(t.host));
    const unread = mail.reduce((a, t) => a + (parseInt(L.util.countIn(t.title), 10) || 0), 0);
    out.push({ k: "inbox", label: "Mail", v: mail.length ? String(unread) : "—", c: "#ee7fc0" });
    out.push({ k: "focus", label: "Focus", v: L.focus.running() ? L.focus.label() : L.focus.get().minutes + " min", c: "#aa7de6" });
    const m = L.media().find((x) => x.playing) || L.media()[0];
    if (m) out.push({ k: "media", label: m.playing ? "Playing" : "Paused", v: m.title.length > 22 ? m.title.slice(0, 21) + "…" : m.title, c: "#3ba776" });
    const resting = L.tabs().filter((t) => t.resting).length;
    out.push({ k: "rest", label: "Resting", v: resting + (resting === 1 ? " tab" : " tabs"), c: "rgba(30,45,65,.35)" });
    const w = L.wx.data();
    out.push({ k: "weather", label: w ? w.temp + w.unit : "Weather", v: w ? w.text : "add city", c: "#ff9688" });
    const todo = L.todo.list().filter((t) => !t.done).length;
    out.push({ k: "today", label: "Today", v: todo ? todo + " left" : "add", c: "#59d0ff" });
    return out;
  }
  function renderLine() {
    const box = $("line");
    const list = parts();
    // Update in place when the same parts are shown (keeps hover/focus).
    if (box.children.length === list.length && [...box.children].every((b, i) => b.dataset.k === list[i].k)) {
      list.forEach((p, i) => { const b = box.children[i]; b.querySelector("b").textContent = p.label; b.querySelector("span").textContent = p.v; b.setAttribute("aria-expanded", String(drawer === p.k)); });
      return;
    }
    box.textContent = "";
    for (const p of list) {
      const b = W.el("button", null, null, { type: "button", "aria-expanded": String(drawer === p.k), "data-k": p.k });
      const dot = W.el("i"); dot.style.background = p.c;
      b.append(dot, W.el("b", null, p.label), W.el("span", null, p.v));
      b.addEventListener("click", () => openDrawer(drawer === p.k ? null : p.k));
      box.appendChild(b);
    }
  }
  function openDrawer(k) {
    if (stopDrawer) { stopDrawer(); stopDrawer = null; }
    drawer = k;
    const d = $("drawer");
    d.hidden = !k;
    d.textContent = "";
    if (k === "rest") {
      const b = W.el("div"); d.appendChild(b); stopDrawer = W.mount(b, "rest");
      if (L.live) d.appendChild(W.btn("lw-btn", "Rest tabs in other spaces now", () => { const n = L.restOthers(); say(n + (n === 1 ? " tab" : " tabs") + " resting"); }));
    } else if (k === "inbox") {
      const b = W.el("div"); d.appendChild(b);
      const mail = L.tabs().find((t) => /mail\.google|outlook\.|proton\.me|mail\.yahoo|fastmail|hey\.com/.test(t.host));
      stopDrawer = W.mount(b, mail ? "site" : "inbox", { host: mail && mail.host, limit: 5 });
    } else if (k) {
      stopDrawer = W.mount(d, k, { limit: 3, weeks: 24 });
    }
    renderLine();
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer && !document.querySelector(".aki-lv-back")) openDrawer(null); });
  document.addEventListener("mousedown", (e) => { if (drawer && !e.target.closest(".foot") && !e.target.closest(".aki-lv-back")) openDrawer(null); });

  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  renderDots(); renderLine();
  L.onChange(() => { renderDots(); renderLine(); });
})();
