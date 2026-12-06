/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Orbit ring (Launchpad design D). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  const ROT = "aki.ring.rot";
  let rot = parseFloat(localStorage.getItem(ROT)) || 0;
  let hover = null; // quick tab index under the pointer

  function setRot(r) {
    rot = r;
    $("ring").style.setProperty("--rot", rot + "deg");
    try { localStorage.setItem(ROT, String(rot)); } catch (e) {}
  }
  function step() { return 360 / Math.max(1, $("ring").children.length); }
  $("left").addEventListener("click", () => setRot(rot - step()));
  $("right").addEventListener("click", () => setRot(rot + step()));
  document.addEventListener("keydown", (e) => {
    const t = document.activeElement;
    if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
    if (e.key === "ArrowLeft") setRot(rot - step());
    if (e.key === "ArrowRight") setRot(rot + step());
  });
  let wheelAt = 0;
  document.addEventListener("wheel", (e) => {
    if (e.target.closest(".side") || Date.now() - wheelAt < 220) return;
    wheelAt = Date.now();
    setRot(rot + (e.deltaY > 0 ? step() : -step()));
  }, { passive: true });

  // ---- core: greeting + bar, or the hovered quick tab's live state
  let barReady = false;
  function renderCore() {
    const core = $("core");
    const q = hover != null ? L.quick.list()[hover] : null;
    if (!q) {
      if (barReady && core.querySelector("#q")) { core.querySelector("h1").textContent = L.clock().greeting; return; }
      core.textContent = "";
      core.appendChild(W.el("h1", null, L.clock().greeting));
      const f = W.el("form", "bar", null, { role: "search", autocomplete: "off" });
      const i = W.el("input", null, null, { id: "q", placeholder: "Search or jump", "aria-label": "Search or jump" });
      const s = W.el("div", "lv-sugs", null, { role: "listbox" });
      f.append(i, s);
      f.addEventListener("submit", (e) => e.preventDefault());
      core.appendChild(f);
      const st = L.stats(), resting = L.tabs().filter((t) => t.resting).length;
      core.appendChild(W.el("div", "mono", st.sample ? "Point at a planet" : resting + " resting · " + st.trackersBlocked + " blocked"));
      L.wireBar(i, s);
      if (!barReady) L.wireKeys(i);
      barReady = true;
      return;
    }
    barReady = false;
    core.textContent = "";
    const box = W.el("div", "fade");
    box.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:6px";
    const t = q.openTab;
    const m = t && L.media().find((x) => x.id === t.id);
    box.appendChild(W.el("div", "mono", q.name + (q.key ? " · " + q.key : "")));
    if (q.badge) { box.appendChild(W.el("div", "big", q.badge)); box.appendChild(W.el("p", null, "new on " + q.host)); }
    else if (m) { box.appendChild(W.el("div", "big", m.playing ? "▶" : "❚❚")); box.appendChild(W.el("p", null, m.title)); }
    else if (t) { box.appendChild(W.el("div", "big", t.resting ? "zz" : "open")); box.appendChild(W.el("p", null, t.title)); }
    else { box.appendChild(W.el("div", "big", q.letter)); box.appendChild(W.el("p", null, q.host + " · click to open")); }
    if (t) box.appendChild(W.el("div", "mono", (t.spaceName ? t.spaceName + " · " : "") + (t.resting ? "resting" : L.util.ago(t.lastAccessed))));
    core.appendChild(box);
  }

  let sig = "";
  function renderRing() {
    const ring = $("ring");
    const list = L.quick.list();
    // Rebuild only when something visible changed, so hover and the spin
    // animation aren't interrupted by the once-a-second focus tick.
    const next = JSON.stringify([document.body.classList.contains("lv-edit"), list.map((q) => [q.url, q.name, q.badge, !!q.openTab])]);
    if (next === sig) return;
    sig = next;
    ring.textContent = "";
    const n = list.length + (list.length < L.quick.max ? 1 : 0);
    list.forEach((q, idx) => {
      const o = W.el("div", "orb lv-tile" + (hover === q.i ? " sel" : ""), null, { role: "button", tabindex: "0", "aria-label": "Open " + q.name });
      o.style.setProperty("--a", (idx * 360 / n) + "deg");
      o.style.setProperty("--c1", q.c1); o.style.setProperty("--c2", q.c2);
      o.appendChild(W.face(q));
      o.appendChild(W.el("small", null, q.name));
      if (q.badge) o.appendChild(W.el("span", "badge", q.badge));
      if (q.openTab) o.appendChild(W.el("span", "live", null, { title: "Open in a tab" }));
      const rm = W.el("button", "rm", "×", { type: "button", "data-remove": "", "aria-label": "Remove " + q.name });
      if (!document.body.classList.contains("lv-edit")) rm.hidden = true;
      o.appendChild(rm);
      L.wireTile(o, q);
      const on = () => { hover = q.i; renderCore(); o.classList.add("sel"); };
      const off = () => { if (hover === q.i) { hover = null; renderCore(); } o.classList.remove("sel"); };
      o.addEventListener("mouseenter", on); o.addEventListener("focus", on);
      o.addEventListener("mouseleave", off); o.addEventListener("blur", off);
      o.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); L.quick.open(q.i); } });
      ring.appendChild(o);
    });
    if (list.length < L.quick.max) {
      const a = W.el("button", "orb add", "+", { type: "button", "aria-label": "Add quick tab", title: "Add quick tab" });
      a.style.setProperty("--a", (list.length * 360 / n) + "deg");
      a.addEventListener("click", () => L.ui.addQuickTab());
      ring.appendChild(a);
    }
    setRot(rot);
  }

  function renderTop() {
    const spaces = L.spaces(), active = spaces.find((s) => s.active);
    $("crumb").textContent = "AKI · ORBIT" + (active ? " · " + active.name.toUpperCase() : "");
    const c = L.clock();
    $("clock").textContent = c.dateLine.toUpperCase() + " " + c.hhmm;
    const box = $("spaces");
    box.textContent = "";
    for (const s of spaces.slice(0, 6)) {
      const b = W.el("button", null, s.name, { type: "button", "aria-current": String(!!s.active) });
      b.addEventListener("click", () => { if (!s.sample) L.switchSpace(s); });
      box.appendChild(b);
    }
  }

  $("edit").addEventListener("click", () => {
    const on = L.toggleEdit();
    $("edit").textContent = on ? "Done" : "Edit";
    $("edit").setAttribute("aria-pressed", String(on));
  });

  W.mount($("w-focus"), "focus", { compact: true });
  W.mount($("w-media"), "media", { limit: 1 });
  W.mount($("w-gh"), "github", { compact: true, weeks: 16 });
  renderTop(); renderRing(); renderCore();
  L.onChange(() => {
    renderTop(); renderRing();
    // Keep the core's input (and what's typed) while the user is in it.
    if (!(document.activeElement && document.activeElement.id === "q")) renderCore();
  });
  setInterval(renderTop, 30000);
})();
