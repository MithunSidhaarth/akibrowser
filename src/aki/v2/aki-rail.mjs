/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Rail's behaviour; its look is in aki-rail.css. For now: the Dawn load
 * line.
 *
 * Each tab's page shows a 2px line at its top edge while that tab loads. The
 * line itself is CSS (.browserStack::before); this file only sets [aki-load]
 * on the tab's .browserStack from the tab's own busy attribute:
 *   start   the tab is loading: draw to 72%
 *   done    it finished: complete the line, then fade it out
 * The state lives on each tab's page, so switching to a tab that is still
 * loading shows its line where it was.
 *
 * Off unless aki.v2.rail is true. STATUS: needs a build to verify.
 */

const PREF = "aki.v2.rail";

export function initRail(U) {
  const { win, doc } = U;
  const tabs = win.gBrowser.tabContainer;
  let on = false;

  function update(tab) {
    const stack = tab.linkedBrowser?.closest(".browserStack");
    if (!stack) {
      return;
    }
    if (!tab.hasAttribute("busy")) {
      if (stack.hasAttribute("aki-load")) {
        stack.setAttribute("aki-load", "done");
      }
      return;
    }
    if (stack.getAttribute("aki-load") === "start") {
      return;
    }
    // Snap back to an empty line (invisible), then draw from zero on the next
    // frame. Check again there: a load that already ended, or a rail that was
    // turned off, must not leave a line behind.
    stack.removeAttribute("aki-load");
    win.requestAnimationFrame(() => {
      if (on && tab.hasAttribute("busy")) {
        stack.setAttribute("aki-load", "start");
      }
    });
  }

  const onTabAttr = e => {
    if (e.detail?.changed?.includes("busy")) {
      update(e.target);
    }
  };

  // Listen only while the rail is on. Turning it off clears every line, so
  // turning it back on never shows one left over from an old load.
  function sync() {
    on = U.pref(PREF, false);
    if (on) {
      tabs.addEventListener("TabAttrModified", onTabAttr);
      return;
    }
    tabs.removeEventListener("TabAttrModified", onTabAttr);
    for (const stack of doc.querySelectorAll(".browserStack[aki-load]")) {
      stack.removeAttribute("aki-load");
    }
  }
  sync();
  U.watchPref(PREF, sync);
}
