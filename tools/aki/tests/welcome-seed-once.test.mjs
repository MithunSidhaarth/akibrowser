/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the once-ever profile-seeding fix for the duplicate "aki basics"
// folder bug. The welcome screen may replay (version bump / always-show), so
// #applyChoices() must seed only once per profile. Reads the written code;
// the real flow needs a build to verify.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../../../", import.meta.url);
const mjs = readFileSync(new URL("src/zen/welcome/ZenWelcome.mjs", root), "utf8");
const startup = readFileSync(
  new URL("src/zen/common/modules/ZenStartup.mjs", root),
  "utf8"
);

// Isolate the #applyChoices body so order assertions are local to it.
const body = mjs.match(/async #applyChoices\(\) \{([\s\S]*?)\n {4}\}/)[1];

test("seeding is gated by the aki.welcome.seeded pref and bails when seen", () => {
  assert.match(body, /"aki\.welcome\.seeded"/);
  assert.match(body, /if \(Services\.prefs\.getBoolPref\(kSeededPref, false\)\) \{\s*return;/);
});

test("the flag is set BEFORE any seeding (folder + essentials)", () => {
  const iSet = body.indexOf("setBoolPref(kSeededPref, true)");
  const iFolder = body.indexOf("gZenFolders.createFolder");
  const iPin = body.indexOf("#pinEssentials");
  assert.ok(iSet > -1 && iFolder > -1 && iPin > -1);
  assert.ok(iSet < iFolder, "flag set before folder create");
  assert.ok(iSet < iPin, "flag set before pinning essentials");
});

test("still exactly one createFolder call", () => {
  assert.equal((body.match(/gZenFolders\.createFolder/g) || []).length, 1);
});

// A replay on a profile that already saw a prior welcome version (seenVersion
// > 0) must be pre-marked seeded in ZenStartup, so the replay does not add a
// second folder. (zen.welcome-screen.seen is set true before the welcome
// loads, so it can't distinguish first-run from replay; seenVersion can.)
test("ZenStartup pre-seeds a version-bump replay on an already-seen profile", () => {
  const block = startup.match(
    /if \(seenVersion < kAkiWelcomeVersion\) \{([\s\S]*?)\n {4}\}/
  )[1];
  assert.match(block, /if \(seenVersion > 0\) \{\s*Services\.prefs\.setBoolPref\("aki\.welcome\.seeded", true\);/);
});
