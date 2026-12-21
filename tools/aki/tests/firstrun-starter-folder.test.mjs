/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the one "Getting started" folder seeded on first run: exactly one
// folder, once per profile, real Aki surfaces only (no dead/partner links).
// Reads the written code; the real flow needs a build to verify.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../../../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");
const mjs = read("src/zen/welcome/ZenWelcome.mjs");
const startup = read("src/zen/common/modules/ZenStartup.mjs");

const seed = mjs.match(/#seedStarterFolder\(\) \{([\s\S]*?)\n {4}\}/)[1];

test("seeding is gated once-ever and bails when already seeded", () => {
  assert.match(seed, /getBoolPref\(kSeededPref, false\)\) \{\s*return;/);
  assert.match(seed, /"aki\.welcome\.seeded"/);
});

test("the flag is set BEFORE the folder is created", () => {
  const iSet = seed.indexOf("setBoolPref(kSeededPref, true)");
  const iFolder = seed.indexOf("gZenFolders.createFolder");
  assert.ok(iSet > -1 && iFolder > -1);
  assert.ok(iSet < iFolder);
});

test("exactly one folder, plainly named", () => {
  assert.equal((seed.match(/gZenFolders\.createFolder/g) || []).length, 1);
  assert.match(seed, /label: "Getting started"/);
});

test("contents are real Aki surfaces only — no dead/partner/placeholder links", () => {
  const urls = [...seed.matchAll(/"(about:[^"]+)"/g)].map(m => m[1]);
  assert.ok(urls.length >= 1);
  for (const u of urls) {
    assert.ok(u.startsWith("about:preferences"), u);
  }
  // No external, partner, ad, or example links.
  assert.doesNotMatch(seed, /https?:\/\/|example\.|partner|\.crx|utm_/);
  // Lazy tabs so first run stays light.
  assert.match(seed, /createLazyBrowser: true/);
});

test("each lazy tab gets an explicit, distinct label", () => {
  // Both about:preferences URLs load as document.title "Settings", so the
  // labels must be set explicitly or the folder reads as two identical tabs.
  assert.match(seed, /setInitialTabTitle\(tab, label, \{ isContentTitle: true \}\)/);
  assert.match(seed, /label: "Settings"/);
  assert.match(seed, /label: "What Aki keeps private"/);
});

test("finish() seeds the folder once-ever (calls the guarded helper)", () => {
  assert.match(mjs, /this\.#seedStarterFolder\(\);/);
});

test("ZenStartup pre-seeds a replay on an already-seen profile", () => {
  const block = startup.match(
    /if \(seenVersion < kAkiWelcomeVersion\) \{([\s\S]*?)\n {4}\}/
  )[1];
  assert.match(block, /if \(seenVersion > 0\) \{\s*Services\.prefs\.setBoolPref\("aki\.welcome\.seeded", true\);/);
});
