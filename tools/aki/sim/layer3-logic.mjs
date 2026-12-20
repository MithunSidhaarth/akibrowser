// Layer 3: logic simulation. Runs the real pure-logic modules in node against fake
// Gecko objects, with failure injection (offline, add-on removed/disabled, update fails).
//
// Each file in logic/*.sim.mjs exports:
//   name        shown in the table
//   find()      path of the module under test, relative to the repo root, or null if
//               it has not been written yet (-> PENDING, never a silent pass)
//   scenarios(mod, fakes) -> [{ name, run: async () => void }]  (throw to fail)
// Point a sim at new code by editing its find(), or set the env var it names.
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, SIM_DIR, res, exists } from "./lib.mjs";

export const notSimulated = [
  "Real Gecko behaviour: AddonManager, policies.json, Services.prefs and JSActors are replaced by fakes, so a pass proves the logic, not the integration",
  "Kotlin / Android logic (PromptDelegate, permission flow, session restore, readiness gate): needs the Android toolchain, see ci-smoke-design.md",
];

export async function run() {
  const out = await selfTest();
  const dir = resolve(SIM_DIR, "logic");
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sim.mjs")).sort()) {
    const sim = await import(pathToFileURL(resolve(dir, f)).href);
    const target = sim.find();
    if (!target || !exists(target)) {
      out.push(res(`logic:${sim.name}`, "PENDING", `module not written yet (looked for ${sim.looksFor}); ${sim.scenarioCount} scenarios ready`));
      continue;
    }
    let mod;
    try { mod = await import(pathToFileURL(resolve(ROOT, target)).href); } catch (e) {
      out.push(res(`logic:${sim.name}`, "FAIL", `could not import ${target}: ${e.message.split("\n")[0]}`));
      continue;
    }
    for (const sc of sim.scenarios(mod)) {
      try { await sc.run(); out.push(res(`logic:${sim.name}:${sc.name}`, "PASS", "")); }
      catch (e) { out.push(res(`logic:${sim.name}:${sc.name}`, "FAIL", String(e.message).split("\n")[0])); }
    }
  }
  return out;
}

/** Run each sim against its reference spec so a broken scenario cannot hide behind PENDING. */
export async function selfTest() {
  const out = [];
  const ref = await import(pathToFileURL(resolve(SIM_DIR, "logic/adblock-health.reference.mjs")).href);
  const sim = await import(pathToFileURL(resolve(SIM_DIR, "logic/adblock-health.sim.mjs")).href);
  for (const sc of sim.scenarios(ref)) {
    try { await sc.run(); out.push(null); } catch (e) { out.push(`${sc.name}: ${e.message.split("\n")[0]}`); }
  }
  const bad = out.filter(Boolean);
  return [res("logic:harness-selftest", bad.length ? "FAIL" : "PASS", bad.length ? bad.join("; ") : `${out.length} adblock scenarios satisfiable by the reference spec`)];
}
