#!/usr/bin/env node
// One command for the whole local simulation:  node tools/aki/sim/run.mjs
//
//   --layer=1,3        only these layers (1 static+unit, 2 render, 3 logic)
//   --themes=quiet,ring   render only these themes
//   --full             render cut themes with the full matrix too (slow)
//   --strict           KNOWN faults count as failures (use for sign-off)
//   --json=file        also write the results as JSON
//   --prune-baseline   drop baseline.json entries whose hit no longer exists (never adds), so
//                      the allowance can only shrink
//   --update-baseline  rewrite baseline.json from the current grep hits (reviewer only,
//                      after the open faults are reported; the diff shows what changed)
//
// Exit code 1 if any FAIL (or KNOWN with --strict). SKIP and PENDING never pass silently:
// they are counted and listed.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { SIM_DIR } from "./lib.mjs";
import * as l1 from "./layer1-static.mjs";
import * as l2 from "./layer2-render.mjs";
import * as l3 from "./layer3-logic.mjs";

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const flag = (k) => process.argv.includes(`--${k}`);
const layers = (arg("layer") || "1,2,3").split(",");

if (flag("prune-baseline")) {
  const have = new Set(l1.baselineKeys());
  const old = JSON.parse((await import("node:fs")).readFileSync(resolve(SIM_DIR, "baseline.json"), "utf8"));
  const kept = old.filter((k) => have.has(k));
  writeFileSync(resolve(SIM_DIR, "baseline.json"), JSON.stringify(kept, null, 1) + "\n");
  console.log(`baseline.json: ${old.length - kept.length} fixed entr${old.length - kept.length === 1 ? "y" : "ies"} removed, ${kept.length} still open`);
}
if (flag("update-baseline")) {
  const keys = l1.baselineKeys();
  writeFileSync(resolve(SIM_DIR, "baseline.json"), JSON.stringify(keys, null, 1) + "\n");
  console.log(`baseline.json: ${keys.length} open grep hit(s) recorded`);
}

const rows = [];
const t0 = Date.now();
if (layers.includes("1")) rows.push(...(await l1.run()));
if (layers.includes("2")) rows.push(...(await l2.run({ themes: arg("themes")?.split(","), full: flag("full") })));
if (layers.includes("3")) rows.push(...(await l3.run()));

const strict = flag("strict");
const failing = (r) => r.status === "FAIL" || (strict && r.status === "KNOWN");
const mark = { PASS: "PASS   ", FAIL: "FAIL   ", KNOWN: "KNOWN  ", WARN: "WARN   ", SKIP: "SKIP   ", PENDING: "PENDING" };
for (const r of rows) console.log(`${mark[r.status]} ${r.id.padEnd(34)} ${r.detail}`);

const count = (s) => rows.filter((r) => r.status === s).length;
console.log(`\n${rows.length} checks: ${count("PASS")} pass, ${count("FAIL")} FAIL, ${count("KNOWN")} known, ${count("WARN")} warn, ${count("SKIP")} skipped, ${count("PENDING")} pending  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);

console.log("\nNOT simulated here (needs a build or a device):");
const not = [
  ...(layers.includes("1") ? l1.notSimulated : []),
  ...(layers.includes("2") ? l2.notSimulated : []),
  ...(layers.includes("3") ? l3.notSimulated : []),
  "Layer 4: the real Windows build launching with a fresh profile, uBlock Origin actually installed/enabled/allowed in private windows (see docs/upgrade/review/ci-smoke-design.md)",
  "Layer 4: Android emulator job: APK install, uBO ready before first load, file prompt, download, tabs surviving a process kill",
  "Layer 5/6: ad blocking on real YouTube pages: only the owner's device test (docs/upgrade/review/adblock-test.md) decides this",
];
for (const n of not) console.log(`  - ${n}`);

if (arg("json")) writeFileSync(arg("json"), JSON.stringify(rows, null, 1));
const bad = rows.filter(failing);
console.log(bad.length ? `\nRESULT: FAIL (${bad.length} new fault${bad.length > 1 ? "s" : ""}${strict ? ", strict mode" : ""})` : `\nRESULT: no new faults${count("KNOWN") ? ` (${count("KNOWN")} known fault(s) still open; run with --strict to count them)` : ""}`);
process.exit(bad.length ? 1 : 0);
