/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Rail's behaviour; its look is in aki-rail.css. Two parts:
 *
 *  - Dawn load line. Each tab's page shows a 2px line at its top edge while
 *    that tab loads. The line itself is CSS (.browserStack::before); this
 *    file only sets [aki-load] on the tab's .browserStack from the tab's own
 *    busy attribute: `start` draws to 72%, `done` finishes then fades. The
 *    state lives on each tab's page, so switching to a tab that is still
 *    loading shows its line where it was.
 *
 *  - Rail-owned sidebar toggle. A fold/open button that Aki injects and owns.
 *    Zen's own #zen-expand-sidebar-button is a *removable* CustomizableUI
 *    item, so a corrupted toolbar-customization state can misplace or drop it
 *    (the v1.2 top-menu failure mode). #aki-rail-toggle is a plain button
 *    outside CustomizableUI, so that state can never hide it. It reuses Zen's
 *    cmd_zenToggleSidebar for now; the per-window fold controller swaps in
 *    behind the same button later, without touching it.
 *
 * Off unless aki.v2.rail is true. STATUS: needs a build to verify.
 */

const PREF = "aki.v2.rail";
const SVGNS = "http://www.w3.org/2000/svg";
const TOGGLE_ID = "aki-rail-toggle";

export function initRail(U) {
  setupLoadLine(U);
  setupToggle(U);
}

// --- Dawn load line --------------------------------------------------------

function setupLoadLine(U) {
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

// --- Rail-owned sidebar toggle ---------------------------------------------

function setAttrs(el, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

/** One "sidebar panel" glyph for both states: a rounded rect with a left
 *  column divider. 18px, 1.5 stroke, currentColor so CSS colours it. Built as
 *  DOM (not innerHTML) so nothing is parsed from a string. */
function sidebarGlyph(doc) {
  const svg = doc.createElementNS(SVGNS, "svg");
  setAttrs(svg, {
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });
  const rect = doc.createElementNS(SVGNS, "rect");
  setAttrs(rect, { x: "3", y: "4", width: "18", height: "16", rx: "2" });
  const line = doc.createElementNS(SVGNS, "line");
  setAttrs(line, { x1: "7.5", y1: "4", x2: "7.5", y2: "20" });
  svg.append(rect, line);
  return svg;
}

function labelFor(expanded) {
  return expanded ? "Fold sidebar" : "Open sidebar";
}

function syncToggleState(doc) {
  const btn = doc.getElementById(TOGGLE_ID);
  if (!btn) {
    return;
  }
  const expanded = doc.documentElement.hasAttribute("zen-sidebar-expanded");
  const label = labelFor(expanded);
  btn.setAttribute("aria-expanded", expanded ? "true" : "false");
  btn.setAttribute("aria-label", label);
  btn.setAttribute("title", label);
}

function makeToggle(U, foot) {
  const { doc } = U;
  if (doc.getElementById(TOGGLE_ID)) {
    return;
  }
  const btn = U.h("button", "aki-rail-toggle", { id: TOGGLE_ID, type: "button" });
  btn.appendChild(sidebarGlyph(doc));
  btn.addEventListener("click", () => {
    // Flip the label now for the instant (<50ms) answer, then run Zen's own
    // toggle command — the same one the native button uses.
    const willExpand = !doc.documentElement.hasAttribute("zen-sidebar-expanded");
    btn.setAttribute("aria-expanded", willExpand ? "true" : "false");
    btn.setAttribute("aria-label", labelFor(willExpand));
    doc.getElementById("cmd_zenToggleSidebar")?.doCommand();
  });
  // First child: the toggle sits at the top of the rail stack, above spaces.
  foot.prepend(btn);
  syncToggleState(doc);
}

function removeToggle(doc) {
  doc.getElementById(TOGGLE_ID)?.remove();
}

function setupToggle(U) {
  const { doc } = U;
  const foot = doc.getElementById?.("zen-sidebar-foot-buttons");
  if (!foot) {
    return; // no rail chrome in this window (or a test harness)
  }
  const sync = () => (U.pref(PREF, false) ? makeToggle(U, foot) : removeToggle(doc));
  sync();
  U.watchPref(PREF, sync);
  // Keep the label and aria-expanded in step when the sidebar folds or opens.
  U.watchPref("zen.view.sidebar-expanded", () => syncToggleState(doc));
}
