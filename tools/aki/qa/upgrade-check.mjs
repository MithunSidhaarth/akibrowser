/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * upgrade-check.mjs — verifies the one-time default-space-fill MIGRATION
 * against REAL builds, over Marionette. The migration lives in
 * src/zen/spaces/ZenSpaceManager.mjs (#migrateDefaultSpaceFill, gated by the
 * pref aki.spaces.default-fill-migrated) and its pure matcher in
 * src/zen/aki-v2/aki-default-fill.mjs. Unit tests cover the matcher; this is
 * the only thing that proves the end-to-end upgrade on a real profile.
 *
 * It runs in two phases against two builds, driven by upgrade-run.ps1:
 *
 *   --phase seed   (against the OLD, pre-migration build)
 *     Re-themes the three default spaces (icon rocket/briefcase/heart) to the
 *     EXACT old 0.35 dawn fill, and adds one custom-themed space that the
 *     migration must leave alone. Then quits the browser CLEANLY so the
 *     workspace store is flushed to the profile on disk.
 *
 *   --phase assert (against the NEW build, launched on a COPY of that profile)
 *     Asserts the migration ran on upgrade:
 *       1. aki.spaces.default-fill-migrated == true
 *       2. the three default spaces no longer carry the old fill (empty theme)
 *       3. the chrome background reads paper/graphite, not the pink dawn fill
 *       4. the custom-themed space is untouched
 *     Writes a screenshot + summary.json.
 *
 * The seed shapes are checked against the SHIPPING matcher in a self-check that
 * needs no build:   node tools/aki/qa/upgrade-check.mjs --selftest
 *
 * Launch recipe (upgrade-run.ps1 does this for you):
 *   MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 aki.exe -marionette -headless -no-remote \
 *     -profile <throwaway>
 */

import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert";
import { fileURLToPath } from "node:url";

import {
  isOldSeededDawnFill,
  DAWN_SEED,
} from "../../../src/zen/aki-v2/aki-default-fill.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));

// The three default spaces by persistent icon basename, each with the dawn
// seed colour #createFirstRunWorkspaces used. Mirrors DAWN_SEED order.
const DEFAULT_ICON_COLOR = {
  "rocket.svg": DAWN_SEED[0], // Job
  "briefcase.svg": DAWN_SEED[1], // Work
  "heart.svg": DAWN_SEED[2], // Home
};

/** The exact old seeded dawn fill for a colour, as v1.2 stored it. */
function oldSeedTheme(c) {
  return {
    opacity: 0.35,
    gradientColors: [
      {
        c,
        isCustom: false,
        algorithm: "",
        isPrimary: true,
        lightness: Math.round((Math.max(...c) / 255) * 100),
        type: "explicit-lightness",
      },
    ],
  };
}

/** A clearly user-customised theme: different opacity, custom flag, non-dawn
 * colour. Any one of those already makes isOldSeededDawnFill false; all three
 * make it robust to a future tightening of the matcher. */
function customTheme() {
  return {
    opacity: 0.6,
    gradientColors: [
      {
        c: [10, 20, 30],
        isCustom: true,
        algorithm: "",
        isPrimary: true,
        lightness: Math.round((30 / 255) * 100),
        type: "explicit-lightness",
      },
    ],
  };
}

// --- Marionette wire protocol ----------------------------------------------
// Packets are `<byteLength>:<json>`. Commands are [0, id, name, params];
// replies [1, id, error, result]. The first packet is the server handshake.

function frame(arr) {
  const body = Buffer.from(JSON.stringify(arr), "utf8");
  return Buffer.concat([Buffer.from(`${body.length}:`, "ascii"), body]);
}

/** Pull one whole packet off the front of `buf`. null if not all here yet. */
function takePacket(buf) {
  const colon = buf.indexOf(0x3a); // ":"
  if (colon < 0) {
    return null;
  }
  const len = parseInt(buf.toString("ascii", 0, colon), 10);
  const start = colon + 1;
  if (!Number.isFinite(len) || buf.length < start + len) {
    return null;
  }
  const pkt = JSON.parse(buf.toString("utf8", start, start + len));
  return { pkt, rest: buf.subarray(start + len) };
}

