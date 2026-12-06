/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Live cards (Launchpad design E). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  const WKEY = "aki.cards.widgets";
  const WIDGETS = [["focus", "Focus"], ["media", "Playing"], ["weather", "Weather"], ["today", "Today"], ["note", "Note"], ["github", "GitHub"]];
  const readW = () => { try { const v = JSON.parse(localStorage.getItem(WKEY)); return Array.isArray(v) ? v : ["focus", "media"]; } catch (e) { return ["focus", "media"]; } };
  const writeW = (v) => { try { localStorage.setItem(WKEY, JSON.stringify(v)); } catch (e) {} };

  // What a quick tab's card shows, by site.
  function kindFor(q) {
    const h = q.host;
    if (/(^|\.)github\.com$/.test(h)) return "github";
    if (/mail\.google|outlook\.|proton\.me|mail\.yahoo|fastmail|hey\.com/.test(h)) return "inbox+site";
    if (/youtube\.com|spotify\.com|soundcloud\.com|music\.|twitch\.tv|netflix\.com/.test(h)) return "media+site";
    if (/calendar\.google|outlook\.live\.com\/calendar/.test(h)) return "today";
    return "site";
  }

  let stops = [];
  let sig = "";
  function render() {
    const next = L.quick.signature() + JSON.stringify(readW());
    if (next === sig) return;
    sig = next;
    stops.forEach((f) => f()); stops = [];
    const row = $("row");
    const keepScroll = row.scrollLeft;
    row.textContent = "";

    for (const q of L.quick.list()) {
      const c = W.el("article", "lc" + (q.badge || q.playing ? " hot" : ""), null, { role: "listitem" });
      const hd = W.el("div", "hd", null, { role: "button", tabindex: "0", "aria-label": "Open " + q.name });
      const t = W.el("div", "t");
      t.append(W.el("b", null, q.name), W.el("div", "mono", (q.key ? "KEY " + q.key + " · " : "") + q.host));
      hd.append(W.face(q), t);
      if (q.badge) hd.appendChild(W.el("span", "badge", q.badge));
      hd.appendChild(W.el("button", "x", "×", { type: "button", "data-remove": "", "aria-label": "Remove " + q.name, title: "Remove card" }));
      L.wireTile(hd, q);
      // Drag the whole card by its header; drop onto any card.
      c.addEventListener("dragover", (e) => { e.preventDefault(); c.classList.add("lv-over"); });
      c.addEventListener("dragleave", () => c.classList.remove("lv-over"));
      c.addEventListener("drop", (e) => { c.classList.remove("lv-over"); if (hd.contains(e.target)) return; const from = +(document.querySelector(".lv-dragging") || {}).dataset?.i; if (from >= 0 && from !== q.i) { e.preventDefault(); L.quick.move(from, q.i); } });
      hd.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); L.quick.open(q.i); } });
      const bd = W.el("div", "bd");
      const k = kindFor(q);
      if (k === "github") stops.push(W.mount(bd, "github", { compact: true, weeks: 12 }));
      else if (k === "today") stops.push(W.mount(bd, "today"));
      else {
        if (k === "inbox+site") { const b = W.el("div"); bd.appendChild(b); stops.push(W.mount(b, "inbox")); }
        if (k === "media+site") { const b = W.el("div"); bd.appendChild(b); stops.push(W.mount(b, "media", { host: q.host, limit: 1 })); }
        const s = W.el("div"); bd.appendChild(s);
        stops.push(W.mount(s, "site", { host: q.host, url: q.url, name: q.name, limit: 6, quiet: k === "inbox+site" }));
      }
      const ft = W.el("div", "ft");
      ft.appendChild(W.btn("go", q.openTab ? "Switch to it" : "Open", () => L.quick.open(q.i)));
      ft.appendChild(W.btn(null, "New tab", () => window.open(q.url, "_blank")));
      c.append(hd, bd, ft);
      row.appendChild(c);
    }

    // Widget cards.
    for (const kind of readW()) {
      const label = (WIDGETS.find((w) => w[0] === kind) || [kind, kind])[1];
      const c = W.el("article", "lc" + (kind === "github" || kind === "media" ? " wide" : ""), null, { role: "listitem" });
      const hd = W.el("div", "hd");
      const f = W.el("span", "lw-face", label.charAt(0));
      const t = W.el("div", "t"); t.append(W.el("b", null, label), W.el("div", "mono", "Widget"));
      const x = W.btn("x", "×", () => { writeW(readW().filter((k) => k !== kind)); render(); }, { "aria-label": "Remove " + label + " card" });
      hd.append(f, t, x);
      const bd = W.el("div", "bd");
      stops.push(W.mount(bd, kind, { compact: true, weeks: 16, limit: 2, rows: 10 }));
      c.append(hd, bd);
      row.appendChild(c);
    }

    // Add a card: a site (quick tab) or a widget.
    const a = W.el("article", "lc addc");
    a.appendChild(W.el("div", "mono", "Add a card"));
    const fm = W.el("form", null, null, { autocomplete: "off" });
    const u = W.el("input", null, null, { placeholder: "Site, e.g. linear.app", "aria-label": "Site address" });
    const n = W.el("input", null, null, { placeholder: "Name (optional)", "aria-label": "Card name" });
    const err = W.el("div", "err", null, { "aria-live": "polite" });
    const sub = W.el("button", "pill", "Add site card", { type: "submit" });
    sub.style.alignSelf = "flex-start";
    fm.append(u, n, err, sub);
    fm.addEventListener("submit", (e) => {
      e.preventDefault();
      const r = L.quick.add(u.value, n.value);
      if (!r.ok) { err.textContent = r.err; return; }
      L.ui.toast("Added " + L.quick.list()[r.index].name);
      requestAnimationFrame(() => { $("row").scrollLeft = $("row").scrollWidth; });
    });
    a.appendChild(fm);
    a.appendChild(W.el("div", "mono", "Or a widget"));
    const chips = W.el("div", "chips");
    const on = readW();
    for (const [k, label] of WIDGETS) {
      chips.appendChild(W.btn(null, label, () => { const cur = readW(); writeW(cur.includes(k) ? cur.filter((x) => x !== k) : cur.concat(k)); render(); }, { "aria-pressed": String(on.includes(k)) }));
    }
    a.appendChild(chips);
    row.appendChild(a);
    row.scrollLeft = keepScroll;
  }

  // Vertical wheel scrolls the row sideways.
  $("row").addEventListener("wheel", (e) => {
    if (e.target.closest(".bd") && e.target.closest(".bd").scrollHeight > e.target.closest(".bd").clientHeight) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $("row").scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });

  function renderTop() {
    const c = L.clock(), spaces = L.spaces(), active = spaces.find((s) => s.active);
    $("crumb").textContent = "AKI · " + (active ? active.name.toUpperCase() + " · " : "") + c.dateLine.toUpperCase() + " " + c.hhmm;
    const playing = L.media().find((m) => m.playing);
    const hot = L.quick.list().filter((q) => q.badge).length;
    $("title").textContent = playing ? "Playing: " + playing.title.slice(0, 40) : hot ? hot + (hot === 1 ? " card has" : " cards have") + " something new" : "Pick up where you left off";
    const box = $("spaces");
    box.textContent = "";
    for (const s of spaces.slice(0, 6)) {
      const b = W.el("button", "pill", s.name, { type: "button", "aria-current": String(!!s.active) });
      b.addEventListener("click", () => { if (!s.sample) L.switchSpace(s); });
      box.appendChild(b);
    }
  }
  $("edit").addEventListener("click", () => {
    const on = L.toggleEdit();
    $("edit").textContent = on ? "Done" : "Edit";
    $("edit").setAttribute("aria-pressed", String(on));
  });

  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  render(); renderTop();
  L.onChange(() => { render(); renderTop(); });
  setInterval(renderTop, 30000);
})();
