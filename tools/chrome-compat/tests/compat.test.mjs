/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import test from "node:test";
import { checkManifest } from "../check-manifest.mjs";
import { convertManifest, deriveGeckoId } from "../convert-crx.mjs";

// A typical MV3 Chrome extension (e.g. an ad blocker) with several issues.
const chromeMV3 = {
  manifest_version: 3,
  name: "Sample Blocker",
  version: "1.2.3",
  key: "MIIBIjAN...",
  background: { service_worker: "sw.js", type: "module" },
  permissions: ["declarativeNetRequest", "offscreen", "tabs", "sidePanel"],
  declarative_net_request: { rule_resources: [{ id: "rules", enabled: true, path: "r.json" }] },
  web_accessible_resources: [{ resources: ["inject.js"], matches: ["<all_urls>"] }],
  side_panel: { default_path: "panel.html" },
};

test("checker flags real blockers, and offscreen/sidePanel as shimmed", () => {
  const { findings, loadable } = checkManifest(chromeMV3);
  assert.equal(loadable, true);
  assert.ok(findings.some((f) => f.where === "permissions:offscreen" && f.level === "autofix"));
  assert.ok(findings.some((f) => f.where === "permissions:sidePanel" && f.level === "autofix"));
  const dbg = checkManifest({ ...chromeMV3, permissions: ["debugger"] });
  assert.equal(dbg.loadable, false);
  assert.ok(dbg.findings.some((f) => f.where === "permissions:debugger" && f.level === "blocker"));
  assert.ok(findings.some((f) => f.where.includes("service_worker") && f.level === "autofix"));
  assert.ok(findings.some((f) => f.where === "web_accessible_resources" && f.level === "warning"));
  assert.ok(findings.some((f) => f.where === "declarative_net_request"));
});

test("a clean MV2 extension loads with no blockers", () => {
  const mv2 = {
    manifest_version: 2,
    name: "Clean Tool",
    version: "0.1",
    browser_specific_settings: { gecko: { id: "clean@example.com" } },
    background: { scripts: ["bg.js"] },
    permissions: ["storage", "tabs", "https://*/*"],
  };
  const { summary, loadable } = checkManifest(mv2);
  assert.equal(loadable, true);
  assert.equal(summary.blocker, 0);
  assert.equal(summary.autofix, 0);
});

test("missing gecko id is auto-fixable, not a blocker", () => {
  const { findings } = checkManifest({ manifest_version: 3, name: "X", version: "1", background: { scripts: ["b.js"] } });
  const idF = findings.find((f) => f.where.includes("gecko.id"));
  assert.ok(idF && idF.level === "autofix");
});

test("converter rewrites service worker, adds id, drops key", () => {
  const { manifest, changes } = convertManifest(chromeMV3);
  // The sidePanel/offscreen shim runs before the extension's own worker.
  assert.deepEqual(manifest.background, { scripts: ["aki-chrome-shim.js", "sw.js"], type: "module" });
  assert.ok(!("service_worker" in manifest.background));
  assert.ok(!("key" in manifest));
  assert.ok(manifest.browser_specific_settings.gecko.id.endsWith("@akibrowser.chrome-compat"));
  assert.ok(changes.length >= 3);
  // input not mutated
  assert.ok("key" in chromeMV3);
  assert.ok(chromeMV3.background.service_worker === "sw.js");
});

test("derived id is stable and valid-looking", () => {
  const a = deriveGeckoId({ name: "Sample Blocker", version: "1.2.3" });
  const b = deriveGeckoId({ name: "Sample Blocker", version: "1.2.3" });
  assert.equal(a, b);
  assert.match(a, /^[a-z0-9-]+-[0-9a-f]{8}@akibrowser\.chrome-compat$/);
});

test("after conversion the checker has no autofix findings left", () => {
  const { manifest } = convertManifest(chromeMV3);
  const { summary } = checkManifest(manifest);
  assert.equal(summary.autofix, 0);
  // offscreen/sidePanel are shimmed now, so nothing blocks this one.
  assert.equal(summary.blocker, 0);
});
