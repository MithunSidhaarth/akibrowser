/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * rail-check.mjs — verifies the Aki v2 Rail against a RUNNING build, over
 * Marionette. The rail logic lives in src/aki/v2/aki-rail.mjs (fold
 * controller, #aki-rail-toggle, Step Aside plate motion) and the folded
 * geometry in src/aki/v2/aki-rail-columns.css. None of it can be verified
 * without a build, so this is the thing we run within minutes of one existing.
 *
 * Launch the build headless with Marionette first, e.g.:
 *   MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 aki.exe -marionette -headless -no-remote \
 *     -profile <throwaway>
 * (port defaults to 2828). Then:
 *   node tools/aki/qa/rail-check.mjs --out aki-rail-qa
 *
 * It sets aki.v2.rail=true (the pref observers in aki-rail.mjs do the rest —
 * no reload needed as long as initRail ran at startup) and runs five checks:
 *   1. rail on -> the rail-owned toggle exists
 *   2. folded vs expanded toolbox width (56 / 236) + no leftover + fixed right edge
 *   3. toggle open/close: screenshot strip + real rAF frame gaps
 *   4. the 1440px breakpoint, and the toggle under a corrupted customization state
 *   5. reduced motion -> the fold commit is instant
 * Output: a folder of screenshots + summary.json with pass/fail per item.
 *
 * Self-check (no build needed):  node tools/aki/qa/rail-check.mjs --selftest
 */

import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert";

const sleep = ms => new Promise(r => setTimeout(r, ms));

// --- Marionette wire protocol ----------------------------------------------
// Packets are `<byteLength>:<json>`. Commands are [0, id, name, params];
// replies [1, id, error, result]. The first packet is the server handshake.

/** Frame one command/reply array for the wire. */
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
    return null; // header not parseable yet, or body not fully arrived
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
        onHandshake(pkt); // the opening handshake object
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
        // ExecuteScript etc. wrap the value as {value: ...}.
        w.resolve(result && typeof result === "object" && "value" in result ? result.value : result);
      }
    }
  });

  function send(name, params) {
    const id = nextId++;
    sock.write(frame([0, id, name, params || {}]));
    return new Promise((resolve, reject) => waiters.set(id, { resolve, reject }));
  }

  return { sock, handshake, send };
}

// --- The client the checks use ---------------------------------------------

async function client(port) {
  const c = connect(port);
  await c.handshake;
  await c.send("WebDriver:NewSession", {});
  await c.send("Marionette:SetContext", { value: "chrome" });
  await c.send("WebDriver:SetTimeouts", { script: 10000 });

  const exec = (script, args = []) => c.send("WebDriver:ExecuteScript", { script, args });
  const execAsync = (script, args = []) => c.send("WebDriver:ExecuteAsyncScript", { script, args });

  return {
    close: () => c.sock.end(),
    exec,
    execAsync,
    screenshot: () => c.send("WebDriver:TakeScreenshot", { full: true, hash: false }),
    setRect: (width, height) => c.send("WebDriver:SetWindowRect", { width, height, x: null, y: null }),
    setBool: (n, v) => exec(`Services.prefs.setBoolPref(arguments[0], arguments[1])`, [n, v]),
    setInt: (n, v) => exec(`Services.prefs.setIntPref(arguments[0], arguments[1])`, [n, v]),
    setStr: (n, v) => exec(`Services.prefs.setStringPref(arguments[0], arguments[1])`, [n, v]),
    clear: n => exec(`try { Services.prefs.clearUserPref(arguments[0]); } catch (e) {}`, [n]),
    click: () => exec(`document.getElementById("aki-rail-toggle")?.click()`),
    // One snapshot of everything the checks look at.
    state: () =>
      exec(`
        const root = document.getElementById("main-window");
        const tb = document.getElementById("navigator-toolbox");
        const card = gBrowser?.selectedBrowser?.closest?.(".browserSidebarContainer");
        const toggle = document.getElementById("aki-rail-toggle");
        return {
          folded: !!(root && root.hasAttribute("aki-rail-folded")),
          animating: document.documentElement.getAttribute("aki-rail-animating"),
          toolboxW: tb ? Math.round(tb.getBoundingClientRect().width) : null,
          pageRight: card ? Math.round(card.getBoundingClientRect().right) : null,
          toggleW: toggle ? Math.round(toggle.getBoundingClientRect().width) : 0,
          still: !!document.querySelector(".aki-rail-still"),
          cardOpacity: card ? card.style.opacity || "" : "",
        };`),
  };
}