function connect(port) {
  const sock = net.connect(port, "127.0.0.1");
  const waiters = new Map();
  let buf = Buffer.alloc(0);
  let nextId = 1;
  let onHandshake;
  const handshake = new Promise(res => (onHandshake = res));

  sock.on("data", chunk => {
    buf = Buffer.concat([buf, chunk]);
    let r;
    while ((r = takePacket(buf))) {
      buf = r.rest;
      const pkt = r.pkt;
      if (!Array.isArray(pkt)) {
        onHandshake(pkt);
        continue;
      }
      const [, id, err, result] = pkt;
      const w = waiters.get(id);
      if (!w) {
        continue;
      }
      waiters.delete(id);
      if (err) {
        w.reject(new Error(err.message || err.error || JSON.stringify(err)));
      } else {
        w.resolve(result && typeof result === "object" && "value" in result ? result.value : result);
      }
    }
  });
  // A clean quit closes the socket; don't let that reject the whole run.
  sock.on("error", () => {});

  function send(name, params) {
    const id = nextId++;
    sock.write(frame([0, id, name, params || {}]));
    return new Promise((resolve, reject) => waiters.set(id, { resolve, reject }));
  }

  return { sock, handshake, send };
}

async function client(port) {
  const c = connect(port);
  await c.handshake;
  await c.send("WebDriver:NewSession", {});
  await c.send("Marionette:SetContext", { value: "chrome" });
  await c.send("WebDriver:SetTimeouts", { script: 20000 });
  const execAsync = (script, args = []) => c.send("WebDriver:ExecuteAsyncScript", { script, args });
  return {
    close: () => c.sock.end(),
    exec: (script, args = []) => c.send("WebDriver:ExecuteScript", { script, args }),
    execAsync,
    screenshot: () => c.send("WebDriver:TakeScreenshot", { full: true, hash: false }),
    // Clean shutdown (full app-shutdown path) so stores flush to disk. Ignore
    // the lack of reply — the socket closes as the browser goes down.
    quit: () => c.send("Marionette:Quit", { flags: ["eAttemptQuit"] }).catch(() => {}),
  };
}

// --- Phase: seed (run against the OLD build) -------------------------------

async function seed(m, outDir) {
  const report = await m.execAsync(`
    const done = arguments[arguments.length - 1];
    const SEED = ${JSON.stringify(DEFAULT_ICON_COLOR)};
    const CUSTOM = ${JSON.stringify(customTheme())};
    function oldFill(c) {
      return {
        opacity: 0.35,
        gradientColors: [{
          c, isCustom: false, algorithm: "", isPrimary: true,
          lightness: Math.round((Math.max.apply(null, c) / 255) * 100),
          type: "explicit-lightness",
        }],
      };
    }
    (async () => {
      const W = globalThis.gZenWorkspaces;
      if (!W) { done({ error: "gZenWorkspaces missing (not an Aki build?)" }); return; }
      const seeded = [];
      for (const ws of W.getWorkspaces()) {
        const base = (ws.icon || "").split("/").pop();
        if (SEED[base]) {
          ws.theme = oldFill(SEED[base]);
          W.saveWorkspace(ws);
          seeded.push({ name: ws.name, uuid: ws.uuid, icon: base });
        }
      }
      // A separate, user-themed space the migration must NOT touch. dontChange
      // (3rd arg) avoids tab churn / a workspace switch.
      const custom = await W.createAndSaveWorkspace("QA Custom", undefined, true);
      custom.theme = CUSTOM;
      W.saveWorkspace(custom);
      done({ seeded, custom: { name: custom.name, uuid: custom.uuid } });
    })().catch(e => done({ error: String((e && e.message) || e) }));
  `);

  if (report.error) {
    throw new Error("seed failed: " + report.error);
  }
  if (report.seeded.length !== 3) {
    throw new Error(`seed expected 3 default spaces, found ${report.seeded.length}: ${JSON.stringify(report.seeded)}`);
  }
  fs.writeFileSync(path.join(outDir, "seed-report.json"), JSON.stringify(report, null, 2));
  console.log(`seeded ${report.seeded.length} default spaces + 1 custom (${report.custom.uuid})`);
  // Give the store its propagate tick, then quit cleanly to flush to disk.
  await sleep(800);
  await m.quit();
  await sleep(1500);
  return report;
}

