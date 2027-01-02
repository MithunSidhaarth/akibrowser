/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * smoke.mjs — a whole-browser smoke pass over Marionette: screenshots of
 * startup, a new tab, the four start themes, light/dark, Settings and a
 * private window; the facts worth having for bug-hunting (app info, startup
 * timing, tabs, workspaces, add-ons, Aki/Zen console errors); and an ad-block
 * check. Ported from the Manager's scratchpad harness (qa.mjs + adtest.mjs)
 * into the repo so the QA loop survives any one session.
 *
 * See README.md in this folder for how to launch the build and run this.
 * Short version:
 *   MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 aki.exe --headless -marionette -no-remote \
 *     -profile <throwaway> --window-size=1366,768
 *   node tools/aki/qa/smoke.mjs --out aki-smoke
 *
 * Every step records pass/fail and keeps going. Output: a folder of PNGs plus
 * summary.json (steps, facts, ad). Self-contained — stdlib net/http only, with
 * the same inline Marionette client as rail-check.mjs.
 */

import net from "node:net";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { evaluateAdblock } from "./adblock-verdict.mjs";

// Hostname fragments that mean "an ad/tracking network". Used to assert Aki's
// own chrome UI makes no such request.
const AD_UI_DENYLIST = [
  "doubleclick.net", "googlesyndication.com", "google-analytics.com",
  "googleadservices.com", "adservice.google.com", "pubmatic.com",
  "connect.facebook.net", "facebook.com/tr", "adnxs.com", "scorecardresearch.com",
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

// --- Marionette wire protocol (same client as rail-check.mjs) --------------
// Packets are `<byteLength>:<json>`. Commands [0, id, name, params]; replies
// [1, id, error, result]. The first packet is the server handshake.

function frame(arr) {
  const body = Buffer.from(JSON.stringify(arr), "utf8");
  return Buffer.concat([Buffer.from(`${body.length}:`, "ascii"), body]);
}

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
  return { pkt: JSON.parse(buf.toString("utf8", start, start + len)), rest: buf.subarray(start + len) };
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

  function send(name, params) {
    const id = nextId++;
    sock.write(frame([0, id, name, params || {}]));
    return new Promise((resolve, reject) => waiters.set(id, { resolve, reject }));
  }
  return { sock, handshake, send };
}

export async function client(port) {
  const c = connect(port);
  await c.handshake;
  await c.send("WebDriver:NewSession", { capabilities: {} });
  return {
    close: () => c.sock.end(),
    send: c.send,
    context: v => c.send("Marionette:SetContext", { value: v }),
    js: (script, args = []) => c.send("WebDriver:ExecuteScript", { script, args }),
    shot: () => c.send("WebDriver:TakeScreenshot", { full: false }),
    quit: () => c.send("Marionette:Quit", { flags: ["eForceQuit"] }),
  };
}

// --- The pass ---------------------------------------------------------------

