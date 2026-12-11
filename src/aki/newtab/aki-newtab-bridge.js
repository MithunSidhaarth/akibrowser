/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Live-data bridge for the Aki start page. Loaded by aki-newtab.html before it
 * picks a theme.
 *
 * On an Aki build the start page is served from chrome://browser/content/,
 * which runs privileged in the parent process, so `Services` is available.
 * We use that to:
 *   1. set <html aki-newtab-theme> from the aki.newtab.theme pref (and reload
 *      the theme live when the pref changes, e.g. from the Settings picker);
 *   2. publish window.__akiNewtab (spaces, reading, playing, tiles, dev) and
 *      window.AkiStats (trackers, memory rested) for the themes, which read
 *      them from their parent via aki-start-data.js;
 *   3. publish window.__akiNewtab.actions so themes can act on the browser:
 *      switch space, jump back to a tab, open a site, search with the user's
 *      default engine. Data is rebuilt when the page becomes visible again and
 *      themes are told through an "aki-newtab-data" event.
 *
 * In a plain browser/preview `Services` is undefined and this file does
 * nothing, so the themes fall back to their labelled sample data.
 *
 * STATUS: written against the Zen/Firefox APIs in this tree; needs a build to
 * verify (see CLAUDE.md §6).
 */
(function () {
  if (typeof Services === "undefined") return;

  const THEME_PREF = "aki.newtab.theme";

  function rgb(c) {
    if (typeof c === "string") return c;
    if (Array.isArray(c) && c.length >= 3) return "rgb(" + c.slice(0, 3).join(",") + ")";
    return null;
  }

  function spaceGradient(ws, i) {
    const fallback = [
      "linear-gradient(135deg,#ff9e7a,#ff7eb0)",
      "linear-gradient(135deg,#8d7bff,#59d0ff)",
      "linear-gradient(135deg,#ff7eb0,#8d7bff)",
      "linear-gradient(135deg,#59d0ff,#9ef0d0)",
      "linear-gradient(135deg,#ffd27a,#ff9e7a)",
      "linear-gradient(135deg,#c0c4d8,#8d7bff)",
    ];
    const cols = ((ws.theme && ws.theme.gradientColors) || []).map((g) => rgb(g && g.c)).filter(Boolean);
    if (cols.length >= 2) return "linear-gradient(135deg," + cols.slice(0, 3).join(",") + ")";
    if (cols.length === 1) return cols[0];
    return fallback[i % fallback.length];
  }

  const START_URL = "chrome://browser/content/aki-newtab/aki-newtab.html";

  // Tabs are handed to themes as small ids, never as objects.
  const tabIds = new WeakMap();
  const tabsById = new Map();
  let nextTabId = 1;
  function idFor(tab) {
    let id = tabIds.get(tab);
    if (!id) {
      id = nextTabId++;
      tabIds.set(tab, id);
    }
    tabsById.set(id, tab);
    return id;
  }

  function isRealTab(t) {
    if (!t || t.closing || t.hasAttribute("zen-empty-tab")) return false;
    const spec = t.linkedBrowser && t.linkedBrowser.currentURI && t.linkedBrowser.currentURI.spec;
    return !!spec && !spec.startsWith(START_URL) && spec !== "about:blank" && spec !== "about:newtab";
  }

  function readSpaces(win) {
    const ws = win && win.gZenWorkspaces;
    if (!ws || typeof ws.getWorkspaces !== "function") return null;
    const tabs = (win.gBrowser && win.gBrowser.tabs) || [];
    return ws.getWorkspaces().map((space, i) => {
      const own = tabs.filter((t) => t.getAttribute("zen-workspace-id") === space.uuid && isRealTab(t));
      // Most recently used tab in this space.
      const byRecent = own.slice().sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
      const last = byRecent[0];
      return {
        name: space.name || "Space " + (i + 1),
        meta: own.length + (own.length === 1 ? " TAB" : " TABS"),
        last: last ? last.label : "",
        tabs: byRecent.slice(0, 4).map((t) => t.label),
        tabIds: byRecent.slice(0, 4).map(idFor),
        c: spaceGradient(space, i),
        uuid: space.uuid,
        active: space.uuid === ws.activeWorkspace,
      };
    });
  }

  // "Continue": the most recently used real tab other than this one.
  function readContinue(win) {
    const tabs = ((win && win.gBrowser && win.gBrowser.tabs) || []).filter(isRealTab);
    const t = tabs.filter((x) => !x.selected).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
    if (!t) return null;
    let host = "";
    try { host = t.linkedBrowser.currentURI.host.replace(/^www\./, ""); } catch (e) {}
    let spaceName = "";
    try {
      const sp = win.gZenWorkspaces.getWorkspaces().find((w) => w.uuid === t.getAttribute("zen-workspace-id"));
      spaceName = sp ? sp.name : "";
    } catch (e) {}
    const mins = Math.max(1, Math.round((Date.now() - (t.lastAccessed || Date.now())) / 60000));
    const ago = mins < 60 ? mins + " min ago" : Math.round(mins / 60) + " h ago";
    return {
      title: t.label,
      left: [host, spaceName, ago].filter(Boolean).join(" · "),
      tabId: idFor(t),
      progress: null,
    };
  }

  // Most-visited sites from history, one per host, with favicons.
  async function readTiles() {
    const { PlacesUtils } = ChromeUtils.importESModule("resource://gre/modules/PlacesUtils.sys.mjs");
    const db = await PlacesUtils.promiseDBConnection();
    // Places refuses literal LIKE patterns ("Please enter a LIKE clause with
    // bindings"), which left every top-site tile empty; bind them instead.
    const rows = await db.execute(
      "SELECT url, title FROM moz_places WHERE hidden = 0 AND frecency > 0 " +
        "AND (url LIKE :https OR url LIKE :http) ORDER BY frecency DESC LIMIT 60",
      { https: "https://%", http: "http://%" }
    );
    const seen = new Set();
    const out = [];
    for (const row of rows) {
      const url = row.getResultByName("url");
      let host;
      try { host = new URL(url).host.replace(/^www\./, ""); } catch (e) { continue; }
      if (seen.has(host)) continue;
      seen.add(host);
      const origin = new URL(url).origin;
      out.push({ url: origin + "/", title: host, icon: "page-icon:" + origin + "/" });
      if (out.length >= 8) break;
    }
    return out;
  }

  function mostRecentWindow() {
    return Services.wm.getMostRecentWindow("navigator:browser");
  }

  // The <browser> showing this start page. This page runs in the parent
  // process, so a plain `location.href = "https://..."` from it can be
  // refused (a privileged page may not load web content into itself), which
  // made search and quick tabs do nothing on a build. Load through the
  // browser window instead, like the address bar does.
  function hostBrowser() {
    try {
      return window.docShell && window.docShell.chromeEventHandler;
    } catch (e) {
      return null;
    }
  }

  function navigate(url, postData) {
    const browser = hostBrowser();
    const win = (browser && browser.ownerGlobal) || mostRecentWindow();
    try {
      if (win && typeof win.openTrustedLinkIn === "function") {
        const params = { postData: postData || null };
        if (browser && browser.localName === "browser") params.targetBrowser = browser;
        win.openTrustedLinkIn(url, "current", params);
        return;
      }
    } catch (e) {
      console.error("aki-newtab: navigate", e);
    }
    window.top.location.href = url;
  }

  const actions = {
    async switchSpace(uuid) {
      const win = mostRecentWindow();
      if (!win || !win.gZenWorkspaces || !uuid) return;
      await win.gZenWorkspaces.changeWorkspaceWithID(uuid);
    },
    async selectTab(id) {
      const win = mostRecentWindow();
      const tab = tabsById.get(id);
      if (!win || !tab || tab.closing || !tab.isConnected) return;
      const spaceId = tab.getAttribute("zen-workspace-id");
      if (spaceId && win.gZenWorkspaces && spaceId !== win.gZenWorkspaces.activeWorkspace) {
        await win.gZenWorkspaces.changeWorkspaceWithID(spaceId);
      }
      win.gBrowser.selectedTab = tab;
    },
    open(url) {
      if (!/^https?:\/\//i.test(String(url))) return;
      navigate(String(url));
    },
    // Media and tabs (used by the Launchpad designs' live widgets).
    muteTab(id) {
      const tab = tabsById.get(id);
      if (tab && tab.isConnected && !tab.closing) tab.toggleMuteAudio();
    },
    media(id, what) {
      const tab = tabsById.get(id);
      const c = tab && controllerOf(tab);
      if (!c) return;
      const keys = c.supportedKeys || [];
      if (what === "toggle") {
        if (c.isPlaying) c.pause("user");
        else c.play();
      } else if (what === "next" && keys.includes("nexttrack")) {
        c.nextTrack();
      } else if (what === "prev" && keys.includes("previoustrack")) {
        c.prevTrack();
      }
    },
    closeTab(id) {
      const win = mostRecentWindow();
      const tab = tabsById.get(id);
      if (win && tab && tab.isConnected && !tab.closing) win.gBrowser.removeTab(tab);
    },
    // Focus mode: put every tab outside the active space to sleep (frees
    // memory, the tabs stay in place and reload when selected). Returns how
    // many tabs were rested.
    restOtherSpaces() {
      const win = mostRecentWindow();
      const ws = win && win.gZenWorkspaces;
      if (!win || !ws) return 0;
      const list = win.gBrowser.tabs.filter((t) =>
        isRealTab(t) && !t.selected && !t.pinned && !t.hasAttribute("soundplaying") &&
        t.linkedPanel && t.getAttribute("zen-workspace-id") !== ws.activeWorkspace);
      if (list.length) {
        Promise.resolve(win.gBrowser.explicitUnloadTabs(list)).catch((e) => console.error("aki-newtab: rest", e));
      }
      return list.length;
    },
    async search(q) {
      q = String(q || "").trim();
      if (!q) return;
      // The start-page bar always searches Google (user's choice, 2026-12-11),
      // whatever the browser's default engine is. Use the built-in Google
      // engine when it is installed so its usual params are kept.
      let sub = null;
      try {
        const engine = await Services.search.getEngineByName("Google");
        sub = engine && engine.getSubmission(q);
      } catch (e) {
        console.error("aki-newtab: google engine", e);
      }
      if (sub) navigate(sub.uri.spec, sub.postData);
      else navigate("https://www.google.com/search?q=" + encodeURIComponent(q));
    },
  };

  function controllerOf(tab) {
    try {
      const c = tab.linkedBrowser.browsingContext.mediaController;
      return c && c.isActive ? c : null;
    } catch (e) {
      return null;
    }
  }

  function hostOf(tab) {
    try { return tab.linkedBrowser.currentURI.host.replace(/^www\./, ""); } catch (e) { return ""; }
  }

  // Every real tab in the window, newest first, for live badges (unread
  // counts in titles), "jump back in" lists and the tab-aware widgets.
  function readOpenTabs(win) {
    const tabs = ((win && win.gBrowser && win.gBrowser.tabs) || []).filter(isRealTab);
    let names = {};
    try {
      for (const w of win.gZenWorkspaces.getWorkspaces()) names[w.uuid] = w.name;
    } catch (e) {}
    return tabs
      .slice()
      .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))
      .slice(0, 80)
      .map((t) => {
        let url = "";
        try { url = t.linkedBrowser.currentURI.spec; } catch (e) {}
        const space = t.getAttribute("zen-workspace-id") || "";
        return {
          id: idFor(t),
          title: t.label,
          host: hostOf(t),
          url,
          icon: t.getAttribute("image") || "",
          space,
          spaceName: names[space] || "",
          lastAccessed: t.lastAccessed || 0,
          resting: !t.linkedPanel,
          playing: t.hasAttribute("soundplaying"),
          muted: t.hasAttribute("muted"),
        };
      });
  }

  // Tabs with media (playing or paused with an active media session).
  function readMedia(win) {
    const tabs = ((win && win.gBrowser && win.gBrowser.tabs) || []).filter(isRealTab);
    const out = [];
    for (const t of tabs) {
      const c = controllerOf(t);
      if (!c && !t.hasAttribute("soundplaying")) continue;
      let meta = null;
      try { meta = c && c.getMetadata(); } catch (e) {}
      let pos = null;
      try { pos = c && c.getPositionState(); } catch (e) {}
      const art = meta && meta.artwork && meta.artwork.length ? meta.artwork[meta.artwork.length - 1].src : "";
      out.push({
        id: idFor(t),
        title: (meta && meta.title) || t.label,
        artist: (meta && meta.artist) || "",
        art: /^https?:|^data:image\//.test(art) ? art : "",
        icon: t.getAttribute("image") || "",
        host: hostOf(t),
        playing: c ? !!c.isPlaying : t.hasAttribute("soundplaying"),
        muted: t.hasAttribute("muted"),
        canNext: !!(c && (c.supportedKeys || []).includes("nexttrack")),
        canPrev: !!(c && (c.supportedKeys || []).includes("previoustrack")),
        canToggle: !!c,
        position: pos ? Number(pos.position) || 0 : 0,
        duration: pos ? Number(pos.duration) || 0 : 0,
        at: Date.now(),
      });
    }
    return out.sort((a, b) => b.playing - a.playing);
  }

  function readPlaying(win) {
    const tabs = (win && win.gBrowser && win.gBrowser.tabs) || [];
    const t = tabs.find((x) => x.hasAttribute("soundplaying"));
    return t ? { title: t.label, from: "playing in a tab", tabId: idFor(t) } : null;
  }

  function build() {
    const win = Services.wm.getMostRecentWindow("navigator:browser");
    const bridge = {};
    try {
      const spaces = readSpaces(win);
      if (spaces && spaces.length) bridge.spaces = spaces;
    } catch (e) { console.error("aki-newtab: spaces", e); }
    try {
      const p = readPlaying(win);
      if (p) bridge.playing = p;
    } catch (e) { console.error("aki-newtab: playing", e); }
    try {
      bridge.openTabs = readOpenTabs(win);
    } catch (e) { console.error("aki-newtab: tabs", e); }
    try {
      bridge.media = readMedia(win);
    } catch (e) { console.error("aki-newtab: media", e); }
    try {
      const r = readContinue(win);
      if (r) bridge.reading = r;
    } catch (e) { console.error("aki-newtab: continue", e); }
    try {
      // Aki cursor on the start page (src/aki/cursor/), when it's on for pages.
      if (Services.prefs.getBoolPref("aki.cursor.enabled", true) && Services.prefs.getBoolPref("aki.cursor.pages", true)) {
        const { startPageCss } = ChromeUtils.importESModule("chrome://browser/content/aki/aki-cursor-css.mjs");
        bridge.cursorCss = startPageCss();
      }
    } catch (e) { console.error("aki-newtab: cursor", e); }
    bridge.actions = actions;
    if (window.__akiNewtab && window.__akiNewtab.tiles) bridge.tiles = window.__akiNewtab.tiles;
    bridge.dev = devData;
    window.__akiNewtab = bridge;

    // Sleep Saver + tracker stats, if the browser window exposed them.
    if (win && win.AkiStats) {
      window.AkiStats = win.AkiStats;
    }
  }

  try {
    document.documentElement.setAttribute(
      "aki-newtab-theme",
      Services.prefs.getStringPref(THEME_PREF, "launchpad")
    );
  } catch (e) {}

  function notify() {
    // Themes live in the stage iframe; tell both windows.
    for (const w of [window, document.getElementById("aki-stage") && document.getElementById("aki-stage").contentWindow]) {
      try { w && w.dispatchEvent(new w.CustomEvent("aki-newtab-data")); } catch (e) {}
    }
  }

  // Dev themes: which common local dev-server ports answer, with the page
  // title. Only probed while a dev-* theme is chosen, and again whenever the
  // page is shown. Read-only GETs to localhost, 800 ms timeout each.
  // ponytail: fixed port list; make it a pref if people ask for others.
  const DEV_PORTS = [3000, 3001, 4200, 5000, 5173, 8000, 8080, 8888];
  let devData = { ports: [], prs: [] };
  async function probeDev() {
    let theme = "";
    try { theme = Services.prefs.getStringPref(THEME_PREF, ""); } catch (e) {}
    if (!theme.startsWith("dev-")) return;
    const found = await Promise.all(DEV_PORTS.map(async (port) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 800);
      try {
        const r = await fetch("http://localhost:" + port + "/", { signal: ctl.signal, credentials: "omit", cache: "no-store" });
        let title = "";
        try { const m = (await r.text()).slice(0, 20000).match(/<title[^>]*>([^<]{1,60})/i); title = m ? m[1].trim() : ""; } catch (e) {}
        return { port, up: true, title };
      } catch (e) {
        return null;
      } finally {
        clearTimeout(timer);
      }
    }));
    devData = { ports: found.filter(Boolean), prs: [] };
    if (window.__akiNewtab) window.__akiNewtab.dev = devData;
    notify();
  }

  build();
  probeDev();
  readTiles().then((tiles) => {
    window.__akiNewtab.tiles = tiles;
    notify();
  }, (e) => console.error("aki-newtab: tiles", e));

  // Spaces and tabs change while this page sits in the background.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      build();
      notify();
      probeDev();
    }
  });

  // Keep the live widgets current while the page is on screen: tab titles
  // (unread counts), sound, mute and space changes. Throttled to one rebuild
  // per 400 ms, skipped while the page is hidden.
  (function liveUpdates() {
    const win = mostRecentWindow();
    if (!win) return;
    let pending = null;
    const kick = () => {
      if (pending || document.visibilityState !== "visible") return;
      pending = setTimeout(() => {
        pending = null;
        try { build(); notify(); } catch (e) { console.error("aki-newtab: live", e); }
      }, 400);
    };
    const events = ["TabAttrModified", "TabOpen", "TabClose", "TabSelect", "TabBrowserDiscarded", "ZenWorkspacesUIUpdate", "ZenWorkspaceDataChanged"];
    for (const ev of events) win.addEventListener(ev, kick);
    window.addEventListener("unload", () => {
      clearTimeout(pending);
      for (const ev of events) win.removeEventListener(ev, kick);
    }, { once: true });
  })();

  // Live theme switching from Settings: reload the stage when the pref changes.
  const onPref = () => {
    try {
      document.documentElement.setAttribute("aki-newtab-theme", Services.prefs.getStringPref(THEME_PREF, "launchpad"));
      if (typeof window.akiNewtabLoadTheme === "function") window.akiNewtabLoadTheme();
    } catch (e) {}
  };
  Services.prefs.addObserver(THEME_PREF, onPref);
  window.addEventListener("unload", () => Services.prefs.removeObserver(THEME_PREF, onPref), { once: true });
})();
