/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * AkiLive: the real-data layer shared by the eight Launchpad designs
 * (ice, shard, deck, ring, cards, quiet, columns, board). Load after
 * aki-start-data.js. Nothing here is sample data:
 *
 *  - Quick tabs: the same list as Launchpad (localStorage
 *    "aki.launchpad.shortcuts"), so every design shows your tabs. Badges are
 *    read from the titles of your open tabs ("Inbox (3)", "(5) WhatsApp").
 *  - Open tabs, spaces, media (play/pause/next/mute), resting tabs, trackers:
 *    from the browser through aki-newtab-bridge.js. Off a build these are
 *    empty and the designs say so.
 *    every open start page.
 */
(function () {
  const d = window.AkiData;
  // chrome:// localStorage is shared with private windows, so saved quick tabs,
  // the scratch note and other per-profile state must stay out of a private
  // window (they would reveal most-visited sites). d.private fails safe to true.
  const LS = {
    get(k, f) { if (d.private) return f; try { const v = JSON.parse(localStorage.getItem(k)); return v ?? f; } catch (e) { return f; } },
    set(k, v) { if (d.private) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const K = {
    quick: "aki.launchpad.shortcuts",
    note: "aki.launchpad.note",
    todo: "aki.live.today",
    focus: "aki.live.focus",
  };

  // ------------------------------------------------------------ change bus
  const subs = new Set();
  let queued = false;
  function emit() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } }
      evaluateClock(); // any state change may start or stop the once-a-second clock
    });
  }
  window.addEventListener("aki-newtab-data", emit);
  // Another start page changed shared data (quick tabs, focus, note...).
  window.addEventListener("storage", (e) => { if (e.key && e.key.startsWith("aki.")) emit(); });

  function bridge() {
    try {
      if (window.__akiNewtab) return window.__akiNewtab;
      if (window.parent !== window && window.parent.__akiNewtab) return window.parent.__akiNewtab;
    } catch (e) {}
    return null;
  }
  function act(name, ...args) {
    const b = bridge();
    const fn = b && b.actions && b.actions[name];
    if (typeof fn !== "function") return undefined;
    try { return fn(...args); } catch (e) { console.error("aki-live:", name, e); return undefined; }
  }

  // --------------------------------------------------------------- helpers
  function normalizeUrl(v) {
    v = String(v || "").trim();
    if (!v) return null;
    if (!/^https?:\/\//i.test(v)) {
      if (!/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(v) && !/^localhost(:\d+)?(\/\S*)?$/i.test(v)) return null;
      v = (/^localhost/i.test(v) ? "http://" : "https://") + v;
    }
    try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : null; } catch (e) { return null; }
  }
  function host(url) { try { return new URL(url).host.replace(/^www\./, ""); } catch (e) { return String(url || ""); } }
  function prettyName(url) { const h = host(url).split(".")[0] || url; return h.charAt(0).toUpperCase() + h.slice(1); }
  // page-icon: only yields a real favicon once Places has cached one; before
  // that it serves a generic globe, which rendered as a blank square. Gate on
  // hasIcon so the coloured letter shows until a real icon lands (emit re-renders).
  function iconFor(url) {
    try {
      return AkiLive.live && d.hasIcon(url, emit) ? "page-icon:" + new URL(url).origin + "/" : "";
    } catch (e) { return ""; }
  }
  const PAIRS = [["#ff9e7a", "#e0566b"], ["#ff7eb0", "#c2408a"], ["#8d7bff", "#5440d6"], ["#59d0ff", "#2b7fd6"],
    ["#5fd38d", "#1f9a5c"], ["#ffcf5a", "#e08a1f"], ["#c38bff", "#7a3fd1"], ["#ff8a65", "#c73f3f"]];
  function pairFor(url) { let h = 0; for (const c of host(url)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAIRS[h % PAIRS.length]; }
  // "(3) WhatsApp", "Inbox (12) - me@x", "Notifications (99+)"
  function countIn(title) {
    const m = String(title || "").match(/\((\d{1,4}\+?)\)/);
    return m ? m[1] : "";
  }
  function sameSite(a, b) {
    if (!a || !b) return false;
    return a === b || a.endsWith("." + b) || b.endsWith("." + a);
  }
  function ago(ms) {
    const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    const h = Math.round(m / 60);
    return h < 24 ? h + " h ago" : Math.round(h / 24) + " d ago";
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return (m < 10 ? "0" : "") + m + ":" + String(s % 60).padStart(2, "0"); }

  // ------------------------------------------------------------ quick tabs
  // No vendor-seeded quick tabs: the list starts from your most-visited sites,
  // or empty, and the user adds their own.
  const DEFAULTS = [];
  function rawQuick() {
    let list = LS.get(K.quick, null);
    if (Array.isArray(list)) return list;
    const tiles = d.tiles();
    list = tiles.length ? tiles.slice(0, 8).map((t) => ({ url: t.url, name: prettyName(t.url) })) : DEFAULTS.slice();
    if (tiles.length) LS.set(K.quick, list);
    return list;
  }
  const quick = {
    max: 12,
    list() {
      const tabs = AkiLive.tabs();
      return rawQuick().map((s, i) => {
        const h = host(s.url);
        const open = tabs.filter((t) => sameSite(t.host, h));
        let badge = "";
        for (const t of open) { badge = countIn(t.title); if (badge) break; }
        const [c1, c2] = pairFor(s.url);
        return {
          i, url: s.url, name: s.name || prettyName(s.url), host: h, badge, c1, c2,
          letter: (s.name || h).charAt(0).toUpperCase(),
          key: i < 9 ? String(i + 1) : "",
          icon: iconFor(s.url),
          openTab: open[0] || null,
          playing: open.some((t) => t.playing),
        };
      });
    },
    add(url, name) {
      const u = normalizeUrl(url);
      if (!u) return { ok: false, err: "That doesn't look like a web address." };
      const list = rawQuick().slice();
      if (list.length >= quick.max) return { ok: false, err: "You have " + quick.max + " quick tabs. Remove one first." };
      if (list.some((s) => host(s.url) === host(u) && s.url === u)) return { ok: false, err: "Already a quick tab." };
      list.push({ url: u, name: String(name || "").trim() || prettyName(u) });
      LS.set(K.quick, list); emit();
      return { ok: true, index: list.length - 1 };
    },
    remove(i) { const list = rawQuick().slice(); list.splice(i, 1); LS.set(K.quick, list); emit(); },
    move(from, to) {
      const list = rawQuick().slice();
      if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return;
      const [m] = list.splice(from, 1); list.splice(to, 0, m); LS.set(K.quick, list); emit();
    },
    rename(i, name) { const list = rawQuick().slice(); if (!list[i]) return; list[i].name = String(name).trim() || list[i].name; LS.set(K.quick, list); emit(); },
    // Changes only when something a quick-tab tile shows changes. Designs use
    // it to skip rebuilding tiles on the once-a-second focus/media tick.
    signature() {
      return JSON.stringify([document.body.classList.contains("lv-edit"),
        quick.list().map((q) => [q.url, q.name, q.badge, q.openTab ? q.openTab.id : 0, q.playing, q.icon])]);
    },
    // Opens the quick tab: switches to it if it's already open, else loads it here.
    open(i) {
      const q = quick.list()[i];
      if (!q) return;
      if (q.openTab && AkiLive.live) { AkiLive.selectTab(q.openTab.id); return; }
      d.open(q.url);
    },
  };

  // ------------------------------------------------------------- tabs/media
  function tabs() { const b = bridge(); return (b && Array.isArray(b.openTabs) && b.openTabs) || []; }
  function media() { const b = bridge(); return (b && Array.isArray(b.media) && b.media) || []; }
  function progress(m) {
    if (!m || !(m.duration > 0) || m.duration >= 900000) return null;
    const pos = m.position + (m.playing ? (Date.now() - m.at) / 1000 : 0);
    return Math.max(0, Math.min(1, pos / m.duration));
  }

  // ------------------------------------------------------------------ focus
  const focus = {
    get() { return LS.get(K.focus, { minutes: 25, endAt: 0, left: 25 * 60 }); },
    remaining() { const f = focus.get(); return f.endAt ? Math.max(0, Math.round((f.endAt - Date.now()) / 1000)) : f.left; },
    running() { const f = focus.get(); return !!f.endAt && f.endAt > Date.now(); },
    label() { return mmss(focus.remaining()); },
    fraction() { const f = focus.get(); return 1 - focus.remaining() / (f.minutes * 60); },
    start(opts) {
      const f = focus.get();
      const left = f.left > 0 ? f.left : f.minutes * 60;
      LS.set(K.focus, { minutes: f.minutes, endAt: Date.now() + left * 1000, left });
      let rested = 0;
      if (!opts || opts.restOthers !== false) rested = act("restOtherSpaces") || 0;
      emit();
      return rested;
    },
    pause() { const f = focus.get(); LS.set(K.focus, { minutes: f.minutes, endAt: 0, left: focus.remaining() }); emit(); },
    reset() { const f = focus.get(); LS.set(K.focus, { minutes: f.minutes, endAt: 0, left: f.minutes * 60 }); emit(); },
    setMinutes(m) { LS.set(K.focus, { minutes: m, endAt: 0, left: m * 60 }); emit(); },
    toggle(opts) { return focus.running() ? (focus.pause(), 0) : focus.start(opts); },
  };
  // One clock for every design, re-rendering each second — but ONLY while a
  // focus timer is running or media is playing AND the page is visible. When
  // nothing is running (or the tab is hidden) the interval is cleared, so an
  // open start page does not wake every second for nothing (quality-bar idle
  // budget). evaluateClock() is re-run on every data change (see emit) and on
  // visibility changes; it starts or stops the one timer. State machine mirrored
  // in tools/aki/tests/newtab-ticker.test.mjs.
  let clockTimer = 0;
  function shouldClockRun() {
    return !document.hidden && (focus.running() || media().some((m) => m.playing && m.duration));
  }
  function clockTick() {
    const f = focus.get();
    if (f.endAt && f.endAt <= Date.now()) {
      LS.set(K.focus, { minutes: f.minutes, endAt: 0, left: 0 });
      AkiLive.ui.toast("Focus done. Nice work.");
    }
    emit(); // refresh the countdown / media progress (emit re-evaluates the clock)
  }
  function evaluateClock() {
    if (shouldClockRun()) {
      if (!clockTimer) { clockTimer = setInterval(clockTick, 1000); }
    } else if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = 0;
    }
  }

  // ------------------------------------------------------------ note & todo
  const note = { get() { return LS.get(K.note, ""); }, set(v) { LS.set(K.note, String(v)); } };
  const todo = {
    list() { return LS.get(K.todo, []); },
    add(t) { t = String(t || "").trim(); if (!t) return; const l = todo.list(); l.push({ t, done: false }); LS.set(K.todo, l); emit(); },
    toggle(i) { const l = todo.list(); if (l[i]) { l[i].done = !l[i].done; LS.set(K.todo, l); emit(); } },
    remove(i) { const l = todo.list(); l.splice(i, 1); LS.set(K.todo, l); emit(); },
  };

  // --------------------------------------------------------------------- UI
  const ui = {
    // A small modal form. fields: [{id, label, placeholder, value, type}].
    // Resolves to {id: value} or null when cancelled.
    dialog({ title, text, fields, submit, validate }) {
      return new Promise((resolve) => {
        const back = document.createElement("div");
        back.className = "aki-lv-back";
        const box = document.createElement("form");
        box.className = "aki-lv-dialog";
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");
        const h = document.createElement("h3"); h.textContent = title; box.appendChild(h);
        if (text) { const p = document.createElement("p"); p.textContent = text; box.appendChild(p); }
        const inputs = {};
        for (const f of fields || []) {
          const l = document.createElement("label");
          const s = document.createElement("span"); s.textContent = f.label;
          const i = document.createElement("input");
          i.type = f.type || "text"; i.placeholder = f.placeholder || ""; i.value = f.value || ""; i.autocomplete = "off"; i.spellcheck = false;
          l.append(s, i); box.appendChild(l); inputs[f.id] = i;
        }
        const err = document.createElement("div"); err.className = "aki-lv-err"; err.setAttribute("aria-live", "polite");
        const row = document.createElement("div"); row.className = "aki-lv-row";
        const cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "aki-lv-cancel"; cancel.textContent = "Cancel";
        const ok = document.createElement("button"); ok.type = "submit"; ok.className = "aki-lv-ok"; ok.textContent = submit || "Save";
        row.append(cancel, ok); box.append(err, row); back.appendChild(box); document.body.appendChild(back);
        const first = Object.values(inputs)[0]; (first || ok).focus();
        const done = (v) => { back.remove(); resolve(v); };
        cancel.addEventListener("click", () => done(null));
        back.addEventListener("mousedown", (e) => { if (e.target === back) done(null); });
        box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); done(null); } });
        box.addEventListener("submit", async (e) => {
          e.preventDefault();
          const v = {}; for (const k in inputs) v[k] = inputs[k].value;
          if (validate) {
            ok.disabled = true; err.textContent = "";
            try { const m = await validate(v); if (m) { err.textContent = m; ok.disabled = false; return; } }
            catch (x) { err.textContent = x.message || String(x); ok.disabled = false; return; }
          }
          done(v);
        });
      });
    },
    toast(msg) {
      let t = document.querySelector(".aki-lv-toast");
      if (!t) { t = document.createElement("div"); t.className = "aki-lv-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
      t.textContent = msg; t.classList.add("on");
      clearTimeout(ui._t); ui._t = setTimeout(() => t.classList.remove("on"), 2200);
    },
    // Shared flows every design uses, so they behave the same everywhere.
    async addQuickTab(prefill) {
      let added = -1;
      const v = await ui.dialog({
        title: "Add a quick tab", submit: "Add",
        fields: [{ id: "url", label: "Address", placeholder: "github.com", value: prefill || "" }, { id: "name", label: "Name (optional)", placeholder: "GitHub" }],
        validate: (v) => { const r = quick.add(v.url, v.name); if (!r.ok) return r.err; added = r.index; return ""; },
      });
      if (v && added >= 0) ui.toast("Added. Press " + (added < 9 ? added + 1 : "its tile") + " to open it.");
      return added;
    },
  };

  // ------------------------------------------------------------ the bar
  // Enter in a design's bar: open a matching quick tab, an address, or search.
  function go(text) {
    const v = String(text || "").trim();
    if (!v) return;
    const lower = v.toLowerCase();
    const q = quick.list().find((s) => s.name.toLowerCase().startsWith(lower) || s.host.startsWith(lower));
    if (q) { quick.open(q.i); return; }
    const u = normalizeUrl(v);
    if (u && !/\s/.test(v)) { d.open(u); return; }
    // d.search() always navigates (engine, else DuckDuckGo) and returns truthy,
    // so this is a belt-and-braces fallback; keep it privacy-first too.
    if (!d.search(v)) d.open("https://duckduckgo.com/?q=" + encodeURIComponent(v));
  }
  function matches(text) {
    const v = String(text || "").trim().toLowerCase();
    if (!v) return [];
    const qs = quick.list().filter((s) => s.name.toLowerCase().includes(v) || s.host.includes(v)).map((s) => ({ kind: "quick", label: s.name, sub: s.host, run: () => quick.open(s.i) }));
    const ts = tabs().filter((t) => (t.title || "").toLowerCase().includes(v) || t.host.includes(v)).slice(0, 4).map((t) => ({ kind: "tab", label: t.title, sub: (t.spaceName ? t.spaceName + " · " : "") + t.host, run: () => AkiLive.selectTab(t.id) }));
    return qs.concat(ts).slice(0, 6);
  }

  // ------------------------------------------------------- shared wiring
  // Make a quick-tab element open on click, reorder by drag, remove with its
  // [data-remove] child or when <body> has class "lv-edit".
  let dragFrom = -1;
  function wireTile(node, q) {
    node.dataset.i = q.i;
    node.draggable = true;
    node.title = q.name + " · " + q.host + (q.key ? " · press " + q.key : "");
    node.addEventListener("click", (e) => {
      if (e.target.closest("[data-remove]") || document.body.classList.contains("lv-edit")) {
        e.preventDefault();
        quick.remove(q.i);
        return;
      }
      quick.open(q.i);
    });
    node.addEventListener("auxclick", (e) => { if (e.button === 1) { e.preventDefault(); window.open(q.url, "_blank"); } });
    node.addEventListener("dragstart", (e) => { dragFrom = q.i; node.classList.add("lv-dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", q.url); });
    node.addEventListener("dragend", () => { node.classList.remove("lv-dragging"); document.querySelectorAll(".lv-over").forEach((x) => x.classList.remove("lv-over")); });
    node.addEventListener("dragover", (e) => { if (dragFrom < 0) return; e.preventDefault(); node.classList.add("lv-over"); });
    node.addEventListener("dragleave", () => node.classList.remove("lv-over"));
    node.addEventListener("drop", (e) => { e.preventDefault(); node.classList.remove("lv-over"); if (dragFrom >= 0) quick.move(dragFrom, q.i); dragFrom = -1; });
    return node;
  }

  // A design's bar: suggestions as you type (quick tabs, open tabs), arrows
  // to pick, Enter to go, Esc to clear. `list` is an element to fill.
  function wireBar(input, list, opts) {
    const o = opts || {};
    let items = [], sel = -1;
    const render = () => {
      if (!list) return;
      list.textContent = "";
      list.hidden = !items.length;
      items.forEach((it, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "lv-sug" + (i === sel ? " lv-sel" : "");
        const a = document.createElement("span"); a.className = "lv-sug-label"; a.textContent = (it.kind === "tab" ? "Switch to " : "Open ") + it.label;
        const c = document.createElement("span"); c.className = "lv-sug-sub"; c.textContent = it.sub;
        b.append(a, c);
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", () => { it.run(); input.value = ""; update(); });
        list.appendChild(b);
      });
      if (o.onUpdate) o.onUpdate(input.value, items);
    };
    const update = () => { items = matches(input.value); sel = items.length ? 0 : -1; render(); };
    input.addEventListener("input", update);
    input.addEventListener("blur", () => setTimeout(() => { if (list) list.hidden = true; }, 120));
    input.addEventListener("focus", () => { if (items.length && list) list.hidden = false; });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && items.length) { e.preventDefault(); sel = (sel + 1) % items.length; render(); }
      else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; render(); }
      else if (e.key === "Escape") { input.value = ""; update(); input.blur(); }
      else if (e.key === "Enter") {
        e.preventDefault();
        const v = input.value;
        if (o.onCommand && o.onCommand(v)) { input.value = ""; update(); return; }
        if (e.shiftKey && normalizeUrl(v)) { ui.addQuickTab(v.trim()); input.value = ""; update(); return; }
        if (sel >= 0 && items[sel]) items[sel].run(); else go(v);
        input.value = ""; update();
      }
    });
    if (list) list.hidden = true;
    return update;
  }

  // Page keys: "/" focuses the bar, 1-9 open quick tabs, Esc leaves edit mode.
  function wireKeys(input) {
    document.addEventListener("keydown", (e) => {
      const t = document.activeElement;
      const typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if (document.querySelector(".aki-lv-back")) return;
      if (e.key === "Escape" && document.body.classList.contains("lv-edit")) { document.body.classList.remove("lv-edit"); emit(); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/" && input) { e.preventDefault(); input.focus(); return; }
      if (/^[1-9]$/.test(e.key)) { const i = +e.key - 1; if (rawQuick()[i]) quick.open(i); }
    });
  }

  const AkiLive = {
    get live() { return d.live; },
    onChange(fn) { subs.add(fn); return () => subs.delete(fn); },
    emit,
    quick,
    tabs,
    media,
    progress,
    mediaAct(id, what) { act("media", id, what); },
    mute(id) { act("muteTab", id); },
    selectTab(id) { return d.selectTab(id); },
    closeTab(id) { act("closeTab", id); },
    restOthers() { return act("restOtherSpaces") || 0; },
    spaces() { return d.spaces(); },
    switchSpace(s) { return d.switchSpace(s); },
    stats() { return d.stats(); },
    clock() { return d.clock(); },
    focus, note, todo, ui, go, matches, wireTile, wireBar, wireKeys,
    toggleEdit() { document.body.classList.toggle("lv-edit"); emit(); return document.body.classList.contains("lv-edit"); },
    util: { host, ago, mmss, normalizeUrl, countIn, pairFor, iconFor },
  };
  window.AkiLive = AkiLive;

  document.addEventListener("visibilitychange", () => {
    evaluateClock(); // stop the clock when hidden, (re)start it when visible
    if (document.visibilityState !== "visible") return;
    emit();
  });
  // Start the clock now if a focus timer or media is already running on load.
  evaluateClock();
})();
