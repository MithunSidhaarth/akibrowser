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
 *  - GitHub: public REST API for the username you enter (activity graph from
 *    public events, open PRs, review requests, check status, stars). With an
 *    optional token it uses GraphQL for the exact contribution calendar.
 *    Cached 15 min. Nothing is fetched until you connect.
 *  - Weather: Open-Meteo (no account, no key) for the city you enter.
 *  - Focus timer, note, today list: stored locally, shared by all designs and
 *    every open start page.
 */
(function () {
  const d = window.AkiData;
  const LS = {
    get(k, f) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? f; } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const K = {
    quick: "aki.launchpad.shortcuts",
    note: "aki.launchpad.note",
    todo: "aki.live.today",
    focus: "aki.live.focus",
    gh: "aki.live.github",
    ghCache: "aki.live.github.cache",
    wx: "aki.live.weather",
    wxCache: "aki.live.weather.cache",
  };

  // ------------------------------------------------------------ change bus
  const subs = new Set();
  let queued = false;
  function emit() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } } });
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
  const DEFAULTS = [
    { url: "https://mail.google.com/", name: "Mail" },
    { url: "https://calendar.google.com/", name: "Calendar" },
    { url: "https://github.com/", name: "GitHub" },
    { url: "https://www.youtube.com/", name: "YouTube" },
    { url: "https://web.whatsapp.com/", name: "WhatsApp" },
    { url: "https://chatgpt.com/", name: "Chat" },
  ];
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
          icon: AkiLive.live ? "page-icon:" + new URL(s.url).origin + "/" : "",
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
        quick.list().map((q) => [q.url, q.name, q.badge, q.openTab ? q.openTab.id : 0, q.playing])]);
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
  // One clock for every design: re-render each second while focus runs, and
  // once when it ends (finished timers go back to full length).
  setInterval(() => {
    const f = focus.get();
    if (f.endAt) {
      if (f.endAt <= Date.now()) { LS.set(K.focus, { minutes: f.minutes, endAt: 0, left: 0 }); AkiLive.ui.toast("Focus done. Nice work."); }
      emit();
    } else if (media().some((m) => m.playing && m.duration)) {
      emit();
    }
  }, 1000);

  // ------------------------------------------------------------ note & todo
  const note = { get() { return LS.get(K.note, ""); }, set(v) { LS.set(K.note, String(v)); } };
  const todo = {
    list() { return LS.get(K.todo, []); },
    add(t) { t = String(t || "").trim(); if (!t) return; const l = todo.list(); l.push({ t, done: false }); LS.set(K.todo, l); emit(); },
    toggle(i) { const l = todo.list(); if (l[i]) { l[i].done = !l[i].done; LS.set(K.todo, l); emit(); } },
    remove(i) { const l = todo.list(); l.splice(i, 1); LS.set(K.todo, l); emit(); },
  };

  // ----------------------------------------------------------------- GitHub
  const gh = {
    state: "off", // off | loading | ok | error
    error: "",
    config() { return LS.get(K.gh, null); },
    data() { const c = LS.get(K.ghCache, null); const cfg = gh.config(); return c && cfg && c.user === cfg.user ? c : null; },
    async connect(user, token) {
      user = String(user || "").trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/\/.*$/, "");
      if (!/^[A-Za-z0-9-]{1,39}$/.test(user)) throw new Error("That isn't a GitHub username.");
      LS.set(K.gh, { user, token: String(token || "").trim() });
      localStorage.removeItem(K.ghCache);
      return gh.load(true);
    },
    disconnect() { localStorage.removeItem(K.gh); localStorage.removeItem(K.ghCache); gh.state = "off"; emit(); },
    async load(force) {
      const cfg = gh.config();
      if (!cfg) { gh.state = "off"; return null; }
      const cached = gh.data();
      if (cached && !force && Date.now() - cached.at < 15 * 60 * 1000) { gh.state = "ok"; return cached; }
      if (gh._p) return gh._p;
      gh.state = "loading"; emit();
      gh._p = (async () => {
        try {
          const out = await fetchGitHub(cfg);
          LS.set(K.ghCache, out);
          gh.state = "ok"; gh.error = "";
          return out;
        } catch (e) {
          gh.state = cached ? "ok" : "error";
          gh.error = e.message || String(e);
          return cached;
        } finally { gh._p = null; emit(); }
      })();
      return gh._p;
    },
  };
  async function ghFetch(cfg, path, opts) {
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (cfg.token) headers.Authorization = "Bearer " + cfg.token;
    const r = await fetch("https://api.github.com" + path, { ...(opts || {}), headers: { ...headers, ...((opts && opts.headers) || {}) }, credentials: "omit", cache: "no-store" });
    if (r.status === 404) throw new Error("GitHub user not found.");
    if (r.status === 401) throw new Error("GitHub token was refused.");
    if (r.status === 403 || r.status === 429) throw new Error("GitHub rate limit reached. Add a token or try again later.");
    if (!r.ok) throw new Error("GitHub said " + r.status + ".");
    return r.json();
  }
  function dayKey(t) { const x = new Date(t); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
  async function fetchGitHub(cfg) {
    const u = encodeURIComponent(cfg.user);
    const [profile, repos, mine, reviews] = await Promise.all([
      ghFetch(cfg, "/users/" + u),
      ghFetch(cfg, "/users/" + u + "/repos?per_page=100&sort=pushed"),
      ghFetch(cfg, "/search/issues?per_page=6&q=" + encodeURIComponent("is:open is:pr author:" + cfg.user)),
      ghFetch(cfg, "/search/issues?per_page=6&q=" + encodeURIComponent("is:open is:pr review-requested:" + cfg.user)),
    ]);
    // Activity: exact contribution calendar with a token, else public events.
    const days = {};
    let source = "public activity, last 90 days";
    if (cfg.token) {
      try {
        const q = "query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}";
        const g = await ghFetch(cfg, "/graphql", { method: "POST", body: JSON.stringify({ query: q, variables: { l: cfg.user } }) });
        const weeks = g.data.user.contributionsCollection.contributionCalendar.weeks;
        for (const w of weeks) for (const dd of w.contributionDays) days[dd.date] = dd.contributionCount;
        source = "contributions, last year";
      } catch (e) { /* fall back to events */ }
    }
    if (!Object.keys(days).length) {
      for (let page = 1; page <= 3; page++) {
        const ev = await ghFetch(cfg, "/users/" + u + "/events/public?per_page=100&page=" + page);
        for (const e of ev) { const k = dayKey(e.created_at); days[k] = (days[k] || 0) + 1; }
        if (ev.length < 100) break;
      }
    }
    // Last 26 weeks, oldest first, ending today.
    const cal = [];
    const today = new Date(); today.setHours(12, 0, 0, 0);
    for (let i = 26 * 7 - 1; i >= 0; i--) { const t = new Date(today); t.setDate(t.getDate() - i); const k = dayKey(t); cal.push({ date: k, n: days[k] || 0 }); }
    let streak = 0;
    for (let i = cal.length - 1; i >= 0; i--) { if (cal[i].n > 0) streak++; else if (i === cal.length - 1) continue; else break; }
    const week = cal.slice(-7).reduce((a, x) => a + x.n, 0);
    const stars = (Array.isArray(repos) ? repos : []).reduce((a, r) => a + (r.stargazers_count || 0), 0);
    const pr = (it) => ({ title: it.title, url: it.html_url, repo: (it.repository_url || "").split("/repos/")[1] || "", number: it.number, api: it.pull_request && it.pull_request.url, checks: null });
    const prs = (mine.items || []).map(pr);
    // Check status for the three newest PRs.
    await Promise.all(prs.slice(0, 3).map(async (p) => {
      try {
        const pull = await ghFetch(cfg, p.api.replace("https://api.github.com", ""));
        const runs = await ghFetch(cfg, "/repos/" + p.repo + "/commits/" + pull.head.sha + "/check-runs?per_page=50");
        const list = runs.check_runs || [];
        if (!list.length) return;
        if (list.some((r) => r.status !== "completed")) p.checks = "running";
        else if (list.some((r) => ["failure", "timed_out", "cancelled", "action_required"].includes(r.conclusion))) p.checks = "fail";
        else p.checks = "pass";
        p.checksUrl = p.url + "/checks";
      } catch (e) {}
    }));
    return {
      at: Date.now(), user: cfg.user, name: profile.name || profile.login, avatar: profile.avatar_url,
      followers: profile.followers, publicRepos: profile.public_repos, stars,
      topRepos: (Array.isArray(repos) ? repos : []).slice(0, 4).map((r) => ({ name: r.name, url: r.html_url, stars: r.stargazers_count, pushed: r.pushed_at })),
      cal, source, streak, week,
      prs, reviews: (reviews.items || []).map(pr),
      openPrs: mine.total_count || 0, reviewCount: reviews.total_count || 0,
      failing: prs.filter((p) => p.checks === "fail").length,
    };
  }

  // ---------------------------------------------------------------- weather
  const WMO = { 0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Cloudy", 45: "Fog", 48: "Fog", 51: "Drizzle", 53: "Drizzle", 55: "Drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm", 96: "Thunderstorm, hail", 99: "Thunderstorm, hail" };
  const wx = {
    state: "off", error: "",
    config() { return LS.get(K.wx, null); },
    data() { const c = LS.get(K.wxCache, null); const cfg = wx.config(); return c && cfg && c.name === cfg.name ? c : null; },
    async connect(city) {
      city = String(city || "").trim();
      if (!city) throw new Error("Type a city.");
      const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&name=" + encodeURIComponent(city), { credentials: "omit" });
      const g = await r.json();
      const p = g.results && g.results[0];
      if (!p) throw new Error("Couldn't find that city.");
      LS.set(K.wx, { name: p.name + (p.country_code ? ", " + p.country_code : ""), lat: p.latitude, lon: p.longitude });
      localStorage.removeItem(K.wxCache);
      return wx.load(true);
    },
    disconnect() { localStorage.removeItem(K.wx); localStorage.removeItem(K.wxCache); wx.state = "off"; emit(); },
    async load(force) {
      const cfg = wx.config();
      if (!cfg) { wx.state = "off"; return null; }
      const c = wx.data();
      if (c && !force && Date.now() - c.at < 30 * 60 * 1000) { wx.state = "ok"; return c; }
      wx.state = "loading"; emit();
      try {
        const url = "https://api.open-meteo.com/v1/forecast?latitude=" + cfg.lat + "&longitude=" + cfg.lon +
          "&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1";
        const j = await (await fetch(url, { credentials: "omit" })).json();
        const out = { at: Date.now(), name: cfg.name, temp: Math.round(j.current.temperature_2m), unit: j.current_units.temperature_2m, code: j.current.weather_code,
          text: WMO[j.current.weather_code] || "", wind: Math.round(j.current.wind_speed_10m), hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]) };
        LS.set(K.wxCache, out); wx.state = "ok"; wx.error = "";
        return out;
      } catch (e) { wx.state = c ? "ok" : "error"; wx.error = "Weather is unavailable right now."; return c; }
      finally { emit(); }
    },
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
    async connectGitHub() {
      const cfg = gh.config() || {};
      const v = await ui.dialog({
        title: "Connect GitHub",
        text: "Shows your activity, pull requests, reviews and checks. A token is optional (it adds the exact contribution graph and private repos) and stays on this computer.",
        submit: "Connect",
        fields: [{ id: "user", label: "Username", placeholder: "octocat", value: cfg.user || "" }, { id: "token", label: "Token (optional)", placeholder: "github_pat_…", value: cfg.token || "", type: "password" }],
        validate: async (v) => { await gh.connect(v.user, v.token); if (gh.state === "error") return gh.error; return ""; },
      });
      return !!v;
    },
    async connectWeather() {
      const cfg = wx.config() || {};
      const v = await ui.dialog({
        title: "Weather", text: "From Open-Meteo. No account needed.", submit: "Show",
        fields: [{ id: "city", label: "City", placeholder: "Chennai", value: cfg.name || "" }],
        validate: async (v) => { await wx.connect(v.city); return ""; },
      });
      return !!v;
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

  // Does the browser have a real favicon for this site? page-icon: serves a
  // generic globe for sites you haven't visited, which made every quick tab
  // look the same; for those we keep the coloured letter instead. The answer
  // is cached per origin, and a re-check after a visit flips it to the icon.
  const iconKnown = new Map();
  function hasIcon(url) {
    let origin;
    try { origin = new URL(url).origin + "/"; } catch (e) { return false; }
    if (iconKnown.get(origin) === true) return true;
    if (!iconKnown.has(origin) && window.ChromeUtils) {
      iconKnown.set(origin, false);
      try {
        const { PlacesUtils } = ChromeUtils.importESModule("resource://gre/modules/PlacesUtils.sys.mjs");
        PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(origin))
          .then((f) => { if (f) { iconKnown.set(origin, true); emit(); } })
          .catch(() => iconKnown.delete(origin));
      } catch (e) { iconKnown.delete(origin); }
    }
    return false;
  }

  const AkiLive = {
    get live() { return d.live; },
    hasIcon,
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
    focus, note, todo, gh, wx, ui, go, matches, wireTile, wireBar, wireKeys,
    toggleEdit() { document.body.classList.toggle("lv-edit"); emit(); return document.body.classList.contains("lv-edit"); },
    util: { host, ago, mmss, normalizeUrl, countIn, pairFor },
  };
  window.AkiLive = AkiLive;

  // Background loads for connected services.
  if (gh.config()) gh.load(false);
  if (wx.config()) wx.load(false);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    for (const [k, v] of iconKnown) if (!v) iconKnown.delete(k);
    if (gh.config()) gh.load(false);
    if (wx.config()) wx.load(false);
    emit();
  });
})();
