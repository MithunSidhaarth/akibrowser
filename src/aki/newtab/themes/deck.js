/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Command deck (Launchpad design C). Data: AkiLive; widgets: AkiWidgets. */
(function () {
  const L = window.AkiLive, W = window.AkiWidgets;
  const $ = (id) => document.getElementById(id);
  const LOG = "aki.deck.log";

  // ---- log of what you ran (kept on this computer, last 30 lines)
  const readLog = () => { try { return JSON.parse(localStorage.getItem(LOG)) || []; } catch (e) { return []; } };
  function log(text, ok) {
    const l = readLog();
    l.unshift({ t: Date.now(), text, ok: ok !== false });
    try { localStorage.setItem(LOG, JSON.stringify(l.slice(0, 30))); } catch (e) {}
    renderLog();
  }
  function renderLog() {
    const box = $("log");
    box.textContent = "";
    const l = readLog();
    if (!l.length) { box.appendChild(W.el("div", null, "Nothing yet. Type / to see commands.")); return; }
    for (const e of l) {
      const d = new Date(e.t);
      box.appendChild(W.el("div", e.ok ? "ok" : "err", String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + " " + e.text));
    }
  }
  $("clearlog").addEventListener("click", () => { localStorage.removeItem(LOG); renderLog(); });

  // ---- commands
  const findSpace = (name) => {
    const n = name.toLowerCase();
    const list = L.spaces().filter((s) => !s.sample);
    return list.find((s) => s.name.toLowerCase() === n) || list.find((s) => s.name.toLowerCase().startsWith(n)) || null;
  };
  const CMDS = [
    { k: "/add", arg: "<site> [name]", d: "add a quick tab", run(a) {
      if (!a) { L.ui.addQuickTab(); return "opened add dialog"; }
      const [url, ...rest] = a.split(/\s+/);
      const r = L.quick.add(url, rest.join(" "));
      if (!r.ok) throw new Error(r.err);
      return "added " + L.quick.list()[r.index].name + " as key " + (r.index + 1);
    } },
    { k: "/space", arg: "<name>", d: "switch space", run(a) {
      const s = findSpace(a || "");
      if (!s) throw new Error(L.live ? "no space called \"" + a + "\"" : "spaces switch in Aki");
      L.switchSpace(s); return "space → " + s.name;
    } },
    { k: "/focus", arg: "[minutes]", d: "start focus, rest other spaces", run(a) {
      const m = parseInt(a, 10);
      if (m > 0 && m <= 180) L.focus.setMinutes(m);
      if (L.focus.running()) return "focus already running · " + L.focus.label() + " left";
      const n = L.focus.start();
      return "focus " + L.focus.get().minutes + " min" + (n ? " · " + n + " tabs resting" : "");
    } },
    { k: "/stop", arg: "", d: "pause focus", run() { L.focus.pause(); return "focus paused at " + L.focus.label(); } },
    { k: "/rest", arg: "", d: "rest tabs in other spaces", run() {
      if (!L.live) throw new Error("resting tabs works in Aki");
      const n = L.restOthers(); return n + (n === 1 ? " tab" : " tabs") + " resting";
    } },
    { k: "/tab", arg: "<words>", d: "jump to an open tab", run(a) {
      const w = (a || "").toLowerCase();
      const t = L.tabs().find((t) => (t.title || "").toLowerCase().includes(w) || t.host.includes(w));
      if (!w || !t) throw new Error("no open tab matches \"" + a + "\"");
      L.selectTab(t.id); return "tab → " + t.title;
    } },
    { k: "/pause", arg: "", d: "pause what's playing", run() {
      const p = L.media().filter((m) => m.playing);
      if (!p.length) throw new Error("nothing is playing");
      p.forEach((m) => L.mediaAct(m.id, "toggle")); return "paused " + p.length;
    } },
    { k: "/todo", arg: "<text>", d: "add to today", run(a) { if (!a) throw new Error("type what to add"); L.todo.add(a); return "today + " + a; } },
    { k: "/note", arg: "<text>", d: "append to your note", run(a) {
      if (!a) throw new Error("type a note"); const n = L.note.get(); L.note.set(n + (n && !n.endsWith("\n") ? "\n" : "") + a); return "noted";
    } },
    { k: "/gh", arg: "[user]", d: "GitHub: connect or refresh", run(a) {
      if (a) { L.gh.connect(a.split(/\s+/)[0], (L.gh.config() || {}).token || ""); return "GitHub → @" + a; }
      if (!L.gh.config()) { L.ui.connectGitHub(); return "connect GitHub"; }
      L.gh.load(true); return "GitHub refreshing";
    } },
    { k: "/weather", arg: "[city]", d: "set or show weather", run(a) {
      if (a) { L.wx.connect(a).then(() => log("weather → " + (L.wx.config() || {}).name), (e) => log(e.message, false)); return "looking up " + a; }
      const w = L.wx.data(); if (!w) { L.ui.connectWeather(); return "add a city"; }
      return w.name + " · " + w.temp + w.unit + " " + w.text;
    } },
    { k: "/help", arg: "", d: "list commands", run() { return CMDS.map((c) => c.k).join(" "); } },
  ];
  function runCommand(text) {
    const v = text.trim();
    if (!v.startsWith("/")) return false;
    const [name, ...rest] = v.split(/\s+/);
    const c = CMDS.find((x) => x.k === name.toLowerCase()) || CMDS.find((x) => x.k.startsWith(name.toLowerCase()) && name.length > 1);
    if (!c) { log(v + " · unknown, try /help", false); return true; }
    try { log(c.run(rest.join(" ").trim()) || c.k); } catch (e) { log(c.k + " · " + e.message, false); }
    return true;
  }

  // Command hints while the line starts with "/".
  const hints = $("hints"), input = $("q");
  let hsel = 0, hlist = [];
  function renderHints(v) {
    const on = v.startsWith("/") && !/\s/.test(v);
    hlist = on ? CMDS.filter((c) => c.k.startsWith(v.toLowerCase())) : [];
    hints.hidden = !hlist.length;
    if (!hlist.length) return;
    $("sugs").hidden = true;
    hsel = Math.min(hsel, hlist.length - 1);
    hints.textContent = "";
    hlist.forEach((c, i) => {
      const b = W.el("button", i === hsel ? "sel" : null, null, { type: "button" });
      const a = W.el("span"); a.append(W.el("i", null, c.k), " " + c.arg);
      b.append(a, W.el("small", null, c.d));
      b.addEventListener("mousedown", (e) => e.preventDefault());
      b.addEventListener("click", () => { input.value = c.k + " "; input.focus(); renderHints(input.value); });
      hints.appendChild(b);
    });
  }
  input.addEventListener("keydown", (e) => {
    if (hints.hidden) return;
    if (e.key === "Tab" || (e.key === "ArrowDown" && hlist.length)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === "Tab") { input.value = hlist[hsel].k + " "; renderHints(input.value); } else { hsel = (hsel + 1) % hlist.length; renderHints(input.value); }
    } else if (e.key === "ArrowUp") { e.preventDefault(); e.stopImmediatePropagation(); hsel = (hsel - 1 + hlist.length) % hlist.length; renderHints(input.value); }
  }, true);
  input.addEventListener("blur", () => setTimeout(() => { hints.hidden = true; }, 120));
  L.wireBar(input, $("sugs"), {
    onCommand: (v) => {
      // A bare "/ad" with a hint picked runs that command.
      if (!hints.hidden && hlist[hsel] && !/\s/.test(v.trim())) return runCommand(hlist[hsel].k);
      return runCommand(v);
    },
    onUpdate: (v) => renderHints(v),
  });
  L.wireKeys(input);
  $("barform").addEventListener("submit", (e) => e.preventDefault());

  // ---- header + spaces
  function renderTop() {
    const c = L.clock();
    const spaces = L.spaces();
    const active = spaces.find((s) => s.active);
    $("hspace").textContent = "SPACE · " + (active ? active.name.toUpperCase() : "—");
    $("hclock").textContent = c.hhmm + " · " + c.dateLine.toUpperCase();
    const box = $("spaces");
    box.textContent = "";
    for (const s of spaces.slice(0, 8)) {
      const b = W.el("button", "sp", null, { type: "button", "aria-current": String(!!s.active) });
      b.append(W.el("span", null, (s.active ? "› " : "  ") + s.name), W.el("span", null, (s.meta || "").toLowerCase()));
      b.addEventListener("click", () => { if (s.sample) return; L.switchSpace(s); log("space → " + s.name); });
      box.appendChild(b);
    }
  }

  // ---- keycaps
  let tileSig = "";
  function renderKeys() {
    const sigNow = L.quick.signature();
    if (sigNow === tileSig) return;
    tileSig = sigNow;
    const box = $("keys");
    box.textContent = "";
    const list = L.quick.list();
    for (const q of list) {
      const k = W.el("div", "key lv-tile", null, { role: "button", tabindex: "0", "aria-label": "Open " + q.name + (q.key ? ", key " + q.key : "") });
      k.appendChild(W.el("span", "n", q.key || "·"));
      k.appendChild(W.el("span", "nm", q.name));
      const st = W.el("span", "st");
      if (q.badge) st.appendChild(W.el("span", "badge", q.badge));
      if (q.playing) st.appendChild(W.el("span", null, "♪"));
      else if (q.openTab) st.appendChild(W.el("span", null, "open"));
      st.appendChild(W.face(q));
      k.appendChild(st);
      const rm = W.el("button", "rm", "×", { type: "button", "data-remove": "", "aria-label": "Remove " + q.name });
      if (!document.body.classList.contains("lv-edit")) rm.hidden = true;
      k.appendChild(rm);
      L.wireTile(k, q);
      k.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); L.quick.open(q.i); } });
      box.appendChild(k);
    }
    if (list.length < L.quick.max) {
      const a = W.el("button", "key add", "+ add  (/add site)", { type: "button" });
      a.addEventListener("click", () => L.ui.addQuickTab());
      box.appendChild(a);
    }
    $("keyslbl").textContent = "Quick tabs · press 1–" + Math.min(9, Math.max(1, list.length)) + " · " + list.length + "/" + L.quick.max;
  }
  // Pressing a number flashes its key before it opens.
  document.addEventListener("keydown", (e) => {
    if (!/^[1-9]$/.test(e.key) || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || "")) return;
    const k = $("keys").children[+e.key - 1];
    if (k && !k.classList.contains("add")) { k.classList.add("press"); setTimeout(() => k.classList.remove("press"), 150); }
  });
  $("edit").addEventListener("click", () => {
    const on = L.toggleEdit();
    $("edit").textContent = on ? "DONE" : "EDIT";
    $("edit").setAttribute("aria-pressed", String(on));
  });

  W.mount($("w-gh"), "github", { compact: true, weeks: 14 });
  W.mount($("w-prs"), "prs", { limit: 4, nohead: true });
  W.mount($("w-today"), "today");
  W.mount($("w-focus"), "focus", { compact: true });
  W.mount($("w-media"), "media", { limit: 1 });
  renderTop(); renderKeys(); renderLog();
  L.onChange(() => { renderTop(); renderKeys(); });
  setInterval(renderTop, 30000);
})();