/** Wait until no transition is in flight (no [aki-rail-animating], no still). */
async function settle(m, ms = 2500) {
  const t0 = Date.now();
  let s = await m.state();
  while (Date.now() - t0 < ms && (s.animating || s.still)) {
    await sleep(60);
    s = await m.state();
  }
  return s;
}

const near = (a, b, tol = 8) => a != null && Math.abs(a - b) <= tol;

// --- The five checks --------------------------------------------------------

async function run(m, outDir) {
  const results = [];
  const check = async (name, fn) => {
    try {
      const { pass, detail } = await fn();
      results.push({ name, pass, detail });
      console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
    } catch (e) {
      results.push({ name, pass: false, detail: { error: String(e && e.message) } });
      console.log(`FAIL  ${name}  (${e && e.message})`);
    }
  };

  // 1. Turn the rail on; the toggle must appear (it is injected by the PREF
  //    observer, so no reload is needed if initRail ran at startup).
  await check("1 rail on -> toggle present", async () => {
    await m.setInt("aki.v2.rail.fold", 0);
    await m.setBool("aki.v2.rail", true);
    await sleep(250);
    const s = await m.state();
    return { pass: s.toggleW > 0, detail: s };
  });

  // 2. Folded vs expanded geometry. Set the fold pref directly (the instant,
  //    non-animated path) to read stable widths; then click once per direction
  //    to exercise the animated path and confirm nothing is left behind, and
  //    that the page's right edge does not move.
  await check("2 folded/expanded width + clean + fixed right edge", async () => {
    await m.setInt("aki.v2.rail.fold", 1);
    const folded = await settle(m);
    await m.setInt("aki.v2.rail.fold", 2);
    const expanded = await settle(m);

    await m.setInt("aki.v2.rail.fold", 2);
    await settle(m);
    await m.click(); // animate fold
    const afterClose = await settle(m);
    await m.click(); // animate expand
    const afterOpen = await settle(m);

    const pass =
      near(folded.toolboxW, 56) &&
      near(expanded.toolboxW, 236) &&
      folded.folded === true &&
      expanded.folded === false &&
      !afterClose.animating &&
      !afterClose.still &&
      !afterOpen.animating &&
      !afterOpen.still &&
      afterOpen.cardOpacity === "" && // card opacity restored
      near(folded.pageRight, expanded.pageRight, 2); // right edge fixed
    return { pass, detail: { folded, expanded, afterClose, afterOpen } };
  });

  // 3. Motion quality: a screenshot strip of one close, and real frame gaps
  //    from a rAF loop in chrome during a toggle. 60fps => gaps near 16.7ms.
  await check("3 motion: screenshot strip + frame gaps", async () => {
    // Strip: start expanded, fire the toggle (returns before the animation
    // ends), and grab frames from the node side while it plays.
    await m.setInt("aki.v2.rail.fold", 2);
    await settle(m);
    await m.click();
    for (let i = 0; i < 8; i++) {
      const b64 = await m.screenshot();
      fs.writeFileSync(path.join(outDir, `strip-${String(i).padStart(2, "0")}.png`), Buffer.from(b64, "base64"));
      await sleep(55);
    }
    await settle(m);

    // Frame gaps: reset to expanded, then record performance.now() deltas
    // across the next ~650ms while a toggle plays.
    await m.setInt("aki.v2.rail.fold", 2);
    await settle(m);
    const gaps = await m.execAsync(`
      const done = arguments[arguments.length - 1];
      const btn = document.getElementById("aki-rail-toggle");
      const gaps = [];
      let last = performance.now();
      const t0 = last;
      function tick(now) {
        gaps.push(now - last);
        last = now;
        if (now - t0 < 650) { requestAnimationFrame(tick); } else { done(gaps); }
      }
      btn.click();
      requestAnimationFrame(tick);`);
    await settle(m);

    const maxGap = Math.max(...gaps);
    const janky = gaps.filter(g => g > 20).length; // frames slower than ~50fps
    // A soft bar: mostly-smooth. The eyeball check is the strip; this is a number.
    return { pass: maxGap < 50 && janky <= 2, detail: { frames: gaps.length, maxGap: Math.round(maxGap), janky } };
  });

  // 4. The 1440px breakpoint (auto mode), and the toggle surviving a corrupted
  //    toolbar-customization state (the whole point of owning the button).
  await check("4 breakpoint + corrupted customization", async () => {
    await m.setInt("aki.v2.rail.fold", 0); // auto: follow the breakpoint
    await m.setRect(1300, 900);
    await sleep(300);
    const narrow = await settle(m);
    await m.setRect(1600, 900);
    await sleep(300);
    const wide = await settle(m);

    await m.setStr("browser.uiCustomization.state", "{{{ not json");
    await m.setBool("aki.v2.rail", false);
    await sleep(150);
    await m.setBool("aki.v2.rail", true); // rebuilds the toggle under the bad state
    await sleep(250);
    const corrupt = await m.state();
    await m.clear("browser.uiCustomization.state");

    const pass = narrow.folded === true && wide.folded === false && corrupt.toggleW > 0;
    return { pass, detail: { narrow, wide, corrupt } };
  });

  // 5. Reduced motion: the commit must be instant — the folded attribute flips
  //    within the click call, with no animation and nothing left over.
  await check("5 reduced motion -> instant commit", async () => {
    await m.setInt("ui.prefersReducedMotion", 1);
    await m.setInt("aki.v2.rail.fold", 2);
    await settle(m);
    await m.click(); // reduced motion -> tier 3 (commitOnce, no WAAPI)
    const immediate = await m.state(); // read with no wait on purpose
    await m.clear("ui.prefersReducedMotion");
    const pass = immediate.folded === true && !immediate.animating && !immediate.still;
    return { pass, detail: immediate };
  });

  return results;
}

