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
