/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Shared data layer for the Aki start-page themes.
 *
 * Every theme reads from window.AkiData. Where the browser has exposed real
 * values (via window.__akiNewtab, set by the chrome newtab actor on a build —
 * see docs/aki-features.md), we use them; otherwise each getter returns clearly
 * LABELLED sample data so the design still reads in a plain browser/preview.
 *
 * live.sample === true means "this is placeholder, not your real data".
 */
// On a build the start page is a chrome:// page with the system principal,
// where every localStorage call throws NS_ERROR_NOT_AVAILABLE. The themes
// keep quick tabs, notes and the focus timer in localStorage, so nothing was
// saved and the widgets looked like placeholders. Give these pages a
// localStorage backed by prefs (aki.newtab.store.*); a pref observer replays
// the "storage" event so every open start page stays in sync. Keys ending in
// ".cache" stay in memory: too big for prefs and re-derived anyway.
(function akiStorageShim() {
  try { window.localStorage.getItem("aki"); return; } catch (e) {}
  const S = window.Services;
  if (!S || !S.prefs) return;
  const P = "aki.newtab.store.";
  const mem = new Map();
  const isCache = (k) => /\.cache$/.test(k);
  const keys = () => S.prefs.getChildList(P).map((n) => n.slice(P.length)).concat([...mem.keys()]);
  const store = {
    getItem(k) {
      k = String(k);
      if (isCache(k)) return mem.has(k) ? mem.get(k) : null;
      return S.prefs.getStringPref(P + k, null);
    },
    setItem(k, v) {
      k = String(k);
      if (isCache(k)) mem.set(k, String(v));
      else S.prefs.setStringPref(P + k, String(v));
    },
    removeItem(k) {
      k = String(k);
      if (isCache(k)) mem.delete(k);
      else S.prefs.clearUserPref(P + k);
    },
    clear() { mem.clear(); S.prefs.getChildList(P).forEach((n) => S.prefs.clearUserPref(n)); },
    key(i) { return keys()[i] ?? null; },
    get length() { return keys().length; },
  };
  Object.defineProperty(window, "localStorage", { value: store, configurable: true });
  const obs = {
    observe(_s, _t, name) {
      try { window.dispatchEvent(new StorageEvent("storage", { key: name.slice(P.length) })); } catch (e) {}
    },
  };
  S.prefs.addObserver(P, obs);
  window.addEventListener("unload", () => S.prefs.removeObserver(P, obs));
})();