// --- Self-check for the wire parser (runs without a build) ------------------

function selftest() {
  // Incomplete input yields null.
  assert.equal(takePacket(Buffer.from("12:{")), null);
  assert.equal(takePacket(Buffer.alloc(0)), null);

  // Two frames back to back, parsed one at a time.
  const whole = Buffer.concat([frame([1, 1, null, { value: "a" }]), frame([1, 2, null, { value: "b" }])]);
  const a = takePacket(whole);
  assert.deepEqual(a.pkt, [1, 1, null, { value: "a" }]);
  const b = takePacket(a.rest);
  assert.deepEqual(b.pkt, [1, 2, null, { value: "b" }]);
  assert.equal(takePacket(b.rest), null);

  // Framing counts BYTES, not characters (é is two UTF-8 bytes).
  const uni = frame([1, 3, null, { value: "café" }]);
  assert.equal(takePacket(uni).pkt[3].value, "café");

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
  const port = parseInt(flag("--port", "2828"), 10);
  const outDir = path.resolve(flag("--out", "aki-rail-qa"));
  fs.mkdirSync(outDir, { recursive: true });

  (async () => {
    const m = await client(port);
    try {
      const results = await run(m, outDir);
      const summary = { when: new Date().toISOString(), port, results, passed: results.every(r => r.pass) };
      fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
      console.log(`\n${results.filter(r => r.pass).length}/${results.length} passed -> ${path.join(outDir, "summary.json")}`);
      process.exitCode = summary.passed ? 0 : 1;
    } finally {
      m.close();
    }
  })().catch(e => {
    console.error("rail-check failed to connect/run:", e && e.message);
    console.error("Is the build running with -marionette and MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1?");
    process.exitCode = 2;
  });
}

main();