async function run(m, outDir) {
  const steps = [];
  const facts = {};
  const ad = {};
  const png = (name, b64) => fs.writeFileSync(path.join(outDir, name), Buffer.from(b64, "base64"));
  // Run one step; a throw is recorded as FAIL and the pass continues.
  const step = async (name, fn) => {
    try {
      await fn();
      steps.push({ name, pass: true });
      console.log(`PASS  ${name}`);
    } catch (e) {
      steps.push({ name, pass: false, error: String(e && e.message).slice(0, 400) });
      console.log(`FAIL  ${name}  (${e && e.message})`);
    }
  };

  await m.context("chrome");

  await sleep(1500);
  await step("start-early", async () => png("01-start-1500ms.png", await m.shot()));
  await sleep(5000);
  await step("start-late", async () => png("02-start-6500ms.png", await m.shot()));

  // Facts for bug-hunting: app identity, startup timing, chrome geometry, tabs.
  await step("facts", async () => {
    facts.basics = await m.js(`
      const q = s => document.querySelector(s);
      const box = el => { if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
                 opacity: cs.opacity, vis: cs.visibility, display: cs.display }; };
      const top = q('#zen-sidebar-top-buttons');
      const si = Services.startup.getStartupInfo();
      return {
        appName: Services.appinfo.name, version: Services.appinfo.version, vendor: Services.appinfo.vendor,
        buildID: Services.appinfo.appBuildID,
        title: document.title,
        startupMs: { firstPaint: si.firstPaint - si.process, sessionRestored: si.sessionRestored - si.process },
        welcomeStage: document.documentElement.getAttribute('zen-welcome-stage'),
        topButtons: box(top),
        tabs: [...gBrowser.tabs].map(t => ({ label: t.label, url: t.linkedBrowser.currentURI.spec, selected: t.selected, pinned: t.pinned })),
        workspaces: (gZenWorkspaces?.getWorkspaces?.() || []).map(w => w.name),
        newTabURL: (typeof BROWSER_NEW_TAB_URL !== 'undefined') ? BROWSER_NEW_TAB_URL : null,
        theme: Services.prefs.getStringPref('aki.newtab.theme', ''),
        railOn: Services.prefs.getBoolPref('aki.v2.rail', false),
      };`);
  });

  await step("addons", async () => {
    facts.addons = await m.js(`
      const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
      return AddonManager.getAllAddons().then(list => list.filter(a => a.type === 'extension' && !a.isSystem)
        .map(a => ({ id: a.id, name: a.name, version: a.version, active: a.isActive })));`);
  });

  // uBO readiness BEFORE the first page load: is the extension running this
  // early, before newtab / the first external navigation? "Running before the
  // first nav" is the signal the Reviewer accepted; whether its lists were
  // fully compiled before the first byte is a race only a real build can prove,
  // so readyToFilter is left null here (build-verify) rather than faked.
  await step("adblock-ready", async () => {
    ad.ready = await m.js(`
      const { ExtensionParent } = ChromeUtils.importESModule("resource://gre/modules/ExtensionParent.sys.mjs");
      const ext = ExtensionParent.GlobalManager.getExtension("uBlock0@raymondhill.net");
      return { beforeFirstLoad: !!ext, readyToFilter: null };`);
  });

  // A new tab the way a user opens one.
  await step("newtab", async () => {
    await m.js(`gBrowser.selectedTab = gBrowser.addTrustedTab(BROWSER_NEW_TAB_URL);`);
    await sleep(2500);
    png("03-newtab.png", await m.shot());
    facts.newtabURL = await m.js(`return gBrowser.selectedBrowser.currentURI.spec;`);
  });

  // Every start theme.
  for (const t of ["quiet", "launchpad", "columns", "workbench"]) {
    await step("theme-" + t, async () => {
      await m.js(`Services.prefs.setStringPref('aki.newtab.theme', arguments[0]); gBrowser.selectedBrowser.reload();`, [t]);
      await sleep(2500);
      png(`04-theme-${t}.png`, await m.shot());
    });
  }

  // Light vs dark system scheme.
  for (const [n, v] of [["dark", 1], ["light", 0]]) {
    await step("scheme-" + n, async () => {
      await m.js(`Services.prefs.setIntPref('ui.systemUsesDarkTheme', arguments[0]);`, [v]);
      await sleep(1500);
      png(`05-scheme-${n}.png`, await m.shot());
    });
  }
  await step("scheme-reset", () => m.js(`Services.prefs.clearUserPref('ui.systemUsesDarkTheme');`));

  // Settings → Appearance.
  await step("settings", async () => {
    await m.js(`openPreferences('paneZenLooks');`);
    await sleep(2500);
    png("06-settings.png", await m.shot());
    facts.settingsURL = await m.js(`return gBrowser.selectedBrowser.currentURI.spec;`);
  });

  // Errors thrown by Aki/Zen code since startup.
  await step("console", async () => {
    facts.consoleErrors = await m.js(`
      return Services.console.getMessageArray()
        .filter(m => (m instanceof Ci.nsIScriptError) && !(m.flags & Ci.nsIScriptError.warningFlag))
        .map(m => ({ msg: m.errorMessage.slice(0, 300), src: (m.sourceName || '').slice(-90), line: m.lineNumber }))
        .filter(e => /aki|zen|newtab/i.test(e.src + e.msg)).slice(-60);`);
  });

  // Ad-block check. Two reads:
  //   a) uBlock's own state (is it running, is it allowed in private windows).
  //   b) whether the PAGE can reach ad servers.
  // We use fetch() reachability from inside the page, NOT <script onload>:
  // uBlock answers many blocked ad scripts with a harmless stand-in (a
  // "surrogate"/stub) so the page keeps working, and that stub fires onload —
  // so onload says "loaded" even when the real ad was neutralised. A request
  // the blocker cancels makes fetch() reject, so fetch is the honest signal.
  // The page must be the requester (Marionette's own sandbox requests may be
  // invisible to the extension), so we serve a tiny local page that fetches.
  await step("adblock-ublock-state", async () => {
    await m.context("chrome");
    ad.ublock = await m.js(`
      const { ExtensionParent } = ChromeUtils.importESModule("resource://gre/modules/ExtensionParent.sys.mjs");
      const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
      const ext = ExtensionParent.GlobalManager.getExtension("uBlock0@raymondhill.net");
      return AddonManager.getAddonByID("uBlock0@raymondhill.net").then(a => ({
        running: !!ext,
        uuid: ext?.uuid ? 'set' : null,
        privateAllowed: ext?.privateBrowsingAllowed,
        addon: a ? { isActive: a.isActive, userDisabled: a.userDisabled, appDisabled: a.appDisabled } : null,
      }));`);
  });

  await step("adblock-requests", async () => {
    const PAGE = `<!doctype html><title>pending</title><script>
      const hosts = {
        // An ad-SERVING endpoint, not pagead/id (that is a cookie/ID-sync and
        // reaches even on stock Firefox — not an ad-block miss).
        doubleclick: 'https://securepubads.g.doubleclick.net/gampad/ads',
        adservice: 'https://adservice.google.com/adsid/integrator.js',
        pubmatic: 'https://ads.pubmatic.com/AdServer/js/showad.js',
        fbpixel: 'https://connect.facebook.net/en_US/fbevents.js',
        control: 'https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js' };
      const r = {}; let n = 0; const total = Object.keys(hosts).length;
      for (const k in hosts) fetch(hosts[k], { mode: 'no-cors', cache: 'no-store' })
        .then(() => done(k, 'REACHED'), () => done(k, 'blocked'));
      function done(k, v) { r[k] = v; if (++n === total) document.title = JSON.stringify(r); }
      setTimeout(() => { if (n < total) document.title = JSON.stringify(r) + ' timeout'; }, 12000);
    </script>`;
    const srv = http.createServer((q, s) => {
      s.setHeader("content-type", "text/html");
      s.end(PAGE);
    });
    await new Promise(res => srv.listen(8765, "127.0.0.1", res));
    try {
      await m.context("content");
      await m.send("WebDriver:Navigate", { url: "http://127.0.0.1:8765/" });
      await sleep(14000);
      ad.requests = await m.send("WebDriver:GetTitle");
      // REACHED on an ad host = not blocked; the jsdelivr control should REACH.
    } finally {
      srv.close();
    }
  });

  // uBlock's own filter counts, read off its dashboard. A healthy install
  // carries ~100k+ network filters; far fewer means lists didn't load. Open
  // the dashboard as a privileged chrome tab, switch to its content window,
  // open the 3rd-party-filters pane (an iframe), and read its text. Done last
  // of the ad checks because it leaves us inside that iframe.
  const WARN_MIN_NETWORK_FILTERS = 100000;
  await step("adblock-filter-count", async () => {
    await m.context("chrome");
    const host = await m.js(`return WebExtensionPolicy.getByID("uBlock0@raymondhill.net")?.mozExtensionHostname || null;`);
    if (!host) {
      throw new Error("uBlock not found (no extension host)");
    }
    await m.js(
      `gBrowser.selectedTab = gBrowser.addTab("moz-extension://" + arguments[0] + "/dashboard.html",
        { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });`,
      [host]
    );
    await sleep(8000);
    // Find the window showing the dashboard and switch to it.
    await m.context("content");
    for (const h of (await m.send("WebDriver:GetWindowHandles")) || []) {
      await m.send("WebDriver:SwitchToWindow", { handle: h });
      if (((await m.send("WebDriver:GetCurrentURL")) || "").startsWith("moz-extension:")) {
        break;
      }
    }
    await sleep(500);
    await m.js(`document.querySelector('[data-pane="3p-filters.html"]')?.click();`);
    await sleep(4000);
    await m.send("WebDriver:SwitchToFrame", { id: 0 });
    const text = await m.js(`return document.body.innerText.slice(0, 1200);`);
    const num = re => {
      const hit = text.match(re);
      return hit ? parseInt(hit[1].replace(/,/g, ""), 10) : null;
    };
    const networkFilters = num(/([\d,]+)\s+network filters/i);
    const cosmeticFilters = num(/([\d,]+)\s+cosmetic filters/i);
    const low = networkFilters != null && networkFilters < WARN_MIN_NETWORK_FILTERS;
    ad.filters = { networkFilters, cosmeticFilters, low, raw: text }; // set before any throw, so it's saved
    if (low) {
      console.log(`WARN  ad-block network filters low: ${networkFilters} (< ${WARN_MIN_NETWORK_FILTERS})`);
    }
    if (networkFilters == null && cosmeticFilters == null) {
      throw new Error("could not read filter counts from the dashboard (see ad.filters.raw)");
    }
  });

  // No ad in Aki's own UI: the start page and Settings are chrome:// and must
  // make zero ad-network requests. Navigate to each, read resource URLs + any
  // iframe[src], match against the denylist.
  await step("adblock-aki-ui", async () => {
    const hits = [];
    for (const url of ["about:newtab", "about:preferences"]) {
      await m.context("chrome");
      await m.js(`gBrowser.selectedTab = gBrowser.addTrustedTab(arguments[0]);`, [url]);
      await sleep(2500);
      await m.context("content");
      const found = await m.js(
        `const deny = arguments[0];
         const urls = performance.getEntriesByType('resource').map(e => e.name);
         for (const f of document.querySelectorAll('iframe[src]')) urls.push(f.src);
         return urls.filter(u => deny.some(d => u.includes(d)));`,
        [AD_UI_DENYLIST]
      );
      hits.push(...(found || []));
    }
    ad.ownUI = { adHits: hits.length, samples: hits.slice(0, 8) };
  });

  // Turn every collected ad-block fact into a hard pass/fail. THIS is what
  // makes the smoke pass exit nonzero when ad-blocking is broken (QA-1): the
  // collection steps above only gather data, this one is the gate.
  await step("adblock-verdict", async () => {
    const v = evaluateAdblock(ad);
    ad.verdict = v;
    for (const n of v.info || []) {
      console.log(`INFO  ad-block: ${n.code} — ${n.detail}`);
    }
    for (const w of v.warnings) {
      console.log(`WARN  ad-block: ${w.code} — ${w.detail}`);
    }
    if (!v.ok) {
      throw new Error("ad-block FAILED: " + v.failures.map(f => `${f.code} (${f.detail})`).join("; "));
    }
  });

  // Private window last — it takes focus, so nothing after it would be shot.
  await step("private", async () => {
    await m.context("chrome");
    const before = await m.send("WebDriver:GetWindowHandles");
    await m.js(`OpenBrowserWindow({ private: true });`);
    await sleep(3500);
    const after = await m.send("WebDriver:GetWindowHandles");
    const fresh = (after || []).find(h => !(before || []).includes(h));
    if (fresh) {
      await m.send("WebDriver:SwitchToWindow", { handle: fresh });
      await sleep(800);
    }
    png("07-private.png", await m.shot());
  });

  return { steps, facts, ad };
}

// --- CLI --------------------------------------------------------------------

function main() {
  const argv = process.argv.slice(2);
  const flag = (name, def) => {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
  };
  const port = parseInt(flag("--port", "2828"), 10);
  const outDir = path.resolve(flag("--out", "aki-smoke"));
  fs.mkdirSync(outDir, { recursive: true });

  (async () => {
    const m = await client(port);
    let result = { steps: [], facts: {}, ad: {} };
    try {
      result = await run(m, outDir);
    } finally {
      try {
        await m.quit();
      } catch (e) {
        /* already gone */
      }
      m.close();
    }
    const summary = {
      when: new Date().toISOString(),
      port,
      passed: result.steps.every(s => s.pass),
      ...result,
    };
    fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
    const ok = result.steps.filter(s => s.pass).length;
    console.log(`\n${ok}/${result.steps.length} steps passed -> ${path.join(outDir, "summary.json")}`);
    process.exitCode = summary.passed ? 0 : 1;
  })().catch(e => {
    console.error("smoke failed to connect/run:", e && e.message);
    console.error("Is the build running with -marionette and MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1?");
    process.exitCode = 2;
  });
}

// Run as a script, but let other tests import the client.
if (process.argv[1]?.endsWith("smoke.mjs")) {
  main();
}
