/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateStartTheme, clampNumber, contrastRatio, clampAccentToAA,
  DEFAULTS, THEMES, WIDGET_KEYS,
} from "../../../src/zen/aki-v2/aki-start-theme-validator.mjs";

// ---- ACCEPT (A1–A7) -------------------------------------------------------

test("A1 empty object -> ok, defaults filled", () => {
  const r = validateStartTheme({});
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, []);
  assert.equal(r.value.theme, DEFAULTS.theme);
  assert.equal(r.value.accent, DEFAULTS.accent);
  assert.deepEqual(r.value.widgets, DEFAULTS.widgets);
});

test("A2 a shipped theme id is accepted", () => {
  for (const t of THEMES) {
    assert.equal(validateStartTheme({ theme: t }).ok, true, t);
  }
});

test("A3 a low-contrast accent is clamped, not rejected", () => {
  // Near-white accent on the paper background cannot reach AA.
  const r = validateStartTheme({ accent: "#fffef8", background: "paper" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.clamped, ["accent"]);
  assert.ok(contrastRatio(r.value.accent, "#f4f2ee") >= 4.5);
  // A dark accent that already passes AA on paper is untouched.
  const ok = validateStartTheme({ accent: "#17131f", background: "paper" });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.accent, "#17131f");
  assert.deepEqual(ok.clamped, []);
});

test("A4 density enum accepted", () => {
  for (const d of ["compact", "default", "roomy"]) {
    assert.equal(validateStartTheme({ density: d }).ok, true, d);
  }
});

test("A5 background presets accepted", () => {
  for (const b of ["paper", "graphite", "dawn-line", "none"]) {
    assert.equal(validateStartTheme({ background: b }).ok, true, b);
  }
});

test("A6 widget booleans accepted", () => {
  const r = validateStartTheme({ widgets: { clock: true, spaces: false } });
  assert.equal(r.ok, true);
  assert.equal(r.value.widgets.clock, true);
  assert.equal(r.value.widgets.spaces, false);
});

test("A7 all fields valid together, stable key order", () => {
  const r = validateStartTheme({
    theme: "launchpad", accent: "#8d7bff", density: "roomy",
    background: "graphite", layout: "left", widgets: { recent: true },
  });
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.value), ["theme", "accent", "density", "background", "layout", "widgets"]);
});

// ---- REJECT (R1–R12) ------------------------------------------------------

test("R1 unknown theme rejected", () => {
  for (const t of ["ice", "x"]) {
    const r = validateStartTheme({ theme: t });
    assert.equal(r.ok, false);
    assert.ok(r.errors.includes("theme"));
    assert.deepEqual(r.value, validateStartTheme({}).value, "nothing applied");
  }
});

test("R2 bad accent rejected; uppercase hex accepted and lowercased", () => {
  for (const a of ["red", "#fff", "#ff9e7a;", "url(x)", "#ff9e7a; background:url(//evil)"]) {
    const r = validateStartTheme({ accent: a });
    assert.equal(r.ok, false, a);
    assert.ok(r.errors.includes("accent"));
  }
  // graphite is dark, so this light violet passes AA and stays as-is (lowercased).
  const up = validateStartTheme({ accent: "#8D7BFF", background: "graphite" });
  assert.equal(up.ok, true);
  assert.equal(up.value.accent, "#8d7bff");
});

test("R3 no URL / data / image background", () => {
  for (const b of ["https://evil.example/a.png", "url(x)", "data:image/png;base64,AA"]) {
    assert.equal(validateStartTheme({ background: b }).ok, false, b);
  }
});

test("R4 unknown keys are rejected, not stripped", () => {
  for (const k of ["label", "tiles", "css", "js", "html", "style", "script"]) {
    const r = validateStartTheme({ [k]: "x" });
    assert.equal(r.ok, false, k);
    assert.ok(r.errors.includes(k), `${k} named`);
  }
});

test("R5 density type / enum", () => {
  for (const d of ["huge", 1, null]) {
    assert.equal(validateStartTheme({ density: d }).ok, false, String(d));
  }
});

test("R6 widgets boolean-only, fixed list", () => {
  assert.equal(validateStartTheme({ widgets: { clock: "yes" } }).ok, false);
  assert.equal(validateStartTheme({ widgets: { evil: true } }).ok, false);
});

test("R7 layout enum", () => {
  assert.equal(validateStartTheme({ layout: "center; position:fixed" }).ok, false);
});

test("R8 non-object top level rejected", () => {
  for (const v of [null, "string", 42, [], true]) {
    const r = validateStartTheme(v);
    assert.equal(r.ok, false, JSON.stringify(v));
  }
});

