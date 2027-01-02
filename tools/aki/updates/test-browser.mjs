/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Runs the real browser against a local update host: which folder it asks for,
 * what an empty list, a 404 and a web page do, whether our shipped policy stops
 * the "couldn't update automatically" popup, and one whole update.
 *
 *   node tools/aki/updates/test-browser.mjs <aki folder> <out dir of test-updater.mjs> <version>
 *
 * GitHub's Windows runner only: it edits the given Aki folder. The local host is
 * set with the AppUpdateURL policy, so nothing ever reaches the real one.
 */

import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { akiPoliciesOnly } from "../../../src/aki/settings/aki-policy-banner-logic.mjs";
import { client } from "../qa/smoke.mjs";

const [akiArg, swappedArg, version] = process.argv.slice(2);
if (process.env.GITHUB_ACTIONS !== "true" || process.platform !== "win32" || !version) {
  console.error("Usage (GitHub's Windows runner only): test-browser.mjs <aki folder> <test update dir> <version>");
  process.exit(2);
}
const aki = resolve(akiArg);
const swapped = resolve(swappedArg);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shipped = JSON.parse(readFileSync("src/zen/distribution/policies.json", "utf8")).policies;
const { DisableAppUpdate: _off, ...updaterOn } = shipped;

// --- The local update host ---------------------------------------------------
const EMPTY = '<?xml version="1.0"?>\n<updates></updates>\n';
const mar = readFileSync(join(swapped, "update.mar"));
let answer = { status: 200, type: "text/xml", body: EMPTY };
let hits = [];
const host = http.createServer((req, res) => {
  hits.push(req.url);
  if (req.url === "/old/update.mar") {
    res.writeHead(302, { Location: `http://localhost:${port}/files/update.mar` }).end();
  } else if (req.url === "/files/update.mar") {
    // BITS, the Windows downloader Gecko uses, asks for ranges.
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
    const from = range ? Number(range[1]) : 0;
    const to = range?.[2] ? Math.min(Number(range[2]), mar.length - 1) : mar.length - 1;
    const head = { "Content-Type": "application/octet-stream", "Accept-Ranges": "bytes", "Content-Length": to - from + 1 };
    if (range) head["Content-Range"] = `bytes ${from}-${to}/${mar.length}`;
    res.writeHead(range ? 206 : 200, head).end(req.method === "HEAD" ? undefined : mar.subarray(from, to + 1));
  } else {
    res.writeHead(answer.status, { "Content-Type": answer.type }).end(answer.body);
  }
});
await new Promise(r => host.listen(0, "127.0.0.1", r));
const port = host.address().port;
const AppUpdateURL = `http://127.0.0.1:${port}/updates/browser/%BUILD_TARGET%/%CHANNEL%/update.xml`;

// --- The browser ---------------------------------------------------------------
const newProfile = () => {
  const dir = mkdtempSync(join(tmpdir(), "aki-profile-"));
  // Marionette turns the updater off unless told not to; that would hide everything.
  writeFileSync(join(dir, "user.js"), [
    'user_pref("remote.prefs.recommended", false);',
    'user_pref("app.update.disabledForTesting", false);',
    'user_pref("app.update.log", true);',
    'user_pref("aki.update.check.enabled", false);',
  ].join("\n"));
  return dir;
};
async function start(policies, profile = newProfile()) {
  writeFileSync(join(aki, "distribution", "policies.json"), JSON.stringify({ policies }));
  const child = spawn(join(aki, "aki.exe"), ["--headless", "-marionette", "-no-remote", "-profile", profile], {
    env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1" },
    stdio: "ignore",
  });
  return { child, profile, m: await attach() };
}
async function attach() {
  for (let i = 0; i < 90; i++) {
    const up = await new Promise(r => {
      const s = http.get({ host: "127.0.0.1", port: 2828, timeout: 1000 });
      s.on("error", e => r(e.code !== "ECONNREFUSED")).on("response", () => r(true)).on("timeout", () => s.destroy());
    });
    if (up) {
      await sleep(3000);
      const m = await client(2828);
      await m.context("chrome");
      return m;
    }
    await sleep(1000);
  }
  throw new Error("the browser did not start");
}
async function stop({ m }) {
  await m.quit().catch(() => {});
  m.close();
  for (let i = 0; i < 30 && running(); i++) await sleep(1000);
}
const running = () => spawnSync("tasklist", ["/FI", "IMAGENAME eq aki.exe"], { encoding: "utf8" }).stdout.includes("aki.exe");

