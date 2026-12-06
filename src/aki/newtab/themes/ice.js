/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Ice (Launchpad design A). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  const MODE = "aki.ice.mode", PANEL = "aki.ice.panel";

  // ---- dark / light
  const setMode = (m) => {
    document.body.dataset.mode = m;
    $("mode").textContent = m === "dark" ? "Light mode" : "Dark mode";
    try { localStorage.setItem(MODE, m); } catch (e) {}
  };
  setMode(localStorage.getItem(MODE) || "dark");
  $("mode").addEventListener("click", () => setMode(document.body.dataset.mode === "dark" ? "light" : "dark"));

  // ---- title that decodes into the space name
  let shown = "", iv = null;
  function decodeTo(text) {
    if (text === shown) return;
    shown = text;
    clearInterval(iv);
    if (L.reducedMotion || window.AkiData.reducedMotion) { $("title").textContent = text; return; }
    const glyphs = "#%&*/<>[]{}=+01";
    let step = 0;
    iv = setInterval(() => {
      step++;
      const done = Math.floor(step / 2);
      $("title").textContent = text.split("").map((c, i) => (i < done || c === " " ? c : glyphs[(Math.random() * glyphs.length) | 0])).join("");
      if (done >= text.length) { clearInterval(iv); $("title").textContent = text; }
    }, 38);
  }

  // ---- spaces rail + header
  function renderTop() {
    const spaces = L.spaces();
    const box = $("spaces");
    box.textContent = "";
    const active = spaces.find((s) => s.active) || null;
    for (const s of spaces.slice(0, 8)) {
      const b = W.el("button", "sp", s.name.slice(0, 2), { title: s.name + (s.last ? " · " + s.last : ""), "aria-label": "Switch to " + s.name, "aria-current": String(!!s.active) });
      if (!s.sample) b.addEventListener("click", () => L.switchSpace(s));
      box.appendChild(b);
    }
    const name = active ? active.name : L.clock().greeting.replace("Good ", "Good ");
    $("crumb").textContent = "AKI / LAUNCHPAD" + (active ? " / " + active.name.toUpperCase() : "");
    const c = L.clock();
    $("greet").textContent = c.dateLine + " · " + c.hhmm + " · " + c.greeting.toUpperCase();
    const st = L.stats();
    const resting = L.tabs().filter((t) => t.resting).length;
    $("rest").textContent = st.sample ? "" : resting + " TABS RESTING · " + st.memoryRested + " FREED · " + st.trackersBlocked + " TRACKERS BLOCKED";
    decodeTo(active ? active.name : c.greeting);
  }

  // ---- quick tabs
  let tileSig = "";
  function renderDock() {
    const sigNow = L.quick.signature();
    if (sigNow === tileSig) return;
    tileSig = sigNow;
    const dock = $("dock");
    dock.textContent = "";
    for (const q of L.quick.list()) {
      const wrap = W.el("div", "q lv-tile", null, { role: "listitem" });
      const cube = W.el("button", "cube", null, { type: "button", "aria-label": "Open " + q.name + (q.badge ? ", " + q.badge + " new" : "") });
      const letter = W.el("span", null, q.letter);
      cube.appendChild(letter);
      if (q.icon) {
        const img = W.el("img", null, null, { alt: "" });
        img.addEventListener("load", () => letter.remove());
        img.addEventListener("error", () => img.remove());
        img.src = q.icon;
        cube.appendChild(img);
      }
      if (q.badge) cube.appendChild(W.el("span", "badge", q.badge));
      if (q.openTab) cube.appendChild(W.el("span", "live", null, { title: "Open in a tab" }));
      const rm = W.el("button", "rm", "×", { type: "button", "data-remove": "", "aria-label": "Remove " + q.name });
      const nm = W.el("div", "nm", q.name);
      if (q.key) nm.appendChild(W.el("kbd", null, q.key));
      wrap.append(rm, cube, nm);
      L.wireTile(wrap, q);
      dock.appendChild(wrap);
    }
    if (L.quick.list().length < L.quick.max) {
      const add = W.el("div", "q add");
      const b = W.el("button", "cube", "+", { type: "button", "aria-label": "Add quick tab" });
      b.addEventListener("click", () => L.ui.addQuickTab());
      add.append(b, W.el("div", "nm", "Add"));
      dock.appendChild(add);
    }
  }
  $("edit").addEventListener("click", () => {
    const on = L.toggleEdit();
    $("edit").setAttribute("aria-pressed", String(on));
    $("edit").textContent = on ? "Done" : "Edit quick tabs";
  });

  // ---- live panel
  const PANELS = [["github", "GitHub"], ["media", "Playing"], ["focus", "Focus"], ["weather", "Weather"], ["today", "Today"], ["note", "Note"]];
  let current = localStorage.getItem(PANEL) || "github";
  if (!PANELS.some((p) => p[0] === current)) current = "github";
  let stopPanel = null;
  function renderPanelTabs() {
    const box = $("ptabs");
    box.textContent = "";
    for (const [k, label] of PANELS) {
      const b = W.el("button", null, label, { type: "button", role: "tab", "aria-selected": String(k === current) });
      if (k === "media" && L.media().some((m) => m.playing)) b.textContent = "Playing •";
      b.addEventListener("click", () => { current = k; localStorage.setItem(PANEL, k); renderPanelTabs(); mountPanel(); });
      box.appendChild(b);
    }
  }
  function mountPanel() {
    if (stopPanel) stopPanel();
    stopPanel = W.mount($("panel"), current, { compact: false });
  }

  // ---- boot
  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  W.mount($("recent"), "recent", { limit: 4 });
  renderTop(); renderDock(); renderPanelTabs(); mountPanel();
  L.onChange(() => { renderTop(); renderDock(); renderPanelTabs(); });
  setInterval(renderTop, 30000);
})();
