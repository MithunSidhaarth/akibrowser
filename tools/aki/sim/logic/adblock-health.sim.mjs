// Logic sim for the ad-block health check (plan item N1, release gate condition 1:
// "cannot silently fail: it repairs, or tells the user").
//
// CONTRACT the module under test must satisfy (Dev 1: match this, or add a thin adapter):
//   export function createAdblockHealth({ addons, prefs, now })
//     -> { check(): Promise<Result> }
//   addons: { get(id), install(localSource), enable(id), allowPrivate(id), update(id) }  (see fakes.mjs)
//   prefs : { getBool(key, default), setBool(key, value) }
//   Result: { state, repaired: string[], updateStale: boolean, message: string }
//   state is one of: "ok" | "repaired" | "off-by-choice" | "needs-user" | "unavailable"
//   check() must never throw. The user's own opt-out lives in pref "aki.adblock.opt-out".
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import assert from "node:assert/strict";
import { ROOT } from "../lib.mjs";
import { FakeAddons, FakePrefs } from "./fakes.mjs";

export const name = "adblock-health";
export const looksFor = "src/**/*adblock*health* (or env AKI_ADBLOCK_HEALTH=path)";
const UBO = "uBlock0@raymondhill.net";

export function find() {
  if (process.env.AKI_ADBLOCK_HEALTH) return process.env.AKI_ADBLOCK_HEALTH;
  const hit = (dir) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) { const r = hit(p); if (r) return r; }
      else if (/adblock.*health|health.*adblock/i.test(n) && /\.m?js$/.test(n) && !/\.test\.|\.sim\./.test(n)) return relative(ROOT, p).replaceAll("\\", "/");
    }
    return null;
  };
  try { return hit(join(ROOT, "src")); } catch { return null; }
}

function make(mod, setup) {
  const addons = new FakeAddons();
  const prefs = new FakePrefs();
  setup?.({ addons, prefs });
  return { addons, prefs, health: mod.createAdblockHealth({ addons, prefs, now: () => 0 }) };
}

export const scenarios = (mod) => [
  { name: "healthy: ok, changes nothing", run: async () => {
    const { addons, health } = make(mod, ({ addons }) => addons.seed(UBO));
    const r = await health.check();
    assert.equal(r.state, "ok"); assert.deepEqual(addons.mutations(), []);
  } },
  { name: "missing: installs from a LOCAL bundled source, never the network", run: async () => {
    const { addons, health } = make(mod);
    const r = await health.check();
    assert.ok(["repaired", "ok"].includes(r.state), `state ${r.state}`);
    const [, src] = addons.calls.find(([n]) => n === "install") || [];
    assert.ok(src, "no install call"); assert.doesNotMatch(String(src), /^https?:/i, "installed from the network");
  } },
  { name: "disabled by accident: re-enabled and reported", run: async () => {
    const { addons, health } = make(mod, ({ addons }) => addons.seed(UBO, { userDisabled: true }));
    const r = await health.check();
    assert.equal(r.state, "repaired"); assert.equal((await addons.get(UBO)).userDisabled, false);
  } },
  { name: "not allowed in private windows: fixed", run: async () => {
    const { addons, health } = make(mod, ({ addons }) => addons.seed(UBO, { privateAllowed: false }));
    await health.check();
    assert.equal((await addons.get(UBO)).privateAllowed, true);
  } },
  { name: "user opted out: respected, no repair, no nagging", run: async () => {
    const { addons, health } = make(mod, ({ addons, prefs }) => { addons.seed(UBO, { userDisabled: true }); prefs.setBool("aki.adblock.opt-out", true); });
    const r = await health.check();
    assert.equal(r.state, "off-by-choice"); assert.deepEqual(addons.mutations(), []);
  } },
  { name: "repair fails: tells the user, does not throw", run: async () => {
    const { addons, health } = make(mod);
    addons.failInstall = true;
    const r = await health.check();
    assert.ok(["unavailable", "needs-user"].includes(r.state), `state ${r.state}`);
    assert.ok(r.message && r.message.length > 10, "no message for the user");
  } },
  { name: "enable fails: tells the user, does not throw", run: async () => {
    const { addons, health } = make(mod, ({ addons }) => addons.seed(UBO, { userDisabled: true }));
    addons.failEnable = true;
    const r = await health.check();
    assert.ok(["unavailable", "needs-user"].includes(r.state), `state ${r.state}`);
  } },
  { name: "offline: update fails but blocking stays ok, marked stale", run: async () => {
    const { addons, health } = make(mod, ({ addons }) => addons.seed(UBO));
    addons.failUpdate = true;
    const r = await health.check();
    assert.equal(r.state, "ok"); assert.equal(r.updateStale, true);
  } },
  { name: "idempotent: a second check after repair changes nothing", run: async () => {
    const { addons, health } = make(mod);
    await health.check(); const n = addons.mutations().length;
    await health.check();
    assert.equal(addons.mutations().length, n);
  } },
  { name: "message copy: plain, no exclamation mark, no overclaim", run: async () => {
    const { addons, health } = make(mod);
    addons.failInstall = true;
    const r = await health.check();
    assert.doesNotMatch(r.message, /!|all ads|every ad|100%|zero ads/i);
  } },
];
export const scenarioCount = 10;
