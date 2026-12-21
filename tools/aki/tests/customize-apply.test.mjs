/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the pure apply/reset/diff logic for the v2 picker.
import test from "node:test";
import assert from "node:assert/strict";
import {
  writesFor,
  presetWrites,
  resetWrites,
  resetAllWrites,
  editedDials,
  countEdited,
  optionFromPrefs,
  normalizePreset,
} from "../../../src/aki/customize/aki-customize-apply.mjs";

test("normalizePreset clamps an unknown stored preset to the default", () => {
  // Guards the crash: an unknown id reaching editedDials throws inside the
  // synchronous watchPrefs callback and blanks the whole Settings window.
  assert.equal(normalizePreset("quiet"), "quiet");
  assert.equal(normalizePreset("bogus"), "quiet");
  assert.equal(normalizePreset(undefined), "quiet");
  assert.equal(normalizePreset(""), "quiet");
  // and the clamped id must be safe to feed the throwing path
  assert.doesNotThrow(() => editedDials(normalizePreset("bogus"), {}));
});

test("enum with a value writes the backing pref", () => {
  assert.deepEqual(writesFor("corners", "soft"), [
    { pref: "zen.theme.border-radius", value: 10 },
  ]);
  assert.deepEqual(writesFor("corners", "round"), [
    { pref: "zen.theme.border-radius", value: 14 },
  ]);
});

test("swatch writes the accent fill hex", () => {
  assert.deepEqual(writesFor("accent", "graphite"), [
    { pref: "zen.theme.accent-color", value: "#4a4553" },
  ]);
});

test("compact writes the real startup toggle; blur writes one (one blur max)", () => {
  // The real compact-mode pref, not hide-tabbar/hide-toolbar (#4).
  assert.deepEqual(writesFor("compact", true), [
    { pref: "zen.view.compact.enable-at-startup", value: true },
  ]);
  // Blur owns the sidebar acrylic ONLY — never a second urlbar blur.
  assert.deepEqual(writesFor("blur", true), [
    { pref: "zen.theme.acrylic-sidebar", value: true },
  ]);
  assert.deepEqual(writesFor("blur", false), [
    { pref: "zen.theme.acrylic-sidebar", value: false },
  ]);
});

test("windowDots maps the three states to the two prefs", () => {
  assert.deepEqual(writesFor("windowDots", "right"), [
    { pref: "zen.view.hide-window-controls", value: false },
    { pref: "zen.view.experimental-force-window-controls-left", value: false },
  ]);
  assert.deepEqual(writesFor("windowDots", "left"), [
    { pref: "zen.view.hide-window-controls", value: false },
    { pref: "zen.view.experimental-force-window-controls-left", value: true },
  ]);
  assert.deepEqual(writesFor("windowDots", "hidden"), [
    { pref: "zen.view.hide-window-controls", value: true },
    { pref: "zen.view.experimental-force-window-controls-left", value: false },
  ]);
});

test("sidebar keeps the Zen expanded bool in step", () => {
  assert.deepEqual(writesFor("sidebar", "expanded"), [
    { pref: "aki.sidebar.mode", value: "expanded" },
    { pref: "zen.view.sidebar-expanded", value: true },
  ]);
  assert.deepEqual(writesFor("sidebar", "rail"), [
    { pref: "aki.sidebar.mode", value: "rail" },
    { pref: "zen.view.sidebar-expanded", value: false },
  ]);
});

test("unknown dial/option throw (no silent no-op write)", () => {
  assert.throws(() => writesFor("nope", "x"));
  assert.throws(() => writesFor("corners", "nope"));
  assert.throws(() => writesFor("accent", "amber"));
});

test("presetWrites expands Quiet to its six dials, never windowDots", () => {
  const writes = presetWrites("quiet");
  const prefs = writes.map(w => w.pref);
  // 6 dials; only sidebar adds a sibling -> 7 writes (compact and blur are one
  // pref each now). theme/accent/corners are one each.
  assert.equal(writes.length, 7);
  assert.ok(!prefs.includes("zen.view.hide-window-controls"), "no windowDots");
  assert.ok(prefs.includes("zen.theme.accent-color"));
  assert.ok(!prefs.includes("aki.density"), "density dial is withheld");
  assert.ok(!prefs.includes("zen.theme.acrylic-urlbar"), "blur is one pref");
  assert.ok(prefs.includes("zen.view.compact.enable-at-startup"), "real compact pref");
});

test("reset: per-dial returns the active preset's value; reset-all is Quiet", () => {
  // In Focus, accent resets to graphite.
  assert.deepEqual(resetWrites("focus", "accent"), [
    { pref: "zen.theme.accent-color", value: "#4a4553" },
  ]);
  // windowDots is not in any preset -> no reset writes.
  assert.deepEqual(resetWrites("focus", "windowDots"), []);
  // Reset all == apply Quiet.
  assert.deepEqual(resetAllWrites(), presetWrites("quiet"));
});

test("theme scheme ints follow Zen's code: system 2, light 1, dark 0", () => {
  assert.deepEqual(writesFor("theme", "system"), [{ pref: "zen.view.window.scheme", value: 2 }]);
  assert.deepEqual(writesFor("theme", "light"), [{ pref: "zen.view.window.scheme", value: 1 }]);
  assert.deepEqual(writesFor("theme", "dark"), [{ pref: "zen.view.window.scheme", value: 0 }]);
});

test("optionFromPrefs is the inverse of writesFor", () => {
  // Build a fake pref store, apply a choice's writes, read the option back.
  const store = new Map();
  const get = p => store.get(p);
  const choose = (dialId, opt) => {
    for (const w of writesFor(dialId, opt)) {
      store.set(w.pref, w.value);
    }
    return optionFromPrefs(dialId, get);
  };
  assert.equal(choose("corners", "round"), "round");
  assert.equal(choose("theme", "dark"), "dark");
  assert.equal(choose("accent", "cyan"), "cyan");
  assert.equal(choose("compact", true), true);
  assert.equal(choose("blur", false), false);
  assert.equal(choose("windowDots", "left"), "left");
  // Sidebar reads the live Zen bool (zen.view.sidebar-expanded), not the mirror.
  assert.equal(choose("sidebar", "expanded"), "expanded");
  assert.equal(choose("sidebar", "rail"), "rail");
});

test("sidebar reflects a direct Zen toggle, not the stale aki mirror (#13)", () => {
  // Mirror says "expanded" but the real Zen bool was flipped to collapsed:
  // the dial must follow the Zen bool.
  const store = new Map([
    ["aki.sidebar.mode", "expanded"],
    ["zen.view.sidebar-expanded", false],
  ]);
  assert.equal(optionFromPrefs("sidebar", p => store.get(p)), "rail");
});

test("optionFromPrefs returns null for a custom/unmatched accent", () => {
  assert.equal(optionFromPrefs("accent", () => "#123456"), null);
});

test("editedDials/countEdited compare current against the active preset", () => {
  // Start from Focus; user switched accent to pink and corners to round.
  const current = {
    theme: "system", accent: "pink", sidebar: "rail",
    compact: true, corners: "round", blur: false,
  };
  assert.deepEqual(editedDials("focus", current).sort(), ["accent", "corners"]);
  assert.equal(countEdited("focus", current), 2);
  // windowDots differences are ignored (not part of the preset).
  assert.equal(countEdited("focus", { ...current, windowDots: "left" }), 2);
});