(function () {
  // Themes run in an iframe inside aki-newtab.html; the shell owns the bridge,
  // so look on this window first, then on the parent (same origin).
  function lookup(name) {
    try {
      if (window[name] && typeof window[name] === "object") return window[name];
      if (window.parent && window.parent !== window && window.parent[name] && typeof window.parent[name] === "object") {
        return window.parent[name];
      }
    } catch (e) {}
    return null;
  }
  // Looked up on every read: the bridge rebuilds its object when the page
  // becomes visible again, so a cached reference would go stale.
  let bridge = lookup("__akiNewtab");
  let statsSource = lookup("AkiStats");
  function refresh() {
    bridge = lookup("__akiNewtab");
    statsSource = lookup("AkiStats");
  }
  function act(name, ...args) {
    refresh();
    const fn = bridge && bridge.actions && bridge.actions[name];
    if (typeof fn !== "function") return false;
    try {
      Promise.resolve(fn(...args)).catch((e) => console.error("aki-newtab:", name, e));
    } catch (e) {
      console.error("aki-newtab:", name, e);
    }
    return true;
  }

  function sampleSpaces() {
    return [
      { name: "Work", meta: "6 TABS", last: "Sprint board, 2 min ago", c: "linear-gradient(135deg,#ff9e7a,#ff7eb0)",
        tabs: ["Sprint board", "Team inbox", "Q1 plan", "Analytics"] },
      { name: "Study", meta: "9 TABS", last: "Rust book, chapter 8", c: "linear-gradient(135deg,#8d7bff,#59d0ff)",
        tabs: ["Rust book", "Lecture notes", "Flashcards", "Past papers"] },
      { name: "Personal", meta: "4 TABS", last: "Goa trip, 3 tabs", c: "linear-gradient(135deg,#ff7eb0,#8d7bff)",
        tabs: ["Goa trip", "Recipes", "Photos", "Budget"] },
      { name: "Saved", meta: "5 ITEMS", last: "The slow web is back", c: "linear-gradient(135deg,#59d0ff,#9ef0d0)" },
      { name: "Music", meta: "PLAYING", last: "Lo-fi mornings", c: "linear-gradient(135deg,#ffd27a,#ff9e7a)" },
      { name: "Shop", meta: "2 DEALS", last: "Headphones dropped", c: "linear-gradient(135deg,#c0c4d8,#8d7bff)" },
    ];
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  // A friendly site name from a URL (or a bare host). Drops www and the public
  // suffix, special-cases well-known brands, else capitalises. Replaces the old
  // host.split(".")[0] mangling that turned "en.wikipedia.org" into "En" and
  // "bbc.com" into "Bbc".
  const SITE_NAMES = {
    github: "GitHub", gitlab: "GitLab", youtube: "YouTube", bbc: "BBC",
    stackoverflow: "Stack Overflow", linkedin: "LinkedIn", npmjs: "npm",
    wikipedia: "Wikipedia", mdn: "MDN", whatsapp: "WhatsApp", figma: "Figma",
    openai: "OpenAI", duckduckgo: "DuckDuckGo", reddit: "Reddit",
  };
  // Two-part public suffixes, so "example.co.uk" -> "Example", not "Co".
  const COMPOUND_TLD = new Set([
    "co.uk", "ac.uk", "gov.uk", "org.uk", "co.in", "co.jp", "com.au", "com.br", "co.nz",
  ]);
  function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function siteName(url) {
    let h;
    try { h = new URL(/^[a-z]+:\/\//i.test(url) ? url : "https://" + url).hostname; }
    catch (e) { return cap(String(url || "")); }
    h = h.replace(/^www\./, "");
    const labels = h.split(".");
    if (labels.length <= 1) return cap(labels[0] || h);
    const tld = COMPOUND_TLD.has(labels.slice(-2).join(".")) ? 2 : 1;
    const base = labels[labels.length - 1 - tld] || labels[0];
    return SITE_NAMES[base.toLowerCase()] || cap(base);
  }

  // Does the browser have a real favicon for this site? page-icon: serves a
  // generic globe for sites you haven't visited, which made every quick tab
  // look the same; until Places has a real icon we keep the coloured letter.
  // Cached per origin; `onFound` runs once an icon turns up so the caller can
  // re-render. Misses are re-checked when the page is shown again.
  const iconKnown = new Map();
  document.addEventListener("visibilitychange", () => {
    for (const [k, v] of iconKnown) if (!v) iconKnown.delete(k);
  });
  function hasIcon(url, onFound) {
    let origin;
    try { origin = new URL(url).origin + "/"; } catch (e) { return false; }
    if (iconKnown.get(origin) === true) return true;
    if (!iconKnown.has(origin) && window.ChromeUtils && window.Services) {
      iconKnown.set(origin, false);
      try {
        const { PlacesUtils } = ChromeUtils.importESModule("resource://gre/modules/PlacesUtils.sys.mjs");
        PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(origin))
          .then((f) => { if (f) { iconKnown.set(origin, true); if (onFound) onFound(); } })
          .catch(() => iconKnown.delete(origin));
      } catch (e) { iconKnown.delete(origin); }
    }
    return false;
  }

  const AkiData = {
    hasIcon,
    siteName,
    reducedMotion:
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,

    /** True on a build, where the start page can act on the browser. */
    get live() {
      refresh();
      return !!(bridge && bridge.actions);
    },

    /**
     * True when this start page is in a private window. Themes use it to keep
     * profile-wide localStorage (saved quick tabs, scratch note) off a private
     * window, which chrome:// localStorage would otherwise expose. Fail safe:
     * treat an unknown bridge as private so data is never surfaced by mistake.
     */
    get private() {
      refresh();
      return bridge ? !!bridge.private : true;
    },

    /** Switch to a space (live only). */
    switchSpace(space) {
      return !!(space && !space.sample && space.uuid && act("switchSpace", space.uuid));
    },

    /** Jump to an open tab by the id the bridge gave it (live only). */
    selectTab(id) {
      return !!(id && act("selectTab", id));
    },

    /** Open a web address in this tab. */
    open(url) {
      if (act("open", url)) return;
      try { window.top.location.href = url; } catch (e) { window.location.href = url; }
    },

    /** Search with the browser's default engine; returns false off-build. */
    search(q) {
      return act("search", q);
    },

    /** Most-visited sites (live, arrives a moment after load). */
    tiles() {
      refresh();
      return (bridge && Array.isArray(bridge.tiles) && bridge.tiles) || [];
    },

    /** Call fn whenever live data changes (tiles loaded, page shown again). */
    onUpdate(fn) {
      window.addEventListener("aki-newtab-data", () => { refresh(); fn(); });
    },

    /** Make an element switch to `space` on click / Enter (no-op off-build). */
    bindSpace(el, space) {
      if (!el || !space || space.sample || !space.uuid) return;
      el.style.cursor = "pointer";
      if (!el.hasAttribute("tabindex") && el.tagName !== "BUTTON" && el.tagName !== "A") {
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
      }
      el.title = "Switch to " + space.name;
      el.addEventListener("click", () => AkiData.switchSpace(space));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && el.tagName !== "BUTTON") AkiData.switchSpace(space);
      });
    },

    /** Spaces/workspaces. Live when the bridge provides them. */
    spaces() {
      refresh();
      if (bridge && Array.isArray(bridge.spaces) && bridge.spaces.length) {
        return bridge.spaces.map((s, i) => ({ sample: false, ...s }));
      }
      return sampleSpaces().map((s) => ({ ...s, sample: true }));
    },

    /** Privacy + memory stats. Live reads window.AkiStats (Sleep Saver). */
    stats() {
      refresh();
      const st = (statsSource && statsSource.summary && statsSource.summary()) || null;
      if (st) {
        return {
          sample: false,
          trackersBlocked: st.trackersBlocked ?? 0,
          tabsRested: st.tabsRestedToday ?? 0,
        };
      }
      return { sample: true, trackersBlocked: 142, tabsRested: 8 };
    },

    /** Clock parts for the current time (always live). */
    clock() {
      const d = new Date();
      const h = d.getHours();
      return {
        hhmm: pad(h) + ":" + pad(d.getMinutes()),
        h,
        greeting: h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening",
        // "FRI 04 DEC", built from parts so every locale gets the same shape.
        dateLine: [
          d.toLocaleDateString(undefined, { weekday: "short" }),
          pad(d.getDate()),
          d.toLocaleDateString(undefined, { month: "short" }),
        ].join(" ").replace(/[.,]/g, "").toUpperCase(),
      };
    },

    /** "Keep reading" item. Live when the bridge provides one. */
    reading() {
      refresh();
      if (bridge && bridge.reading) return { sample: false, ...bridge.reading };
      // On a build with no tab to pick up, say so instead of a made-up item.
      if (AkiData.live) return { sample: false, title: "Nothing to pick up yet", left: "Your last tab shows here" };
      return { sample: true, title: "The slow web is back", left: "8 min left", progress: 0.62 };
    },

    /** Media playing in any tab. Live when the bridge provides it. */
    playing() {
      if (bridge && bridge.playing) return { sample: false, ...bridge.playing };
      if (AkiData.live) return { sample: false, title: "Nothing playing", from: "Audio from any tab shows here" };
      return { sample: true, title: "Lo-fi mornings", from: "from Music space" };
    },
  };

  window.AkiData = AkiData;

  // Plain links to web pages: on a build the start page is a privileged page
  // that can't always navigate itself, so route a normal left click through
  // AkiData.open (which loads via the browser). Modified clicks (new tab,
  // new window) keep the browser's own handling.
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || !/^https?:\/\//i.test(a.href)) return;
    e.preventDefault();
    AkiData.open(a.href);
  });
})();
