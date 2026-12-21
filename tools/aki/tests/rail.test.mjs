/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initRail } from "../../../src/aki/v2/aki-rail.mjs";

// Read a repo file with its /* comments */ removed, so prose never matches.
const read = path =>
  readFileSync(new URL("../../../" + path, import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");

// Pseudo-elements drawn on #zen-workspaces-button itself (not on its
// children), written flat (#zen-workspaces-button::before) or nested
// (&::before inside a #zen-workspaces-button { } block).
function containerPseudos(css) {
  const used = new Set();
  for (const m of css.matchAll(/#zen-workspaces-button::(before|after)/g)) {
    used.add(m[1]);
  }
  for (const block of css.matchAll(/#zen-workspaces-button\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    for (const m of block[1].matchAll(/&(?::[\w-]+(?:\([^)]*\))?)*::(before|after)\s*\{/g)) {
      used.add(m[1]);
    }
  }
  return used;
}

// The expanded switcher (aki-sidebar.css) and the rail (aki-rail.css) each
// draw a highlight on the space buttons' container. On one shared box,
// folding the sidebar would turn translateX(i * 100%) into
// translateY(i * 36px) and slide the highlight diagonally for 360ms.
test("rail highlight never shares a pseudo-element with the expanded switcher", () => {
  const sidebar = containerPseudos(read("src/aki/sidebar/aki-sidebar.css"));
  const rail = containerPseudos(read("src/aki/v2/aki-rail.css"));
  assert.ok(sidebar.size > 0, "expected the expanded switcher's highlight in aki-sidebar.css");
  assert.ok(rail.size > 0, "expected the rail highlight in aki-rail.css");
  const shared = [...rail].filter(p => sidebar.has(p));
  assert.deepEqual(shared, [], `both files draw on #zen-workspaces-button::${shared[0]}`);
});

// --- Dawn load line (aki-rail.mjs) ----------------------------------------
// A fake window with one tab and its page stack. busy() flips the tab's busy
// attribute and fires TabAttrModified as Firefox does; frame() runs the
// queued animation frames.
function loadLine() {
  const frames = [];
  const handlers = new Map();
  let railOn = true;
  let onRailPref = null;
  const node = () => {
    const attrs = new Map();
    return {
      hasAttribute: n => attrs.has(n),
      getAttribute: n => (attrs.has(n) ? attrs.get(n) : null),
      setAttribute: (n, v) => attrs.set(n, String(v)),
      removeAttribute: n => attrs.delete(n),
    };
  };
  const stack = node();
  const tab = Object.assign(node(), {
    linkedBrowser: { closest: sel => (sel === ".browserStack" ? stack : null) },
  });
  const win = {
    gBrowser: {
      tabContainer: {
        addEventListener: (type, fn) => handlers.set(type, fn),
        removeEventListener: type => handlers.delete(type),
      },
    },
    requestAnimationFrame: fn => frames.push(fn),
  };
  const doc = { querySelectorAll: () => (stack.hasAttribute("aki-load") ? [stack] : []) };
  initRail({ win, doc, pref: () => railOn, watchPref: (name, fn) => (onRailPref = fn) });
  return {
    state: () => stack.getAttribute("aki-load"),
    busy(on) {
      on ? tab.setAttribute("busy", "true") : tab.removeAttribute("busy");
      handlers.get("TabAttrModified")?.({ target: tab, detail: { changed: ["busy"] } });
    },
    frame: () => frames.splice(0).forEach(fn => fn()),
    rail(on) {
      railOn = on;
      onRailPref();
    },
  };
}

test("load line draws while the tab loads and finishes when it stops", () => {
  const t = loadLine();
  t.busy(true);
  assert.equal(t.state(), null, "starts from an empty line");
  t.frame();
  assert.equal(t.state(), "start");
  t.busy(false);
  assert.equal(t.state(), "done");
});

test("a load that ends before the next frame leaves no line", () => {
  const t = loadLine();
  t.busy(true);
  t.busy(false);
  t.frame();
  assert.equal(t.state(), null);
});

test("a new load during the fade redraws from zero", () => {
  const t = loadLine();
  t.busy(true);
  t.frame();
  t.busy(false);
  t.busy(true);
  assert.equal(t.state(), null, "snaps back to empty first");
  t.frame();
  assert.equal(t.state(), "start");
});

test("turning the rail off clears the line and ignores loads until it is back", () => {
  const t = loadLine();
  t.busy(true);
  t.frame();
  t.rail(false);
  assert.equal(t.state(), null, "cleared");
  t.busy(false);
  t.busy(true);
  t.frame();
  assert.equal(t.state(), null, "not listening while off");
  t.rail(true);
  t.busy(false);
  t.busy(true);
  t.rail(false);
  t.frame();
  assert.equal(t.state(), null, "a frame queued before turning off does nothing");
});

// --- Rail-owned sidebar toggle (aki-rail.mjs) ------------------------------
// A minimal fake window/document: a foot toolbar to mount into, a
// documentElement whose zen-sidebar-expanded attribute we flip, and the
// cmd_zenToggleSidebar command. getElementById is backed by an id map, so a
// node's remove() must drop itself from it.
const TOGGLE_ID = "aki-rail-toggle";
function toggleRig({ rail = true } = {}) {
  const nodes = new Map();
  const prefs = { "aki.v2.rail": rail, "zen.view.sidebar-expanded": false };
  const watchers = [];
  let commandRuns = 0;

  function node() {
    const attrs = new Map();
    const self = {
      _id: null,
      kids: [],
      click: null,
      hasAttribute: n => attrs.has(n),
      getAttribute: n => (attrs.has(n) ? attrs.get(n) : null),
      setAttribute: (n, v) => attrs.set(n, String(v)),
      removeAttribute: n => attrs.delete(n),
      append: (...c) => self.kids.push(...c),
      appendChild: c => (self.kids.push(c), c),
      prepend: c => self.kids.unshift(c),
      addEventListener: (t, fn) => {
        if (t === "click") self.click = fn;
      },
      remove: () => {
        if (self._id) nodes.delete(self._id);
      },
    };
    return self;
  }

  const foot = node();
  const documentElement = node();
  const command = Object.assign(node(), { doCommand: () => commandRuns++ });
  nodes.set("zen-sidebar-foot-buttons", foot);
  nodes.set("cmd_zenToggleSidebar", command);

  const h = (tag, cls, attrs) => {
    const el = node();
    for (const [k, v] of Object.entries(attrs || {})) {
      el.setAttribute(k, v);
    }
    if (attrs && attrs.id) {
      el._id = attrs.id;
      nodes.set(attrs.id, el);
    }
    return el;
  };

  const doc = {
    documentElement,
    getElementById: id => nodes.get(id),
    createElementNS: () => node(),
    querySelectorAll: () => [],
  };
  const win = {
    gBrowser: { tabContainer: { addEventListener() {}, removeEventListener() {} } },
    requestAnimationFrame: () => {},
  };
  const fire = name => watchers.filter(w => w[0] === name).forEach(w => w[1]());

  initRail({
    win,
    doc,
    h,
    pref: (name, def) => (name in prefs ? prefs[name] : def),
    watchPref: (name, fn) => watchers.push([name, fn]),
  });

  return {
    get: id => nodes.get(id),
    click: () => nodes.get(TOGGLE_ID)?.click?.(),
    commandRuns: () => commandRuns,
    expand(on) {
      on ? documentElement.setAttribute("zen-sidebar-expanded", "true") : documentElement.removeAttribute("zen-sidebar-expanded");
      fire("zen.view.sidebar-expanded");
    },
    rail(on) {
      prefs["aki.v2.rail"] = on;
      fire("aki.v2.rail");
    },
  };
}

test("rail toggle is injected, labelled by state, and runs Zen's command", () => {
  const r = toggleRig();
  const btn = r.get(TOGGLE_ID);
  assert.ok(btn, "toggle injected when the rail is on");
  assert.equal(btn.getAttribute("aria-expanded"), "false");
  assert.equal(btn.getAttribute("aria-label"), "Open sidebar");
  r.click();
  assert.equal(r.commandRuns(), 1, "click runs cmd_zenToggleSidebar");
  assert.equal(btn.getAttribute("aria-expanded"), "true", "label flips optimistically on click");
  assert.equal(btn.getAttribute("aria-label"), "Fold sidebar");
  r.expand(true);
  assert.equal(btn.getAttribute("aria-expanded"), "true", "stays in step when the sidebar opens");
  r.expand(false);
  assert.equal(btn.getAttribute("aria-label"), "Open sidebar", "and when it folds again");
});

test("rail toggle appears only while aki.v2.rail is on", () => {
  const r = toggleRig({ rail: false });
  assert.equal(r.get(TOGGLE_ID), undefined, "absent when the rail is off");
  r.rail(true);
  assert.ok(r.get(TOGGLE_ID), "appears when the rail turns on");
  r.rail(false);
  assert.equal(r.get(TOGGLE_ID), undefined, "removed when the rail turns off");
});

// --- Fold controller (aki-rail.mjs) ----------------------------------------
// A fake window with matchMedia (the 1440px breakpoint), a #main-window root
// the controller sets [aki-rail-folded] on, the foot toolbar so the toggle is
// created, and prefs with a setter so toggle()'s remembered choice is testable.
function foldRig({ rail = true, fold = 0, narrow = true, zenExpanded = true } = {}) {
  const nodes = new Map();
  const prefs = {
    "aki.v2.rail": rail,
    "aki.v2.rail.fold": fold,
    "zen.view.sidebar-expanded": zenExpanded,
  };
  const watchers = [];
  const fire = name => watchers.filter(w => w[0] === name).forEach(w => w[1]());
  const mqlListeners = [];
  const mql = {
    matches: narrow,
    addEventListener: (t, fn) => {
      if (t === "change") mqlListeners.push(fn);
    },
  };

  function node() {
    const attrs = new Map();
    const self = {
      _id: null,
      click: null,
      hasAttribute: n => attrs.has(n),
      getAttribute: n => (attrs.has(n) ? attrs.get(n) : null),
      setAttribute: (n, v) => attrs.set(n, String(v)),
      removeAttribute: n => attrs.delete(n),
      append() {},
      appendChild: c => c,
      prepend() {},
      addEventListener: (t, fn) => {
        if (t === "click") self.click = fn;
      },
      remove: () => {
        if (self._id) nodes.delete(self._id);
      },
    };
    return self;
  }

  const mainWindow = node();
  const foot = node();
  nodes.set("main-window", mainWindow);
  nodes.set("zen-sidebar-foot-buttons", foot);
  nodes.set("cmd_zenToggleSidebar", Object.assign(node(), { doCommand() {} }));

  const h = (tag, cls, attrs) => {
    const el = node();
    for (const [k, v] of Object.entries(attrs || {})) {
      el.setAttribute(k, v);
    }
    if (attrs && attrs.id) {
      el._id = attrs.id;
      nodes.set(attrs.id, el);
    }
    return el;
  };

  const doc = {
    documentElement: mainWindow,
    getElementById: id => nodes.get(id),
    createElementNS: () => node(),
    querySelectorAll: () => [],
  };
  const win = {
    matchMedia: () => mql,
    gBrowser: { tabContainer: { addEventListener() {}, removeEventListener() {} } },
    requestAnimationFrame: () => {},
  };

  initRail({
    win,
    doc,
    h,
    pref: (name, def) => (name in prefs ? prefs[name] : def),
    setPref: (name, v) => {
      prefs[name] = v;
      fire(name);
    },
    watchPref: (name, fn) => watchers.push([name, fn]),
  });

  return {
    folded: () => mainWindow.hasAttribute("aki-rail-folded"),
    zenExpanded: () => prefs["zen.view.sidebar-expanded"],
    choice: () => prefs["aki.v2.rail.fold"],
    watched: name => watchers.some(w => w[0] === name),
    toggleAria: () => nodes.get(TOGGLE_ID)?.getAttribute("aria-expanded"),
    click: () => nodes.get(TOGGLE_ID)?.click?.(),
    resize(isNarrow) {
      mql.matches = isNarrow;
      mqlListeners.forEach(fn => fn());
    },
  };
}

test("fold follows the 1440px breakpoint in auto mode", () => {
  const r = foldRig({ fold: 0, narrow: true });
  assert.equal(r.folded(), true, "a narrow window folds");
  r.resize(false);
  assert.equal(r.folded(), false, "a wide window expands");
  r.resize(true);
  assert.equal(r.folded(), true, "and folds again when narrow");
});

test("a remembered fold choice overrides the breakpoint", () => {
  const expanded = foldRig({ fold: 2, narrow: true });
  assert.equal(expanded.folded(), false, "manual expanded beats a narrow window");
  expanded.resize(false);
  expanded.resize(true);
  assert.equal(expanded.folded(), false, "the breakpoint no longer flips it");
  const folded = foldRig({ fold: 1, narrow: false });
  assert.equal(folded.folded(), true, "manual folded beats a wide window");
});

test("the toggle flips the fold, remembers it, and updates aria", () => {
  const r = foldRig({ fold: 0, narrow: true }); // starts folded
  assert.equal(r.folded(), true);
  assert.equal(r.toggleAria(), "false", "folded means not expanded");
  r.click();
  assert.equal(r.choice(), 2, "remembers expanded");
  assert.equal(r.folded(), false);
  assert.equal(r.toggleAria(), "true", "aria follows to expanded");
  r.click();
  assert.equal(r.choice(), 1, "remembers folded");
  assert.equal(r.folded(), true);
});

test("the fold choice is per-window: the fold pref is not observed (F2)", () => {
  const r = foldRig({ fold: 0, narrow: true });
  // Observing aki.v2.rail.fold is what folded every open window at once; the
  // choice is now kept per-window and the pref only seeds new windows.
  assert.equal(r.watched("aki.v2.rail.fold"), false, "fold pref must not be observed");
  // The rail-enable pref is still observed — it has to react live.
  assert.equal(r.watched("aki.v2.rail"), true);
});

test("a manual choice survives breakpoint changes without re-reading the pref", () => {
  const r = foldRig({ fold: 0, narrow: true }); // auto, starts folded
  r.click(); // manual -> expanded (2), per this window
  assert.equal(r.folded(), false);
  r.resize(true); // a narrow resize must not re-fold a window set to expanded
  assert.equal(r.folded(), false, "the per-window manual choice holds");
});

test("the rail holds Zen expanded while on, and folds nothing while off", () => {
  const r = foldRig({ rail: true, zenExpanded: false, narrow: true });
  assert.equal(r.zenExpanded(), true, "Zen is forced expanded underneath");
  const off = foldRig({ rail: false, narrow: true });
  assert.equal(off.folded(), false, "rail off never folds");
});
