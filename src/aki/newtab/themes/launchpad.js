/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Launchpad theme. Quick tabs are kept in localStorage
 * ("aki.launchpad.shortcuts", chrome:// origin, so they persist per profile).
 * On first run they are seeded from the most-visited sites the bridge
 * provides, or from a short default list off-build.
 */
(function () {
  const d = window.AkiData;
  const KEY = "aki.launchpad.shortcuts";
  const NOTE = "aki.launchpad.note";
  const $ = (id) => document.getElementById(id);

  // ---------- storage ----------
  // chrome:// localStorage is shared with private windows, so never read or
  // write saved quick tabs / the scratch note there (would leak most-visited
  // sites into a private window). d.private fails safe to true when unknown.
  function load(key, fallback) {
    if (d.private) return fallback;
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; }
  }
  function save(key, v) {
    if (d.private) return;
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }

  // No vendor-seeded quick tabs: the list starts from your most-visited sites,
  // or empty, and the user adds their own.
  const DEFAULTS = [];
  let shortcuts = load(KEY, null);
  let seeded = Array.isArray(shortcuts);
  if (!seeded) shortcuts = DEFAULTS.slice();

  function seedFromTiles() {
    if (seeded) return;
    const tiles = d.tiles();
    if (!tiles.length) return;
    shortcuts = tiles.slice(0, 8).map((t) => ({ url: t.url, name: prettyName(t.title || t.url) }));
    seeded = true;
    save(KEY, shortcuts);
    renderDock();
  }

  // ---------- helpers ----------
  function normalizeUrl(v) {
    v = String(v || "").trim();
    if (!v) return null;
    if (!/^https?:\/\//i.test(v)) {
      if (!/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(v) && !/^localhost(:\d+)?(\/\S*)?$/i.test(v)) return null;
      v = (/^localhost/i.test(v) ? "http://" : "https://") + v;
    }
    try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : null; } catch (e) { return null; }
  }
  function host(url) {
    try { return new URL(url).host.replace(/^www\./, ""); } catch (e) { return url; }
  }
  function prettyName(s) {
    const h = host(s).split(".")[0] || s;
    return h.charAt(0).toUpperCase() + h.slice(1);
  }
  function open(url) { d.open(url); }

  // ---------- dock ----------
  const dock = $("dock");
  let dragFrom = -1;

  function tileEl(s, i) {
    const b = document.createElement("button");
    b.className = "tile";
    b.setAttribute("role", "listitem");
    b.draggable = true;
    b.dataset.i = i;
    b.title = s.name + " · " + host(s.url);
    const ico = document.createElement("div");
    ico.className = "ico";
    const letter = document.createElement("span");
    letter.textContent = (s.name || host(s.url)).charAt(0).toUpperCase();
    ico.appendChild(letter);
    // Favicon on a build once Places has one (page-icon: is a chrome-only
    // protocol); until then the coloured letter shows.
    if (d.live && d.hasIcon(s.url, renderDock)) {
      const img = document.createElement("img");
      img.alt = "";
      img.src = "page-icon:" + new URL(s.url).origin + "/";
      img.addEventListener("load", () => { letter.style.visibility = "hidden"; });
      img.addEventListener("error", () => img.remove());
      ico.appendChild(img);
    }
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = s.name;
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = i < 9 ? String(i + 1) : "";
    const x = document.createElement("span");
    x.className = "x";
    x.textContent = "×";
    x.setAttribute("role", "button");
    x.setAttribute("aria-label", "Remove " + s.name);
    b.append(ico, name, n, x);

    b.addEventListener("click", (e) => {
      if (document.body.classList.contains("edit") || e.target === x) {
        if (e.target === x || document.body.classList.contains("edit")) remove(i);
        return;
      }
      open(s.url);
    });
    b.addEventListener("dragstart", (e) => { dragFrom = i; b.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; });
    b.addEventListener("dragend", () => { b.classList.remove("dragging"); dock.querySelectorAll(".over").forEach((t) => t.classList.remove("over")); });
    b.addEventListener("dragover", (e) => { e.preventDefault(); b.classList.add("over"); });
    b.addEventListener("dragleave", () => b.classList.remove("over"));
    b.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dragFrom < 0 || dragFrom === i) return;
      const [m] = shortcuts.splice(dragFrom, 1);
      shortcuts.splice(i, 0, m);
      dragFrom = -1;
      commit();
    });
    return b;
  }

  function renderDock() {
    dock.textContent = "";
    shortcuts.forEach((s, i) => dock.appendChild(tileEl(s, i)));
    const add = document.createElement("button");
    add.className = "tile add";
    add.setAttribute("role", "listitem");
    add.innerHTML = '<div class="ico"><span>+</span></div><span class="name">Add</span>';
    add.addEventListener("click", openAdder);
    dock.appendChild(add);
  }
  function commit() { seeded = true; save(KEY, shortcuts); renderDock(); filter(); }
  function remove(i) { shortcuts.splice(i, 1); commit(); }

  // ---------- adder ----------
  const adder = $("adder");
  function openAdder(prefill) {
    adder.classList.add("open");
    $("aerr").textContent = "";
    $("aurl").value = typeof prefill === "string" ? prefill : "";
    $("aname").value = "";
    $("aurl").focus();
  }
  function closeAdder() { adder.classList.remove("open"); }
  function saveAdder() {
    const url = normalizeUrl($("aurl").value);
    if (!url) { $("aerr").textContent = "That doesn't look like a web address."; return; }
    const name = $("aname").value.trim() || prettyName(url);
    shortcuts.push({ url, name });
    commit();
    closeAdder();
  }
  $("asave").addEventListener("click", saveAdder);
  $("acancel").addEventListener("click", closeAdder);
  adder.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); saveAdder(); }
    if (e.key === "Escape") closeAdder();
  });
  $("edit").addEventListener("click", () => {
    const on = document.body.classList.toggle("edit");
    $("edit").setAttribute("aria-pressed", String(on));
    $("edit").textContent = on ? "Done" : "Edit";
  });

  // ---------- command bar ----------
  const q = $("q");
  const hint = $("hint");
  function matches(v) {
    v = v.trim().toLowerCase();
    if (!v) return [];
    return shortcuts.filter((s) => s.name.toLowerCase().startsWith(v) || host(s.url).startsWith(v));
  }
  function filter() {
    const v = q.value.trim();
    const m = matches(v);
    dock.querySelectorAll(".tile:not(.add)").forEach((t) => {
      const s = shortcuts[+t.dataset.i];
      t.style.opacity = !v || m.includes(s) ? "" : ".25";
    });
    if (!v) hint.textContent = "";
    else if (m.length) hint.textContent = "Enter opens " + m[0].name + " · Tab to search the web instead";
    else if (normalizeUrl(v)) hint.textContent = "Enter opens " + host(normalizeUrl(v)) + " · Shift+Enter saves it as a quick tab";
    else hint.textContent = "Enter searches the web";
  }
  q.addEventListener("input", filter);
  let forceSearch = false;
  q.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && q.value.trim() && matches(q.value).length) { e.preventDefault(); forceSearch = true; hint.textContent = "Enter searches the web"; }
    if (e.key === "Escape") { q.value = ""; forceSearch = false; filter(); }
    if (e.key === "Enter" && e.shiftKey && normalizeUrl(q.value)) {
      e.preventDefault();
      openAdder(q.value.trim());
      q.value = "";
      filter();
    }
  });
  $("searchform").addEventListener("submit", (e) => {
    const m = matches(q.value);
    if (m.length && !forceSearch) { e.preventDefault(); e.stopImmediatePropagation(); open(m[0].url); }
    forceSearch = false;
  }, true);
  akiWireSearch($("searchform"), q);

  // Keyboard: "/" focuses the bar, 1-9 open quick tabs, holding Alt shows numbers.
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (e.key === "Alt") document.body.classList.add("keys");
    if (typing) return;
    if (e.key === "/") { e.preventDefault(); q.focus(); return; }
    if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const s = shortcuts[+e.key - 1];
      if (s) open(s.url);
    }
  });
  document.addEventListener("keyup", (e) => { if (e.key === "Alt") document.body.classList.remove("keys"); });

  // ---------- header ----------
  function header() {
    $("greet").textContent = d.clock().greeting;
    const st = d.stats();
    // Only show the tracker count on live, non-sample data and when it's > 0,
    // matching quiet.js — never invent a "0 trackers blocked" line.
    const n = d.live && !st.sample ? Number(st.trackersBlocked) : 0;
    const cell = $("blocked").parentElement; // the <span> holding the status dot
    cell.style.display = n > 0 ? "" : "none"; // inline: .pulse span{display:flex} out-specifies [hidden]
    if (n > 0) {
      $("blocked").textContent =
        n.toLocaleString() + (n === 1 ? " tracker connection blocked today" : " tracker connections blocked today");
    }
    $("rested").textContent = st.tabsRested ? st.tabsRested + (st.tabsRested === 1 ? " tab rested today" : " tabs rested today") : "";
  }

  // ---------- spaces ----------
  function renderSpaces() {
    const list = d.spaces().slice(0, 6);
    const box = $("spaces");
    box.textContent = "";
    $("spsample").hidden = !(list[0] && list[0].sample);
    list.forEach((s) => {
      const b = document.createElement("button");
      b.className = "space";
      const top = document.createElement("span");
      top.className = "top";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = s.c || "#8d7bff";
      const nm = document.createElement("span");
      nm.textContent = s.name;
      top.append(dot, nm);
      const last = document.createElement("span");
      last.className = "last";
      last.textContent = s.last || "Empty space";
      const meta = document.createElement("span");
      meta.className = "meta";
      meta.textContent = s.meta || "";
      b.append(top, last, meta);
      if (!s.sample) b.addEventListener("click", () => d.switchSpace(s));
      else b.disabled = false;
      box.appendChild(b);
    });
  }

  // ---------- focus timer ----------
  const arc = $("arc");
  const C = 2 * Math.PI * 42;
  arc.setAttribute("stroke-dasharray", C.toFixed(1));
  let minutes = 25, left = 25 * 60, timer = null, endAt = 0;
  function draw() {
    const m = Math.floor(left / 60), s = left % 60;
    $("ftime").textContent = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    arc.setAttribute("stroke-dashoffset", (C * (1 - left / (minutes * 60))).toFixed(1));
  }
  function tick() {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    draw();
    if (!left) { stop(); $("fgo").textContent = "Done, again?"; }
  }
  function stop() { clearInterval(timer); timer = null; $("fgo").textContent = "Start"; }
  $("fgo").addEventListener("click", () => {
    if (timer) { stop(); $("fgo").textContent = "Resume"; return; }
    if (!left) left = minutes * 60;
    endAt = Date.now() + left * 1000;
    timer = setInterval(tick, 1000);
    $("fgo").textContent = "Pause";
  });
  $("freset").addEventListener("click", () => { stop(); left = minutes * 60; draw(); });
  document.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    minutes = +b.dataset.m; stop(); left = minutes * 60; draw();
  }));
  draw();

  // ---------- note ----------
  const note = $("note");
  note.value = load(NOTE, "");
  note.addEventListener("input", () => save(NOTE, note.value));

  // ---------- boot ----------
  renderDock();
  header();
  renderSpaces();
  seedFromTiles();
  d.onUpdate(() => { seedFromTiles(); header(); renderSpaces(); });
  setInterval(header, 60000);
})();
