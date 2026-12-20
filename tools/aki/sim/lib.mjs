// Shared helpers for the Aki simulation harness (tools/aki/sim).
// Plain node, no dependencies. Every layer returns an array of results.
//
// Status words (one per result):
//   PASS     check ran and held
//   FAIL     check ran and found a NEW fault (exit code 1)
//   KNOWN    check failed but the fault is listed in known-faults.json
//            (already reported to the Manager; --strict turns these into FAIL)
//   WARN     heuristic hint, needs a human look; never fails the run
//   SKIP     could not run here (tool missing); says why
//   PENDING  the code under test does not exist yet; will run once it does
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFileSync, existsSync } from "node:fs";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const SIM_DIR = resolve(ROOT, "tools/aki/sim");

export function loadJSON(file, fallback) {
  try { return JSON.parse(readFileSync(file, "utf8")); } catch { return fallback; }
}

export const config = loadJSON(resolve(SIM_DIR, "config.json"), {});
const known = new Map((loadJSON(resolve(SIM_DIR, "known-faults.json"), []) || []).map((k) => [k.id, k.reason]));

/** Make one result row. id is "<layer>:<what>", used to match known-faults.json. */
export function res(id, status, detail = "") {
  if (status === "FAIL" && known.has(id)) return { id, status: "KNOWN", detail: `${detail} [known: ${known.get(id)}]` };
  return { id, status, detail };
}

export const exists = (p) => existsSync(resolve(ROOT, p));
