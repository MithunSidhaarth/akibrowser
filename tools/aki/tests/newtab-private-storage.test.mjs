/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The start page is a privileged chrome:// document, and chrome:// localStorage
// is NOT partitioned by private browsing. So saved quick tabs and the scratch
// note — seeded from the user's most-visited sites — must never be read or
// written from a private window, or a private window would reveal them.
//
// These tests extract the SHIPPED storage gates (aki-live.js `LS` and
// launchpad.js load/save) and run them with a fake localStorage + `d`, so a
// regression that drops the private check fails here.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const DIR = resolve(import.meta.dirname, "../../../src/aki/newtab");
const read = (p) => readFileSync(resolve(DIR, p), "utf8");

function fakeStorage() {
  const store = new Map();
  return {
    store,
    api: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
  };
}

// Build an { get, set } from aki-live.js's real `const LS = {...}` object.
function liveLS(isPrivate) {
  const src = read("aki-live.js");
  const m = /const LS = \{[\s\S]*?\n {2}\};/.exec(src);
  assert.ok(m, "could not find the LS object in aki-live.js");
  const fs = fakeStorage();
  const LS = new Function("d", "localStorage", `${m[0]} return LS;`)(
    { private: isPrivate },
    fs.api
  );
  return { LS, store: fs.store };
}

// Build { load, save } from launchpad.js's real load()/save().
function launchpadStore(isPrivate) {
  const src = read("themes/launchpad.js");
  const mLoad = /function load\(key, fallback\) \{[\s\S]*?\n {2}\}/.exec(src);
  const mSave = /function save\(key, v\) \{[\s\S]*?\n {2}\}/.exec(src);
  assert.ok(mLoad && mSave, "could not find load()/save() in launchpad.js");
  const fs = fakeStorage();
  const fns = new Function(
    "d",
    "localStorage",
    `${mLoad[0]} ${mSave[0]} return { load, save };`
  )({ private: isPrivate }, fs.api);
  return { ...fns, store: fs.store };
}

// Build { readPins, writePins } from columns.js's real one-liners. They use a
// bare `localStorage`, `window.AkiData.private`, `PINS` and `L.emit()`.
function columnsPins(isPrivate) {
  const src = read("themes/columns.js");
  const mRead = /const readPins = [^\n]*;/.exec(src);
  const mWrite = /const writePins = [^\n]*;/.exec(src);
  assert.ok(mRead && mWrite, "could not find readPins()/writePins() in columns.js");
  const fs = fakeStorage();
  const code =
    `const PINS = "aki.columns.pins"; const L = { emit() {} };` +
    `const window = { AkiData: { private: __priv } };` +
    `${mRead[0]} ${mWrite[0]} return { readPins, writePins };`;
  const fns = new Function("__priv", "localStorage", code)(isPrivate, fs.api);
  return { ...fns, store: fs.store };
}

test("columns pins: a private window never reads or writes pinned sites", () => {
  const { readPins, writePins, store } = columnsPins(true);
  writePins({ Work: [{ url: "https://secret.example/" }] });
  assert.equal(store.size, 0, "writePins must not persist in a private window");
  assert.deepEqual(readPins(), {}, "readPins must return {} in a private window");
});

test("columns pins: a normal window reads and writes as before", () => {
  const { readPins, writePins, store } = columnsPins(false);
  writePins({ Work: [{ url: "https://linear.app/" }] });
  assert.equal(store.size, 1);
  assert.deepEqual(readPins(), { Work: [{ url: "https://linear.app/" }] });
});

test("aki-live LS: a private window never reads or writes shared storage", () => {
  const { LS, store } = liveLS(true);
  LS.set("aki.launchpad.shortcuts", [{ url: "https://secret.example/" }]);
  assert.equal(store.size, 0, "set must not write in a private window");
  assert.deepEqual(
    LS.get("aki.launchpad.shortcuts", ["fallback"]),
    ["fallback"],
    "get must return the fallback, never stored data"
  );
});

test("aki-live LS: a normal window reads and writes as before", () => {
  const { LS, store } = liveLS(false);
  LS.set("aki.live.focus", { minutes: 25 });
  assert.equal(store.size, 1);
  assert.deepEqual(LS.get("aki.live.focus", null), { minutes: 25 });
  assert.deepEqual(LS.get("missing", "fb"), "fb");
});

test("launchpad storage: a private window never reads or writes", () => {
  const { load, save, store } = launchpadStore(true);
  save("aki.launchpad.shortcuts", [{ url: "https://secret.example/" }]);
  assert.equal(store.size, 0);
  assert.deepEqual(load("aki.launchpad.note", "fb"), "fb");
});

test("launchpad storage: a normal window reads and writes as before", () => {
  const { load, save, store } = launchpadStore(false);
  save("aki.launchpad.note", "hello");
  assert.equal(store.size, 1);
  assert.equal(load("aki.launchpad.note", ""), "hello");
});

test("bridge publishes bridge.private from isPrivateWindow()", () => {
  const src = read("aki-newtab-bridge.js");
  assert.match(src, /bridge\.private = isPrivateWindow\(\);/);
});

test("AkiData exposes a private flag that fails safe to true", () => {
  const src = read("aki-start-data.js");
  assert.match(src, /get private\(\)/);
  // When the bridge isn't known yet, treat the window as private.
  assert.match(src, /bridge \? !!bridge\.private : true/);
});
