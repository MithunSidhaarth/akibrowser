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
(function () {
  const bridge = (window.__akiNewtab && typeof window.__akiNewtab === "object") || null
    ? window.__akiNewtab
    : null;

  function sampleSpaces() {
    return [
      { name: "Work", meta: "6 TABS", last: "Sprint board, 2 min ago", c: "linear-gradient(135deg,#ff9e7a,#ff7eb0)" },
      { name: "Study", meta: "9 TABS", last: "Rust book, chapter 8", c: "linear-gradient(135deg,#8d7bff,#59d0ff)" },
      { name: "Personal", meta: "4 TABS", last: "Goa trip, 3 tabs", c: "linear-gradient(135deg,#ff7eb0,#8d7bff)" },
      { name: "Saved", meta: "5 ITEMS", last: "The slow web is back", c: "linear-gradient(135deg,#59d0ff,#9ef0d0)" },
      { name: "Music", meta: "PLAYING", last: "Lo-fi mornings", c: "linear-gradient(135deg,#ffd27a,#ff9e7a)" },
      { name: "Shop", meta: "2 DEALS", last: "Headphones dropped", c: "linear-gradient(135deg,#c0c4d8,#8d7bff)" },
    ];
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  const AkiData = {
    reducedMotion:
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,

    /** Spaces/workspaces. Live when the bridge provides them. */
    spaces() {
      if (bridge && Array.isArray(bridge.spaces) && bridge.spaces.length) {
        return bridge.spaces.map((s, i) => ({ sample: false, ...s }));
      }
      return sampleSpaces().map((s) => ({ ...s, sample: true }));
    },

    /** Privacy + memory stats. Live reads window.AkiStats (Sleep Saver). */
    stats() {
      const st = (window.AkiStats && window.AkiStats.summary && window.AkiStats.summary()) || null;
      if (st) {
        return {
          sample: false,
          trackersBlocked: st.trackersBlocked ?? 0,
          memoryRested: st.savedLabel ?? "0 MB",
        };
      }
      return { sample: true, trackersBlocked: 142, memoryRested: "1.2 GB" };
    },

    /** Clock parts for the current time (always live). */
    clock() {
      const d = new Date();
      const h = d.getHours();
      return {
        hhmm: pad(h) + ":" + pad(d.getMinutes()),
        h,
        greeting: h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening",
        dateLine:
          d.toLocaleDateString(undefined, { weekday: "short", day: "2-digit", month: "short" }).toUpperCase(),
      };
    },

    /** Developer data (localhost ports, PRs). Hidden unless the bridge has it. */
    dev() {
      if (bridge && bridge.dev) return { sample: false, ...bridge.dev };
      return { sample: true, ports: [], prs: [] };
    },
  };

  window.AkiData = AkiData;
})();