// --- Phase: assert (run against the NEW build on a COPY of that profile) ----

// Chroma: how far a colour is from grey. Paper (~245,245,245) and graphite
// (~30,30,30) are near 0; the pink dawn fill [238,127,192] is ~111.
function chroma(rgb) {
  return Math.max(...rgb) - Math.min(...rgb);
}
function parseRGB(s) {
  const m = /rgba?\(([^)]+)\)/.exec(s || "");
  if (!m) {
    return null;
  }
  const parts = m[1].split(",").map(x => parseFloat(x));
  if (parts.length < 3 || parts.some(n => Number.isNaN(n))) {
    return null;
  }
  // Fully transparent -> no paint here; treat as "nothing to judge".
  if (parts.length >= 4 && parts[3] === 0) {
    return null;
  }
  return [parts[0], parts[1], parts[2]];
}

async function runAssert(m, outDir) {
  const results = [];
  const add = (name, pass, detail) => {
    results.push({ name, pass, detail });
    console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
  };

  const snap = await m.exec(`
    const W = globalThis.gZenWorkspaces;
    const spaces = (W ? W.getWorkspaces() : []).map(ws => ({
      name: ws.name,
      uuid: ws.uuid,
      icon: (ws.icon || "").split("/").pop(),
      theme: ws.theme ? { opacity: ws.theme.opacity, gradientColors: ws.theme.gradientColors || [] } : null,
    }));
    const win = getComputedStyle(document.getElementById("main-window"));
    const root = getComputedStyle(document.documentElement);
    const tb = document.getElementById("navigator-toolbox");
    return {
      migrated: Services.prefs.getBoolPref("aki.spaces.default-fill-migrated", false),
      spaces,
      colors: {
        mainWindowBg: win.backgroundColor,
        toolboxBg: tb ? getComputedStyle(tb).backgroundColor : "",
        lwtAccent: root.getPropertyValue("--lwt-accent-color").trim(),
        zenMainBg: root.getPropertyValue("--zen-main-browser-background").trim(),
        akiBg: root.getPropertyValue("--aki-bg").trim(),
        lwtheme: document.documentElement.getAttribute("lwtheme"),
      },
    };
  `);

  // 1. The once-only migration pref is set.
  add("1 default-fill-migrated pref is true", snap.migrated === true, { migrated: snap.migrated });

  const defaults = snap.spaces.filter(s => DEFAULT_ICON_COLOR[s.icon]);
  const custom = snap.spaces.find(s => s.name === "QA Custom");

  // 2. The three default spaces no longer carry the old fill — empty theme.
  const stillOld = defaults.filter(s => isOldSeededDawnFill(s.theme));
  const notEmpty = defaults.filter(s => s.theme && (s.theme.gradientColors || []).length !== 0);
  add(
    "2 three defaults cleared to empty theme",
    defaults.length === 3 && stillOld.length === 0 && notEmpty.length === 0,
    { found: defaults.length, stillOld: stillOld.map(s => s.name), notEmpty: notEmpty.map(s => s.name) }
  );

  // 3. The chrome reads paper/graphite, not the pink dawn fill. Heuristic:
  //    every painted chrome colour is near-grey (low chroma). The authoritative
  //    confirmation is the screenshot — this is the number next to it.
  const painted = [snap.colors.mainWindowBg, snap.colors.toolboxBg, snap.colors.lwtAccent, snap.colors.zenMainBg, snap.colors.akiBg]
    .map(parseRGB)
    .filter(Boolean);
  const pink = painted.filter(rgb => chroma(rgb) > 24);
  add(
    "3 chrome is paper/graphite, not pink (chroma heuristic + screenshot)",
    pink.length === 0,
    { colors: snap.colors, pinkish: pink }
  );

  // 4. The custom-themed space was left untouched.
  add(
    "4 custom space untouched",
    !!custom && (custom.theme?.gradientColors || []).length === 1 && !isOldSeededDawnFill(custom.theme),
    { custom }
  );

  const b64 = await m.screenshot();
  fs.writeFileSync(path.join(outDir, "after-upgrade.png"), Buffer.from(b64, "base64"));

  return results;
}

