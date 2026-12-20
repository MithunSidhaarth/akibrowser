// Logic sim for the desktop ad-block health check (plan item N1, release gate condition 1:
// "cannot silently fail: it repairs, or tells the user").
//
// Targets the pure logic in src/aki/v2/aki-v2-logic.mjs (adblockSnapshot, adblockHealth,
// ADBLOCK_WARNINGS). Where Gecko would feed it data, the scenarios feed it plain objects
// and inject the failures (add-on missing, disabled, not running, private grant missing,
// a read that throws). These are REQUIRED behaviours from the gate, not a copy of the
// current code: a scenario that fails is an open fault (see known-faults.json).
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { ROOT } from "../lib.mjs";

export const name = "adblock-health";
export const looksFor = "adblockHealth() exported from src/aki/v2/aki-v2-logic.mjs";
export const scenarioCount = 7;
const MODULE = "src/aki/v2/aki-v2-logic.mjs";

// The module exists on main without the health check; report PENDING until it is added.
export function find() {
  try { return /export function adblockHealth\b/.test(readFileSync(`${ROOT}/${MODULE}`, "utf8")) ? MODULE : null; } catch { return null; }
}

const addon = (over = {}) => ({ isActive: true, userDisabled: false, ...over });
const perms = (allowed) => ({ permissions: allowed ? ["internal:privateBrowsingAllowed"] : [] });

export const scenarios = (m) => [
  { name: "removed: warns and offers install", run: async () => {
    const h = m.adblockHealth(m.adblockSnapshot(null, null));
    assert.equal(h.state, "missing"); assert.equal(h.fix, "install");
    assert.equal(typeof m.ADBLOCK_WARNINGS.missing, "string");
  } },
  { name: "turned off by the user (normal_installed): honest 'off', no warning, no repair, no loop", run: async () => {
    // Every add-on event re-runs the check, so a "fix" here would fight the user forever.
    const snap = m.adblockSnapshot(addon({ isActive: false, userDisabled: true }), perms(true));
    for (let i = 0; i < 3; i++) {
      const h = m.adblockHealth(snap);
      assert.equal(h.state, "off"); assert.equal(h.fix, null, "offers a repair for a deliberate choice");
    }
    assert.equal(m.ADBLOCK_WARNINGS.off, undefined);
  } },
  { name: "installed but not running (blocklisted, broke on update): warns", run: async () => {
    const h = m.adblockHealth(m.adblockSnapshot(addon({ isActive: false }), perms(true)));
    assert.equal(h.state, "broken"); assert.equal(typeof m.ADBLOCK_WARNINGS.broken, "string");
  } },
  { name: "running and allowed in private windows: ok, no warning", run: async () => {
    const h = m.adblockHealth(m.adblockSnapshot(addon(), perms(true)));
    assert.equal(h.state, "ok"); assert.equal(m.ADBLOCK_WARNINGS[h.state], undefined);
  } },
  { name: "running but NOT allowed in private windows: must warn (gate condition 1)", run: async () => {
    const h = m.adblockHealth(m.adblockSnapshot(addon(), perms(false)));
    assert.notEqual(h.state, "ok", "reported ok while private windows are unfiltered");
    assert.equal(typeof m.ADBLOCK_WARNINGS[h.state], "string", `no user-facing warning for state "${h.state}"`);
  } },
  { name: "a read that throws is 'unknown', never 'not installed'", run: async () => {
    assert.equal(typeof m.readHealth, "function", "export an async readHealth(getAddon, getPerms) so read failures can be tested");
    const boom = async () => { throw new Error("AddonManager not ready"); };
    const a = await m.readHealth(boom, async () => perms(true));
    assert.equal(a.state, "unknown"); assert.equal(m.ADBLOCK_WARNINGS.unknown, undefined);
    const p = await m.readHealth(async () => addon(), boom);
    assert.equal(p.state, "unknown");
  } },
  { name: "warning copy is plain: names uBlock Origin, no '!', no overclaim", run: async () => {
    for (const [state, text] of Object.entries(m.ADBLOCK_WARNINGS)) {
      assert.match(text, /uBlock Origin/, state);
      assert.doesNotMatch(text, /!|all ads|every ad|100%|zero ads/i, state);
    }
  } },
];
