/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import test from "node:test";
import { convertManifest, SHIM_FILE, SHIM_SOURCE } from "../convert-crx.mjs";
import { akiChromeShim } from "../../../src/zen/chrome-compat/AkiChromeConvert.sys.mjs";

const sidePanelExt = {
  manifest_version: 3,
  name: "Notes Panel",
  version: "1.0",
  action: { default_title: "Notes", default_icon: { 16: "i16.png" } },
  background: { service_worker: "sw.js" },
  permissions: ["sidePanel", "offscreen", "storage"],
  side_panel: { default_path: "panel.html" },
  update_url: "https://clients2.google.com/service/update2/crx",
};

test("side_panel becomes sidebar_action and the shim runs first", () => {
  const { manifest: m, needsShim } = convertManifest(sidePanelExt, { geckoId: "x@y" });
  assert.equal(needsShim, true);
  assert.equal(m.side_panel, undefined);
  assert.equal(m.update_url, undefined);
  assert.deepEqual(m.sidebar_action, {
    default_panel: "panel.html", default_title: "Notes", default_icon: { 16: "i16.png" }, open_at_install: false,
  });
  assert.deepEqual(m.background.scripts, [SHIM_FILE, "sw.js"]);
  assert.deepEqual(m.permissions, ["storage"]);
});

test("extensions that use neither API are left alone", () => {
  const { manifest: m, needsShim } = convertManifest(
    { manifest_version: 3, name: "Plain", version: "1", background: { service_worker: "a.js" }, permissions: ["tabs"] },
    { geckoId: "p@y" });
  assert.equal(needsShim, false);
  assert.deepEqual(m.background.scripts, ["a.js"]);
  assert.equal(m.sidebar_action, undefined);
});

test("shim source is a self-contained script", () => {
  assert.match(SHIM_SOURCE, /globalThis\);\n$/);
  // Runs without throwing when no extension API is present.
  new Function(SHIM_SOURCE)();
});

function fakeApi() {
  const calls = [];
  const listeners = [];
  return {
    calls, listeners,
    sidebarAction: {
      setPanel: async (o) => calls.push(["setPanel", o]),
      getPanel: async () => "moz-extension://x/panel.html",
      open: async () => calls.push(["open"]),
      toggle: async () => calls.push(["toggle"]),
      close: async () => calls.push(["close"]),
    },
    action: { onClicked: { addListener: (f) => listeners.push(f) } },
    runtime: { getURL: (p) => "moz-extension://x/" + p },
  };
}

test("chrome.sidePanel maps onto sidebarAction", async () => {
  const api = fakeApi();
  const root = { browser: api };
  akiChromeShim(root);
  await root.chrome.sidePanel.setOptions({ path: "p2.html", tabId: 4 });
  await root.chrome.sidePanel.open({ windowId: 1 });
  await root.chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  api.listeners[0]();
  assert.deepEqual(api.calls, [["setPanel", { tabId: 4, panel: "p2.html" }], ["open"], ["toggle"]]);
  assert.deepEqual(await root.chrome.sidePanel.getPanelBehavior(), { openPanelOnActionClick: true });
  assert.equal(typeof root.skipWaiting, "function");
});

test("chrome.offscreen creates one hidden frame in the background page", async () => {
  const api = fakeApi();
  const appended = [];
  const frame = {
    hidden: false, src: "", removed: false,
    addEventListener: (_t, f) => setTimeout(f, 0),
    remove() { this.removed = true; },
  };
  const root = {
    browser: api,
    document: { createElement: () => frame, documentElement: { appendChild: (f) => appended.push(f) } },
  };
  akiChromeShim(root);
  assert.equal(root.chrome.offscreen.Reason.CLIPBOARD, "CLIPBOARD");
  await root.chrome.offscreen.createDocument({ url: "off.html", reasons: ["CLIPBOARD"], justification: "x" });
  assert.equal(frame.src, "moz-extension://x/off.html");
  assert.equal(frame.hidden, true);
  assert.equal(await root.chrome.offscreen.hasDocument(), true);
  assert.equal((await api.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] })).length, 1);
  await assert.rejects(root.chrome.offscreen.createDocument({ url: "off.html" }));
  await root.chrome.offscreen.closeDocument();
  assert.equal(frame.removed, true);
  assert.equal(await root.chrome.offscreen.hasDocument(), false);
});