// --- Self-check (no build needed) ------------------------------------------

function selftest() {
  // Wire parser: incomplete -> null; byte-counted framing.
  assert.equal(takePacket(Buffer.from("12:{")), null);
  const uni = frame([1, 3, null, { value: "café" }]);
  assert.equal(takePacket(uni).pkt[3].value, "café");

  // The seed shapes must match / miss the SHIPPING matcher, or the whole test
  // proves nothing. Each default seed is the exact old fill; custom is not.
  for (const c of Object.values(DEFAULT_ICON_COLOR)) {
    assert.equal(isOldSeededDawnFill(oldSeedTheme(c)), true, `seed ${c} should match`);
  }
  assert.equal(isOldSeededDawnFill(customTheme()), false, "custom must not match");
  assert.equal(isOldSeededDawnFill({ opacity: 0.5, gradientColors: [] }), false, "empty must not match");

  // Chroma heuristic: paper/graphite pass, pink dawn fails.
  assert.ok(chroma([245, 245, 246]) <= 24, "paper is neutral");
  assert.ok(chroma([28, 28, 30]) <= 24, "graphite is neutral");
  assert.ok(chroma([238, 127, 192]) > 24, "dawn pink is not neutral");
  assert.deepEqual(parseRGB("rgba(0, 0, 0, 0)"), null, "transparent -> nothing to judge");
  assert.deepEqual(parseRGB("rgb(28, 28, 30)"), [28, 28, 30]);

  console.log("selftest ok");
}

// --- CLI --------------------------------------------------------------------

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes("--selftest")) {
    selftest();
    return;
  }
  const flag = (name, def) => {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
  };
  const phase = flag("--phase", "");
  const port = parseInt(flag("--port", "2828"), 10);
  const outDir = path.resolve(flag("--out", "aki-upgrade-qa"));
  fs.mkdirSync(outDir, { recursive: true });

  if (phase !== "seed" && phase !== "assert") {
    console.error("usage: upgrade-check.mjs --phase seed|assert [--out dir] [--port 2828]");
    console.error("   or: upgrade-check.mjs --selftest");
    process.exitCode = 2;
    return;
  }

  (async () => {
    const m = await client(port);
    try {
      if (phase === "seed") {
        await seed(m, outDir);
        console.log("seed phase done (browser quit cleanly).");
        process.exitCode = 0;
        return;
      }
      const results = await runAssert(m, outDir);
      const summary = { when: new Date().toISOString(), phase, port, results, passed: results.every(r => r.pass) };
      fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
      console.log(`\n${results.filter(r => r.pass).length}/${results.length} passed -> ${path.join(outDir, "summary.json")}`);
      await m.quit();
      process.exitCode = summary.passed ? 0 : 1;
    } finally {
      m.close();
    }
  })().catch(e => {
    console.error("upgrade-check failed to connect/run:", e && e.message);
    console.error("Is the build running with -marionette and MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1?");
    process.exitCode = 2;
  });
}

// Only run the CLI when invoked directly (not when imported by a test).
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main();
}