test("R9 prototype pollution rejected and harmless", () => {
  for (const bad of [
    { ["__proto__"]: { polluted: true } },
    { constructor: { prototype: {} } },
    { prototype: 1 },
    // Forbidden key buried inside an array (hasForbiddenKey must recurse
    // through arrays, not skip them): defence in depth even though an
    // array-typed value is also rejected by the field gates.
    { widgets: [{ ["__proto__"]: { polluted: true } }] },
    { theme: [{ constructor: { prototype: {} } }] },
  ]) {
    const r = validateStartTheme(bad);
    assert.equal(r.ok, false);
  }
  // Also guard the JSON-string path (where __proto__ survives parsing).
  validateStartTheme('{"__proto__":{"polluted":true}}');
  validateStartTheme('{"widgets":[{"__proto__":{"polluted":true}}]}');
  assert.equal(({}).polluted, undefined);
});

test("R10 depth / array / string caps", () => {
  let deep = { widgets: {} };
  let n = deep;
  for (let i = 0; i < 7; i++) { n.widgets = { widgets: {} }; n = n.widgets; }
  assert.equal(validateStartTheme(deep).ok, false, "too deep");
  assert.equal(validateStartTheme({ theme: Array(10001).fill(1) }).ok, false, "huge array");
  assert.equal(validateStartTheme({ theme: "a".repeat(65) }).ok, false, "long string");
});

test("R11 serialised input over 4096 bytes rejected", () => {
  const big = validateStartTheme({ widgets: { clock: true }, theme: "launchpad", pad: "x".repeat(60) });
  // (unknown key 'pad' already fails; the real size cap is exercised via a string)
  assert.equal(big.ok, false);
  assert.equal(validateStartTheme('{"theme":"launchpad","x":"' + "y".repeat(5000) + '"}').ok, false);
});

test("R12 numeric clamp decision (clamp finite, reject non-finite)", () => {
  assert.deepEqual(clampNumber(5, 0, 10), { ok: true, value: 5 });
  assert.deepEqual(clampNumber(-1, 0, 10), { ok: true, value: 0 });
  assert.deepEqual(clampNumber(1e309, 0, 10), { ok: false });
  assert.deepEqual(clampNumber(1000, 0, 10), { ok: true, value: 10 });
  for (const bad of [NaN, Infinity, "123", null]) {
    assert.equal(clampNumber(bad, 0, 10).ok, false, String(bad));
  }
});

// ---- properties (fuzz, fixed seed) ---------------------------------------

// Small deterministic PRNG (mulberry32) so the fuzz run is reproducible.
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BANNED = [";", "{", "}", "(", ")", "<", ">", "url", "javascript:", "expression"];
const noBannedStrings = v => {
  if (typeof v === "string") {
    return !BANNED.some(b => v.includes(b));
  }
  if (v && typeof v === "object") {
    return Object.values(v).every(noBannedStrings);
  }
  return true;
};

test("properties: never throws, idempotent, output is clean", () => {
  const rand = rng(1234567);
  const pool = {
    theme: ["launchpad", "quiet", "ice", 1, null],
    accent: ["#ff9e7a", "#FFF", "#8D7BFF", "red", "url(x)", "#000000"],
    density: ["compact", "roomy", "huge", 2],
    background: ["paper", "graphite", "none", "https://x/y.png"],
    layout: ["left", "centered", "x;y"],
    widgets: [{ clock: true }, { clock: "no" }, { evil: true }, 5],
    evilKey: ["x"],
  };
  const keys = Object.keys(pool);
  for (let i = 0; i < 1000; i++) {
    const obj = {};
    for (const k of keys) {
      if (rand() < 0.5) {
        const opts = pool[k];
        obj[k] = opts[Math.floor(rand() * opts.length)];
      }
    }
    let r;
    assert.doesNotThrow(() => { r = validateStartTheme(obj); });
    assert.ok(r.ok === true || r.ok === false);
    if (r.ok) {
      // Only whitelisted keys, re-validation is idempotent, no dirty strings.
      assert.deepEqual(Object.keys(r.value).sort(), ["accent", "background", "density", "layout", "theme", "widgets"]);
      assert.ok(noBannedStrings(r.value), JSON.stringify(r.value));
      const again = validateStartTheme(r.value);
      assert.equal(again.ok, true);
      assert.deepEqual(again.value, r.value, "idempotent");
    }
  }
});

test("re-validation on read: corrupted pref falls back to defaults, no throw", () => {
  for (const s of ["not json", "{", "null", "42", '{"theme":"ice"}', '{"__proto__":{"x":1}}']) {
    let r;
    assert.doesNotThrow(() => { r = validateStartTheme(s); });
    if (!r.ok) {
      assert.deepEqual(r.value, validateStartTheme({}).value);
    }
  }
});

test("clampAccentToAA is deterministic and reaches AA on both schemes", () => {
  assert.ok(contrastRatio(clampAccentToAA("#fffef8", "#f4f2ee"), "#f4f2ee") >= 4.5);
  assert.ok(contrastRatio(clampAccentToAA("#0a0a0a", "#1b1b1f"), "#1b1b1f") >= 4.5);
  assert.equal(clampAccentToAA("#111111", "#f4f2ee"), "#111111"); // already passes
});
