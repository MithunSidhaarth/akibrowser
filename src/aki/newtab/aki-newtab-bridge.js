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
 *   2. publish window.__akiNewtab (spaces, reading, playing, dev) and
 *      window.AkiStats (trackers, memory rested) for the themes, which read
 *      them from their parent via aki-start-data.js.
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

  function readSpaces(win) {
    const ws = win && win.gZenWorkspaces;
    if (!ws || typeof ws.getWorkspaces !== "function") return null;
    const tabs = (win.gBrowser && win.gBrowser.tabs) || [];
    return ws.getWorkspaces().map((space, i) => {
      const own = tabs.filter((t) => t.getAttribute("zen-workspace-id") === space.uuid && !t.hasAttribute("zen-empty-tab"));
      // Most recently used tab in this space.
      const last = own.slice().sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
      return {
        name: space.name || "Space " + (i + 1),
        meta: own.length + (own.length === 1 ? " TAB" : " TABS"),
        last: last ? last.label : "",
        tabs: own.slice(0, 4).map((t) => t.label),
        c: spaceGradient(space, i),
        uuid: space.uuid,
      };
    });
  }

  function readPlaying(win) {
    const tabs = (win && win.gBrowser && win.gBrowser.tabs) || [];
    const t = tabs.find((x) => x.hasAttribute("soundplaying"));
    return t ? { title: t.label, from: "playing in a tab" } : null;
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
    // Dev data (localhost ports, PRs) needs a dedicated probe that does not
    // exist yet; it stays absent so themes say "shown on a build" honestly.
    window.__akiNewtab = bridge;

    // Sleep Saver + tracker stats, if the browser window exposed them.
    if (win && win.AkiStats) {
      window.AkiStats = win.AkiStats;
    }
  }

  try {
    document.documentElement.setAttribute(
      "aki-newtab-theme",
      Services.prefs.getStringPref(THEME_PREF, "future-spatial")
    );
  } catch (e) {}

  build();

  // Live theme switching from Settings: reload the stage when the pref changes.
  const onPref = () => {
    try {
      document.documentElement.setAttribute("aki-newtab-theme", Services.prefs.getStringPref(THEME_PREF, "future-spatial"));
      if (typeof window.akiNewtabLoadTheme === "function") window.akiNewtabLoadTheme();
    } catch (e) {}
  };
  Services.prefs.addObserver(THEME_PREF, onPref);
  window.addEventListener("unload", () => Services.prefs.removeObserver(THEME_PREF, onPref), { once: true });
})();