/** `count` background checks, exactly as the timer does them, and what the user saw. */
const checks = (m, count) =>
  m.js(
    `return (async () => {
      const aus = Cc["@mozilla.org/updates/update-service;1"].getService(Ci.nsIApplicationUpdateService);
      const { AppMenuNotifications } = ChromeUtils.importESModule("resource://gre/modules/AppMenuNotifications.sys.mjs");
      const errors = [];
      const seen = (s, t, d) => errors.push(d);
      Services.obs.addObserver(seen, "update-error");
      for (let i = 0; i < arguments[0]; i++) {
        await aus.QueryInterface(Ci.nsITimerCallback).notify(null);
        await new Promise(r => setTimeout(r, 300));
      }
      Services.obs.removeObserver(seen, "update-error");
      return {
        off: aus.disabled,
        last: errors.at(-1) ?? "none",
        counted: Services.prefs.getIntPref("app.update.backgroundErrors", 0),
        popup: AppMenuNotifications.notifications.map(n => n.id).filter(id => id.startsWith("update-")).join() || "none",
        policies: Services.policies.getActivePolicies(),
      };
    })();`,
    [count]
  );

let failures = 0;
const check = (name, ok, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${detail}`);
};

try {
  let b = await start({ ...updaterOn, AppUpdateURL });
  const ask = async (name, reply, popup) => {
    answer = reply;
    hits = [];
    await b.m.js('Services.prefs.clearUserPref("app.update.backgroundErrors");');
    const r = await checks(b.m, 10);
    check(name, r.popup === popup && hits.length >= 10,
      `${hits.length} requests, ${r.counted} errors counted, last "${r.last}", popup: ${r.popup}`);
  };
  console.log("Updater on (10 checks each):");
  await ask("empty list", { status: 200, type: "text/xml", body: EMPTY }, "none");
  console.log(`      The browser asks for: ${hits[0]}`);
  await ask("404", { status: 404, type: "text/html", body: "<h1>Not found<br></h1>" }, "update-manual");
  await stop(b);
  b = await start({ ...updaterOn, AppUpdateURL });
  await ask("web page instead of a list", { status: 200, type: "text/html", body: "<!doctype html><p>Hi<br>" }, "update-manual");
  await stop(b);

  console.log("\nWith the policies we now ship:");
  hits = [];
  answer = { status: 404, type: "text/html", body: "" };
  b = await start({ ...shipped, AppUpdateURL });
  const r = await checks(b.m, 10);
  check("popup fix", r.off && !hits.length && r.popup === "none" && r.counted === 0,
    `${hits.length} requests, ${r.counted} errors counted, popup: ${r.popup}`);
  delete r.policies.AppUpdateURL; // only this test sets it
  check("no 'managed by your organization' banner", akiPoliciesOnly(r.policies), JSON.stringify(Object.keys(r.policies)));
  await stop(b);

  console.log("\nA whole update, downloaded through a redirect:");
  copyFileSync(join(swapped, "updater.exe"), join(aki, "updater.exe"));
  // A complete update first removes every file this list names, which is right for
  // a full update but would leave nothing after our one-file one.
  rmSync(join(aki, "precomplete"));
  hits = [];
  answer = {
    status: 200,
    type: "text/xml",
    body: `<?xml version="1.0"?>
<updates><update type="minor" displayVersion="99.0" appVersion="99.0" platformVersion="999.0" buildID="99990101000000" detailsURL="http://127.0.0.1:${port}/">
<patch type="complete" URL="http://127.0.0.1:${port}/old/update.mar" hashFunction="sha512" hashValue="00" size="${mar.length}"/>
</update></updates>`,
  };
  b = await start({ ...updaterOn, AppUpdateURL });
  await checks(b.m, 1);
  let state = "";
  for (let i = 0; i < 90 && !/^(applied|pending|failed)/.test(state); i++) {
    await sleep(2000);
    state = await b.m.js(`const um = Cc["@mozilla.org/updates/update-manager;1"].getService(Ci.nsIUpdateManager);
      return um.internal?.readyUpdate?.state ?? um.internal?.downloadingUpdate?.state ?? "";`);
  }
  const end = await b.m.js(`const { AppMenuNotifications } = ChromeUtils.importESModule("resource://gre/modules/AppMenuNotifications.sys.mjs");
    return AppMenuNotifications.notifications.map(n => n.id).join() || "none";`);
  check("downloaded through the redirect", /^(applied|pending)/.test(state) && hits.includes("/files/update.mar"),
    `state "${state}", popup: ${end}, requests ${[...new Set(hits)].join(" ")}`);
  await stop(b);
  check("nothing installed before a restart", !existsSync(join(aki, "app.txt")), "app.txt absent");
  b = await start({ ...updaterOn, AppUpdateURL }, b.profile);
  for (let i = 0; i < 60 && !existsSync(join(aki, "app.txt")); i++) await sleep(1000);
  check("installed by the restart", existsSync(join(aki, "app.txt")) && readFileSync(join(aki, "app.txt"), "utf8") === "new", "app.txt is there");
  await stop(b);
} catch (e) {
  failures++;
  console.log(`FAIL  ${e.stack}`);
} finally {
  // Only ever this runner's own test browser.
  spawnSync("taskkill", ["/F", "/IM", "aki.exe"]);
  host.close();
}
console.log(failures ? `\n${failures} case(s) FAILED` : `\nAll cases passed (version ${version})`);
process.exit(failures ? 1 : 0);
