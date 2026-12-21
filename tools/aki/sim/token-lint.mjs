/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * token-lint.mjs — guards the Aki motion tokens so the smoothness audit's
 * findings can't regress silently. It flags, in src/aki and src/zen/aki-v2:
 *   - easing curves that are not one of the four legitimate tokens;
 *   - transition/animation durations (and --*dur* token defs) outside the
 *     80/140/220/360 scale and not on the small known-bespoke allowlist.
 *
 * Run:  node tools/aki/sim/token-lint.mjs            (report, exit 0)
 *       node tools/aki/sim/token-lint.mjs --strict   (exit 1 if any off-token)
 *       node tools/aki/sim/token-lint.mjs --selftest (parser self-check)
 *
 * It is a separate, read-only lint: it does NOT touch the sim's
 * allow.json / baseline.json ratchet. The off-token hits it lists today are
 * the ones already written up in docs/upgrade/review/smoothness-audit.md;
 * once those are resolved, --strict can go into CI to catch new drift.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import assert from "node:assert";
import { ROOT } from "./lib.mjs";

const SCOPE = ["src/aki", "src/zen/aki-v2"];

// Canonical duration scale (ms); 0 covers reduced-motion overrides.
const DUR_OK = new Set([0, 80, 140, 220, 360]);
// Known-legitimate off-scale durations (bespoke/decorative), each documented
// in the smoothness audit: spring 380, load-line draw 600, media wave 800,
// media/data 1000, stagger 30, splash drift 48000. New values are drift.
const DUR_BESPOKE = new Set([30, 380, 600, 800, 1000, 48000]);
// The four legitimate easings (normalised: no spaces, no leading zeros).
const EASE_OK = new Set([
  "cubic-bezier(.16,1,.3,1)", // --ease-out: enter/move/settle
  "cubic-bezier(.7,0,.84,0)", // --ease-in: exit
  "cubic-bezier(.34,1.56,.64,1)", // signature spring fallback
  "cubic-bezier(.6,0,.2,1)", // launch sweep
]);

const normEase = s => s.replaceAll(" ", "").replace(/(^|[(,])0\./g, "$1.");
const toMs = (n, unit) => (unit === "s" ? n * 1000 : n);

// --- Scanning ---------------------------------------------------------------

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "node_modules" && name !== "thumbs") walk(p, out);
    } else {
      out.push(p);
    }
  }
  return out;
}

/** Pure, so --selftest can check it. Returns { ease:[], dur:[] } of off-token hits. */
export function scan(file, text) {
  const ease = [];
  const dur = [];
  text.split("\n").forEach((line, i) => {
    const at = n => ({ file, line: i + 1, text: line.trim().slice(0, 90), value: n });

    // Easings: anywhere (CSS or JS).
    for (const m of line.matchAll(/cubic-bezier\([^)]*\)/g)) {
      if (!EASE_OK.has(normEase(m[0]))) ease.push(at(m[0]));
    }

    // Durations: on transition/animation lines (not *-delay), on --*dur* token
    // defs, and on WAAPI `duration: N` in JS.
    const isMotionCss = /\b(transition|animation)\b/.test(line) && !/delay/.test(line);
    const isDurToken = /--[\w-]*dur[\w-]*\s*:/.test(line);
    const waapi = /\bduration\s*:\s*(\d+(?:\.\d+)?)\b/.exec(line); // JS animate() options
    if (isMotionCss || isDurToken) {
      for (const m of line.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
        const ms = toMs(parseFloat(m[1]), m[2]);
        if (!DUR_OK.has(ms) && !DUR_BESPOKE.has(ms)) dur.push(at(`${m[0]} (${ms}ms)`));
      }
    } else if (waapi) {
      const ms = parseFloat(waapi[1]);
      if (!DUR_OK.has(ms) && !DUR_BESPOKE.has(ms)) dur.push(at(`duration: ${ms}`));
    }
  });
  return { ease, dur };
}

function collect() {
  const ease = [];
  const dur = [];
  for (const root of SCOPE) {
    let files;
    try {
      files = walk(join(ROOT, root));
    } catch (e) {
      continue; // scope dir not on this branch (e.g. rail lives elsewhere)
    }
    for (const f of files.filter(p => /\.(css|m?js)$/.test(p))) {
      const rel = relative(ROOT, f).replaceAll("\\", "/");
      const r = scan(rel, readFileSync(f, "utf8").replaceAll("\r\n", "\n"));
      ease.push(...r.ease);
      dur.push(...r.dur);
    }
  }
  return { ease, dur };
}

// --- Self-check -------------------------------------------------------------

function selftest() {
  assert.equal(normEase("cubic-bezier(0.16, 1, 0.3, 1)"), "cubic-bezier(.16,1,.3,1)");
  // On-token easing + duration: no hits.
  let r = scan("a.css", ".x { transition: opacity 140ms cubic-bezier(.16, 1, .3, 1); }");
  assert.equal(r.ease.length, 0);
  assert.equal(r.dur.length, 0);
  // Off-token easing and duration.
  r = scan("a.css", ".x { transition: transform 160ms cubic-bezier(.2, .8, .2, 1); }");
  assert.equal(r.ease.length, 1);
  assert.equal(r.dur.length, 1);
  // s is converted to ms; 0.15s = 150ms is off-token.
  assert.equal(scan("a.css", "a{transition:opacity 0.15s ease}").dur[0].value, "0.15s (150ms)");
  // 1s = 1000ms is bespoke-allowed; delays are ignored.
  assert.equal(scan("a.css", "a{transition:transform 1s linear}").dur.length, 0);
  assert.equal(scan("a.css", "a{animation-delay:-0.3s}").dur.length, 0);
  // Alternate-scale token def is flagged; canonical def is not.
  assert.equal(scan("t.css", "--aki-dur-2: 180ms;").dur.length, 1);
  assert.equal(scan("t.css", "--dur-fast: 140ms;").dur.length, 0);
  // WAAPI duration in JS.
  assert.equal(scan("a.mjs", "const OPEN = { duration: 360 };").dur.length, 0);
  assert.equal(scan("a.mjs", "el.animate(k, { duration: 500 });").dur.length, 1);
  console.log("selftest ok");
}

// --- CLI --------------------------------------------------------------------

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes("--selftest")) {
    selftest();
    return;
  }
  const { ease, dur } = collect();
  const show = list => list.forEach(h => console.log(`  ${h.file}:${h.line}  ${h.value}`));
  console.log(`Aki motion token lint — scope: ${SCOPE.join(", ")}`);
  console.log(`\nOff-token easings: ${ease.length}`);
  show(ease);
  console.log(`\nOff-token durations: ${dur.length}`);
  show(dur);
  const total = ease.length + dur.length;
  console.log(`\n${total} off-token hit(s). ${total ? "See docs/upgrade/review/smoothness-audit.md." : "All motion on-token."}`);
  if (argv.includes("--strict") && total) process.exitCode = 1;
}

main();
