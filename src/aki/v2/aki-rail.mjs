/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Rail's behaviour; its look is in aki-rail.css, and the folded
 * (spaces-only) content geometry is in aki-rail-columns.css (Dev 3). Parts:
 *
 *  - Fold controller. Aki owns the fold *per window*. Zen's own collapse is a
 *    single global pref, so in rail mode we HOLD Zen expanded and fold this
 *    window ourselves by setting #main-window[aki-rail-folded="true"]. The
 *    CSS (ours + Dev 3's) renders the rail off that one attribute. The fold
 *    state is: a remembered manual choice if the user has made one, else the
 *    1440px breakpoint. Folding/unfolding is an instant commit here; the
 *    Step Aside plate motion animates it (still to come).
 *
 *  - Rail-owned sidebar toggle (#aki-rail-toggle). A plain button Aki injects
 *    and owns, outside CustomizableUI, so a corrupted toolbar-customization
 *    state can't hide it (unlike Zen's removable #zen-expand-sidebar-button —
 *    the v1.2 top-menu failure mode). It drives the fold controller.
 *
 *  - Dawn load line. A 2px line across the top of a page while its tab loads.
 *    This file only sets [aki-load] on the tab's .browserStack from the tab's
 *    busy attribute; the line itself is CSS (.browserStack::before).
 *
 * Contract for Dev 3's aki-rail-columns.css: react to
 * #main-window[aki-rail-folded="true"]; the window is otherwise held expanded.
 *
 * Off unless aki.v2.rail is true. STATUS: needs a build to verify.
 */

const PREF = "aki.v2.rail";
const FOLD_PREF = "aki.v2.rail.fold"; // 0 = auto (1440 breakpoint), 1 = folded, 2 = expanded
const BREAKPOINT = "(max-width: 1439px)";
const SVGNS = "http://www.w3.org/2000/svg";
const TOGGLE_ID = "aki-rail-toggle";

export function initRail(U) {
  setupLoadLine(U);
  const fold = setupFold(U);
  setupToggle(U, fold);
}

// --- Fold controller -------------------------------------------------------

function setupFold(U) {
  const { win, doc } = U;
  const root = doc.getElementById?.("main-window") || doc.documentElement;
  if (!win.matchMedia || !root || !root.setAttribute) {
    return null; // not a real browser window (or a test harness without one)
  }
  const mql = win.matchMedia(BREAKPOINT);
  const subs = [];

  const railOn = () => U.pref(PREF, false);
  const isFolded = () => {
    const c = U.pref(FOLD_PREF, 0);
    return c === 1 || (c === 0 && mql.matches); // manual choice wins; else the breakpoint
  };

  function apply() {
    if (railOn() && isFolded()) {
      root.setAttribute("aki-rail-folded", "true");
    } else {
      root.removeAttribute("aki-rail-folded");
    }
    for (const fn of subs) {
      fn();
    }
  }

  // Keep Zen's sidebar expanded while the rail is on, so there is one known
  // baseline (expanded) that the folded CSS overrides down to the 56px rail.
  function holdExpanded() {
    if (railOn() && !U.pref("zen.view.sidebar-expanded", true)) {
      U.setPref("zen.view.sidebar-expanded", true);
    }
  }

  function toggle() {
    // Flip to the opposite of what is shown now, and remember it. apply()
    // runs from the FOLD_PREF observer below.
    U.setPref(FOLD_PREF, isFolded() ? 2 : 1);
  }

  mql.addEventListener("change", apply);
  U.watchPref(FOLD_PREF, apply);
  U.watchPref(PREF, () => {
    holdExpanded();
    apply();
  });
  U.watchPref("zen.view.sidebar-expanded", holdExpanded);
  holdExpanded();
  apply();

  return { toggle, isFolded, subscribe: fn => subs.push(fn) };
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

// Expanded means the sidebar is open (not a rail). With the fold controller
// that is !folded; without one, fall back to Zen's own expanded attribute.
function isExpanded(doc, fold) {
  return fold ? !fold.isFolded() : doc.documentElement.hasAttribute("zen-sidebar-expanded");
}

function syncToggleState(doc, fold) {
  const btn = doc.getElementById(TOGGLE_ID);
  if (!btn) {
    return;
  }
  const expanded = isExpanded(doc, fold);
  const label = labelFor(expanded);
  btn.setAttribute("aria-expanded", expanded ? "true" : "false");
  btn.setAttribute("aria-label", label);
  btn.setAttribute("title", label);
}

function makeToggle(U, foot, fold) {
  const { doc } = U;
  if (doc.getElementById(TOGGLE_ID)) {
    return;
  }
  const btn = U.h("button", "aki-rail-toggle", { id: TOGGLE_ID, type: "button" });
  btn.appendChild(sidebarGlyph(doc));
  btn.addEventListener("click", () => {
    // Flip the label now for the instant (<50ms) answer, then fold.
    const willExpand = !isExpanded(doc, fold);
    btn.setAttribute("aria-expanded", willExpand ? "true" : "false");
    btn.setAttribute("aria-label", labelFor(willExpand));
    if (fold) {
      fold.toggle();
    } else {
      // No per-window controller (e.g. a popup window): use Zen's own command.
      doc.getElementById("cmd_zenToggleSidebar")?.doCommand();
    }
  });
  // First child: the toggle sits at the top of the rail stack, above spaces.
  foot.prepend(btn);
  syncToggleState(doc, fold);
}

function removeToggle(doc) {
  doc.getElementById(TOGGLE_ID)?.remove();
}

function setupToggle(U, fold) {
  const { doc } = U;
  const foot = doc.getElementById?.("zen-sidebar-foot-buttons");
  if (!foot) {
    return; // no rail chrome in this window (or a test harness)
  }
  const sync = () => (U.pref(PREF, false) ? makeToggle(U, foot, fold) : removeToggle(doc));
  sync();
  U.watchPref(PREF, sync);
  // Keep the label and aria-expanded in step as the fold state changes.
  if (fold) {
    fold.subscribe(() => syncToggleState(doc, fold));
  } else {
    U.watchPref("zen.view.sidebar-expanded", () => syncToggleState(doc, fold));
  }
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
