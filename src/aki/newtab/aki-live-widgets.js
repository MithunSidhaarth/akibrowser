/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * AkiWidgets: live widgets shared by the Launchpad designs. Each function
 * fills a container with real data from AkiLive and re-renders on change.
 * Designs style them through --w-* variables (aki-live-widgets.css).
 *
 *   const stop = AkiWidgets.mount(el, "github", { compact: true });
 *
 * Kinds: github, prs, media, focus, weather, note, today, recent, tabs,
 * spaces, inbox, rest.
 */
(function () {
  const L = window.AkiLive;
  function el(tag, cls, text, attrs) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    return e;
  }
  function btn(cls, text, fn, attrs) {
    const b = el("button", cls, text, Object.assign({ type: "button" }, attrs || {}));
    if (fn) b.addEventListener("click", (e) => { e.stopPropagation(); fn(e); });
    return b;
  }
  function empty(text, action, label) {
    const box = el("div", "lw-empty");
    box.appendChild(el("div", "lw-empty-text", text));
    if (action) box.appendChild(btn("lw-btn lw-primary", label, action));
    return box;
  }
  function head(title, right) {
    const h = el("div", "lw-head");
    h.appendChild(el("span", "lw-title", title));
    if (right) h.appendChild(right);
    return h;
  }

  // GitHub contribution cells, 26 weeks x 7 days, column by column.
  function heat(cal, weeks) {
    const g = el("div", "lw-heat", null, { role: "img" });
    const list = cal.slice(-(weeks || 26) * 7);
    const max = Math.max(1, ...list.map((c) => c.n));
    let total = 0;
    for (const c of list) {
      total += c.n;
      const lv = c.n === 0 ? 0 : Math.min(4, 1 + Math.floor((c.n / max) * 3.999));
      const cell = el("i", "lw-l" + lv);
      cell.title = c.date + ": " + c.n;
      g.appendChild(cell);
    }
    g.setAttribute("aria-label", total + " in the last " + (weeks || 26) + " weeks");
    return g;
  }

  const ICON = {
    prev: '<path d="M4 3v10M13 3.6v8.8L6 8z"/>',
    next: '<path d="M12 3v10M3 3.6v8.8L10 8z"/>',
    play: '<path d="M5 3v10l8-5z"/>',
    pause: '<path d="M5 3v10M11 3v10"/>',
    vol: '<path d="M2 6v4h3l3.5 3V3L5 6zM11 5.5a3.5 3.5 0 0 1 0 5"/>',
    muted: '<path d="M2 6v4h3l3.5 3V3L5 6zM11 6l3.5 4M14.5 6L11 10"/>',
  };
  function ibtn(name, label, fn) {
    const b = btn("lw-icon", null, fn, { "aria-label": label, title: label });
    b.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + "</svg>";
    return b;
  }

  const R = {};

  R.github = (box, o) => {
    const g = L.gh, data = g.data();
    if (!g.config()) return box.appendChild(empty("Connect GitHub to see your activity, pull requests, reviews and checks.", () => L.ui.connectGitHub(), "Connect GitHub"));
    if (!data) {
      if (g.state === "error") return box.appendChild(empty(g.error, () => L.ui.connectGitHub(), "Fix settings"));
      return box.appendChild(empty("Loading GitHub…"));
    }
    const top = el("div", "lw-gh-top");
    const who = el("button", "lw-gh-who", null, { type: "button", title: "GitHub settings" });
    if (data.avatar) { const a = el("img", "lw-avatar", null, { alt: "" }); a.src = data.avatar; who.appendChild(a); }
    who.appendChild(el("span", null, "@" + data.user));
    who.addEventListener("click", () => L.ui.connectGitHub());
    top.appendChild(who);
    top.appendChild(el("span", "lw-mute", data.source));
    box.appendChild(top);
    const row = el("div", "lw-gh-row");
    row.appendChild(heat(data.cal, o.weeks || (o.compact ? 18 : 26)));
    const stats = el("div", "lw-stats");
    const stat = (v, k, url) => {
      const s = el(url ? "a" : "div", "lw-stat");
      if (url) { s.href = url; s.addEventListener("click", (e) => { e.preventDefault(); window.AkiData.open(url); }); }
      s.append(el("b", null, String(v)), el("span", null, k));
      stats.appendChild(s);
    };
    stat(data.streak + "d", "streak");
    stat(data.reviewCount, "reviews waiting", "https://github.com/pulls/review-requested");
    stat(data.openPrs, "open PRs", "https://github.com/pulls");
    stat(o.compact ? data.week : data.stars, o.compact ? "this week" : "stars", o.compact ? null : "https://github.com/" + data.user + "?tab=repositories");
    row.appendChild(stats);
    box.appendChild(row);
    if (!o.compact) R.prs(box, { limit: 3, nohead: true });
    if (g.state === "error" && g.error) box.appendChild(el("div", "lw-mute lw-small", "Showing saved data: " + g.error));
  };

  R.prs = (box, o) => {
    const data = L.gh.data();
    if (!L.gh.config()) return box.appendChild(empty("Connect GitHub to see your pull requests and checks.", () => L.ui.connectGitHub(), "Connect GitHub"));
    if (!data) return box.appendChild(empty(L.gh.state === "error" ? L.gh.error : "Loading pull requests…"));
    const items = data.reviews.map((p) => ({ ...p, kind: "review" })).concat(data.prs.map((p) => ({ ...p, kind: "mine" })));
    if (!o.nohead) box.appendChild(head("Pull requests", btn("lw-link", "Refresh", () => L.gh.load(true))));
    if (!items.length) return box.appendChild(el("div", "lw-mute lw-small", "No open pull requests or review requests."));
    const list = el("div", "lw-list");
    for (const p of items.slice(0, o.limit || 5)) {
      const r = el("div", "lw-row lw-pr");
      const dot = el("span", "lw-dot lw-" + (p.kind === "review" ? "review" : p.checks || "none"));
      dot.title = p.kind === "review" ? "Review requested" : p.checks ? "Checks: " + p.checks : "No checks";
      const t = el("span", "lw-grow lw-ellipsis", p.title);
      t.title = p.repo + " #" + p.number;
      const act = p.kind === "review" ? "Review" : p.checks === "fail" ? "See checks" : "Open";
      const target = p.checks === "fail" && p.checksUrl ? p.checksUrl : p.url;
      r.append(dot, t, btn("lw-chip-btn", act, () => window.AkiData.open(target)));
      list.appendChild(r);
    }
    box.appendChild(list);
  };

  R.media = (box, o) => {
    let list = L.media();
    // o.host: only this site's media, and nothing at all when there is none.
    if (o.host) { list = list.filter((m) => m.host === o.host || String(m.host).endsWith("." + o.host)); if (!list.length) return; }
    if (!list.length) return box.appendChild(empty(L.live ? "Nothing is playing. Audio and video from any tab shows up here." : "Media from your tabs shows here in Aki."));
    for (const m of list.slice(0, o.limit || 3)) {
      const r = el("div", "lw-media" + (m.playing ? " lw-playing" : ""));
      const art = el("div", "lw-art");
      if (m.art) art.style.backgroundImage = "url(" + JSON.stringify(m.art) + ")";
      else if (m.icon) { const i = el("img", null, null, { alt: "" }); i.src = m.icon; art.appendChild(i); }
      const txt = el("div", "lw-grow");
      txt.append(el("div", "lw-ellipsis lw-strong", m.title), el("div", "lw-ellipsis lw-mute lw-small", [m.artist, m.host, m.playing ? "" : "paused"].filter(Boolean).join(" · ")));
      const p = L.progress(m);
      if (p != null) { const bar = el("div", "lw-bar"); const f = el("i"); f.style.width = (p * 100).toFixed(1) + "%"; bar.appendChild(f); txt.appendChild(bar); }
      const ctl = el("div", "lw-ctl");
      if (m.canPrev) ctl.appendChild(ibtn("prev", "Previous", () => L.mediaAct(m.id, "prev")));
      if (m.canToggle) { const t = ibtn(m.playing ? "pause" : "play", m.playing ? "Pause" : "Play", () => L.mediaAct(m.id, "toggle")); t.classList.add("lw-play"); ctl.appendChild(t); }
      if (m.canNext) ctl.appendChild(ibtn("next", "Next", () => L.mediaAct(m.id, "next")));
      ctl.appendChild(ibtn(m.muted ? "muted" : "vol", m.muted ? "Unmute" : "Mute", () => L.mute(m.id)));
      ctl.appendChild(btn("lw-chip-btn", "Go to tab", () => L.selectTab(m.id)));
      r.append(art, txt, ctl);
      box.appendChild(r);
    }
  };

  R.focus = (box, o) => {
    const f = L.focus, run = f.running(), cfg = f.get();
    const wrap = el("div", "lw-focus");
    const C = 2 * Math.PI * 42;
    const ring = el("div", "lw-ring");
    ring.innerHTML = '<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="42" class="lw-ring-bg"/><circle cx="48" cy="48" r="42" class="lw-ring-fg"/></svg>';
    const fg = ring.querySelector(".lw-ring-fg");
    fg.setAttribute("stroke-dasharray", C.toFixed(1));
    fg.setAttribute("stroke-dashoffset", (C * (1 - Math.min(1, Math.max(0, f.fraction())))).toFixed(1));
    ring.appendChild(el("b", null, f.label()));
    const side = el("div", "lw-focus-side");
    side.appendChild(el("div", "lw-mute lw-small", run ? "Focusing. Tabs outside this space are resting." : "Start to rest the tabs in your other spaces."));
    const mins = el("div", "lw-chips");
    for (const m of [15, 25, 50]) {
      const b = btn("lw-chip-btn" + (cfg.minutes === m ? " lw-on" : ""), m + "", () => f.setMinutes(m), { "aria-pressed": String(cfg.minutes === m) });
      if (run) b.disabled = true;
      mins.appendChild(b);
    }
    const ctl = el("div", "lw-chips");
    ctl.appendChild(btn("lw-btn lw-primary", run ? "Pause" : f.remaining() < cfg.minutes * 60 && f.remaining() > 0 ? "Resume" : "Start", () => {
      const n = f.toggle();
      if (n) L.ui.toast(n + (n === 1 ? " tab" : " tabs") + " resting until you're done");
    }));
    ctl.appendChild(btn("lw-btn", "Reset", () => f.reset()));
    if (!o.compact) side.appendChild(mins);
    side.appendChild(ctl);
    wrap.append(ring, side);
    box.appendChild(wrap);
  };

  R.weather = (box) => {
    const w = L.wx, data = w.data();
    if (!w.config()) return box.appendChild(empty("Add your city for the weather.", () => L.ui.connectWeather(), "Add city"));
    if (!data) return box.appendChild(empty(w.state === "error" ? w.error : "Loading weather…"));
    const r = el("button", "lw-weather", null, { type: "button", title: "Change city" });
    r.addEventListener("click", () => L.ui.connectWeather());
    r.append(el("b", null, data.temp + data.unit), el("span", "lw-strong", data.text), el("span", "lw-mute lw-small", data.name + " · H " + data.hi + "° L " + data.lo + "° · wind " + data.wind + " km/h"));
    box.appendChild(r);
  };

  R.note = (box, o) => {
    const t = el("textarea", "lw-note", null, { placeholder: "Scratch note, saved as you type", "aria-label": "Scratch note" });
    t.value = L.note.get();
    t.addEventListener("input", () => L.note.set(t.value));
    if (o.rows) t.rows = o.rows;
    box.appendChild(t);
    return { keep: t };
  };

  R.today = (box) => {
    const list = L.todo.list();
    const ul = el("div", "lw-list");
    list.forEach((it, i) => {
      const r = el("div", "lw-row lw-todo" + (it.done ? " lw-done" : ""));
      const c = el("input", null, null, { type: "checkbox", "aria-label": it.t });
      c.checked = it.done;
      c.addEventListener("change", () => L.todo.toggle(i));
      r.append(c, el("span", "lw-grow lw-ellipsis", it.t), btn("lw-x", "×", () => L.todo.remove(i), { "aria-label": "Remove" }));
      ul.appendChild(r);
    });
    box.appendChild(ul);
    const f = el("form", "lw-add");
    const inp = el("input", null, null, { placeholder: "Add something for today", "aria-label": "Add to today" });
    f.appendChild(inp);
    f.addEventListener("submit", (e) => { e.preventDefault(); L.todo.add(inp.value); inp.value = ""; });
    box.appendChild(f);
    return { keep: inp };
  };

  // Recent tabs in the active space (or all when no spaces).
  R.recent = (box, o) => {
    const spaces = L.spaces();
    const active = spaces.find((s) => s.active);
    let list = L.tabs().filter((t) => !active || !t.space || t.space === active.uuid);
    if (o.all) list = L.tabs();
    if (!list.length) return box.appendChild(empty(L.live ? "No other tabs open in this space." : "Your recent tabs show here in Aki."));
    const ul = el("div", "lw-list");
    for (const t of list.slice(0, o.limit || 4)) {
      const r = el("button", "lw-row lw-tab", null, { type: "button", title: t.title });
      const ic = el("span", "lw-fav");
      if (t.icon) { const i = el("img", null, null, { alt: "" }); i.src = t.icon; ic.appendChild(i); } else ic.textContent = (t.host || "?").charAt(0).toUpperCase();
      const tx = el("span", "lw-grow");
      tx.append(el("span", "lw-ellipsis lw-strong lw-block", t.title), el("span", "lw-ellipsis lw-mute lw-small lw-block", [t.host, t.resting ? "resting" : L.util.ago(t.lastAccessed)].join(" · ")));
      r.append(ic, tx);
      r.addEventListener("click", () => L.selectTab(t.id));
      ul.appendChild(r);
    }
    box.appendChild(ul);
  };

  R.inbox = (box) => {
    const mail = L.tabs().filter((t) => /mail\.google|outlook\.|proton\.me|mail\.yahoo|fastmail|hey\.com/.test(t.host));
    const total = mail.reduce((a, t) => a + (parseInt(L.util.countIn(t.title), 10) || 0), 0);
    if (!mail.length) return box.appendChild(empty("Open your mail in a tab and its unread count shows here.", () => window.AkiData.open("https://mail.google.com/"), "Open Gmail"));
    const r = el("button", "lw-big", null, { type: "button" });
    r.append(el("b", null, String(total)), el("span", "lw-mute", total === 1 ? "unread" : "unread"));
    r.addEventListener("click", () => L.selectTab(mail[0].id));
    box.appendChild(r);
    box.appendChild(el("div", "lw-mute lw-small lw-ellipsis", mail.map((t) => t.host).join(" · ")));
  };

  // Open tabs on one site (o.host), newest first. Click to switch, × to close.
  R.site = (box, o) => {
    const h = String(o.host || "").replace(/^www\./, "");
    const list = L.tabs().filter((t) => t.host === h || t.host.endsWith("." + h) || h.endsWith("." + t.host))
      .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
    if (!list.length) {
      if (o.quiet) return;
      box.appendChild(empty(L.live ? "Not open right now." : "Open tabs on " + h + " show here in Aki.", o.url ? () => window.AkiData.open(o.url) : null, "Open " + (o.name || h)));
      return;
    }
    const ul = el("div", "lw-list");
    for (const t of list.slice(0, o.limit || 5)) {
      const r = el("div", "lw-row lw-tab");
      const b = el("button", "lw-grow lw-plain", null, { type: "button", title: t.title });
      b.append(el("span", "lw-ellipsis lw-strong lw-block", t.title), el("span", "lw-ellipsis lw-mute lw-small lw-block",
        [t.spaceName, t.playing ? "playing" : t.resting ? "resting" : L.util.ago(t.lastAccessed)].filter(Boolean).join(" · ")));
      b.addEventListener("click", () => L.selectTab(t.id));
      r.append(b, btn("lw-x", "×", () => L.closeTab(t.id), { "aria-label": "Close " + t.title, title: "Close tab" }));
      ul.appendChild(r);
    }
    box.appendChild(ul);
    if (list.length > (o.limit || 5)) box.appendChild(el("div", "lw-mute lw-small", "+" + (list.length - (o.limit || 5)) + " more"));
  };

  R.rest = (box) => {
    const st = L.stats();
    const resting = L.tabs().filter((t) => t.resting).length;
    const r = el("div", "lw-big");
    r.append(el("b", null, String(resting)), el("span", "lw-mute", resting === 1 ? "tab resting" : "tabs resting"));
    box.appendChild(r);
    box.appendChild(el("div", "lw-mute lw-small", (st.sample ? "" : st.memoryRested + " freed today · " + st.trackersBlocked + " trackers blocked")));
  };

  // A quick tab's face: its site icon, or its letter until the icon loads.
  function face(q, cls) {
    const s = el("span", cls || "lw-face");
    const letter = el("span", "lw-face-letter", q.letter);
    if (q.c2) letter.style.color = q.c2; // each site keeps its own colour
    s.appendChild(letter);
    if (q.icon && window.AkiLive.hasIcon(q.url)) {
      const img = el("img", null, null, { alt: "" });
      img.addEventListener("load", () => letter.remove());
      img.addEventListener("error", () => img.remove());
      img.src = q.icon;
      s.appendChild(img);
    }
    return s;
  }

  // Mount a widget: renders now and on every change; keeps focus in inputs.
  // A press in progress: a rebuild between mousedown and mouseup would eat
  // the click (media and focus widgets re-render every second).
  let pressIn = null;
  const pending = new Set();
  document.addEventListener("pointerdown", (e) => { pressIn = e.target; }, true);
  document.addEventListener("pointerup", () => {
    setTimeout(() => { pressIn = null; const p = [...pending]; pending.clear(); p.forEach((f) => f()); }, 0);
  }, true);

  function mount(box, kind, opts) {
    const o = opts || {};
    let kept = null;
    const draw = () => {
      // Don't rebuild under the user's cursor while they type or click.
      if (kept && document.activeElement === kept) return;
      if (pressIn && box.contains(pressIn)) { pending.add(draw); return; }
      box.textContent = "";
      box.classList.add("lw", "lw-k-" + kind);
      const r = R[kind](box, o);
      kept = r && r.keep ? r.keep : null;
    };
    draw();
    return L.onChange(draw);
  }

  window.AkiWidgets = { mount, el, btn, ibtn, heat, face, kinds: Object.keys(R) };
})();
