/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeVersion,
  compareVersions,
  isNewer,
  isAllowedUrl,
  isAllowedApiUrl,
  pickUpdate,
  UPDATE_PAGE_HOSTS,
  RELEASES_URL,
  takeSetupOptOut,
} from "../aki-update-logic.mjs";

test("takeSetupOptOut reads setup's choice once, then leaves Settings in charge", () => {
  const key = values => ({
    hasValue: n => n in values,
    readIntValue: n => values[n],
    removeValue: n => delete values[n],
  });
  const off = key({ UpdateCheck: 0 });
  assert.equal(takeSetupOptOut(off), true);
  assert.equal(takeSetupOptOut(off), false);
  assert.equal(takeSetupOptOut(key({ UpdateCheck: 1 })), false);
  assert.equal(takeSetupOptOut(key({})), false);
});

test("normalizeVersion strips a leading v and whitespace", () => {
  assert.equal(normalizeVersion("v2.0.1"), "2.0.1");
  assert.equal(normalizeVersion("V2.0.1"), "2.0.1");
  assert.equal(normalizeVersion("  2.0.1 "), "2.0.1");
  assert.equal(normalizeVersion(2.01), ""); // non-string is not a version
});

test("compareVersions orders dotted-numeric versions, trailing zeros equal", () => {
  assert.equal(compareVersions("2.0.1", "2.0.0"), 1);
  assert.equal(compareVersions("2.0.0", "2.0.1"), -1);
  assert.equal(compareVersions("2.0.1", "2.0.1"), 0);
  assert.equal(compareVersions("2.0.1", "2.0.1.0"), 0); // missing part == 0
  assert.equal(compareVersions("v2.1.0", "2.0.9"), 1); // v-prefix + carry
  assert.equal(compareVersions("2.10.0", "2.9.0"), 1); // numeric, not lexical
});

test("isNewer is STRICTLY newer — downgrade protection", () => {
  assert.equal(isNewer("2.0.0", "2.0.1"), true);
  assert.equal(isNewer("2.0.1", "2.0.1"), false); // same is not newer
  assert.equal(isNewer("2.0.1", "2.0.0"), false); // older is never offered
  assert.equal(isNewer("2.0.1", "v2.0.2"), true); // tag form accepted
});

test("isAllowedUrl pins host and scheme; blocks the classic tricks", () => {
  // Allowed: https on an exact pinned host.
  assert.equal(isAllowedUrl("https://github.com/x/y/releases/tag/v2.0.2", UPDATE_PAGE_HOSTS), true);
  // http is refused.
  assert.equal(isAllowedUrl("http://github.com/x", UPDATE_PAGE_HOSTS), false);
  // Lookalike suffix is NOT a match (exact host only).
  assert.equal(isAllowedUrl("https://github.com.evil.com/x", UPDATE_PAGE_HOSTS), false);
  // userinfo trick: real host is evil.com.
  assert.equal(isAllowedUrl("https://github.com@evil.com/x", UPDATE_PAGE_HOSTS), false);
  // A different host entirely.
  assert.equal(isAllowedUrl("https://evil.com/x", UPDATE_PAGE_HOSTS), false);
  // Garbage is not a URL.
  assert.equal(isAllowedUrl("not a url", UPDATE_PAGE_HOSTS), false);
});

test("isAllowedApiUrl only accepts the api.github.com host, and our endpoint passes", () => {
  assert.equal(isAllowedApiUrl(RELEASES_URL), true);
  assert.equal(isAllowedApiUrl("https://api.github.com/repos/a/b/releases"), true);
  assert.equal(isAllowedApiUrl("https://github.com/repos/a/b/releases"), false); // page host, not API
  assert.equal(isAllowedApiUrl("http://api.github.com/x"), false);
  assert.equal(isAllowedApiUrl("https://api.github.com.evil.com/x"), false);
});

test("pickUpdate takes the newest newer release, skipping drafts", () => {
  const cur = "2.0.0";
  const releases = [
    { tag_name: "v2.0.1", draft: false, prerelease: false, html_url: "https://github.com/MithunSidhaarth/akibrowser/releases/tag/v2.0.1" },
    { tag_name: "v2.0.3", draft: true, prerelease: false, html_url: "https://github.com/MithunSidhaarth/akibrowser/releases/tag/v2.0.3" },
    { tag_name: "v2.0.2", draft: false, prerelease: false, html_url: "https://github.com/MithunSidhaarth/akibrowser/releases/tag/v2.0.2" },
  ];
  const got = pickUpdate(releases, cur);
  assert.equal(got.version, "2.0.2"); // 2.0.3 is a draft, skipped
  assert.equal(got.tag, "v2.0.2");
});

test("pickUpdate hides pre-releases unless asked", () => {
  const cur = "2.0.0";
  const releases = [
    { tag_name: "v2.1.0", draft: false, prerelease: true, html_url: "https://github.com/MithunSidhaarth/akibrowser/releases/tag/v2.1.0" },
  ];
  assert.equal(pickUpdate(releases, cur), null); // default: no pre-releases
  assert.equal(pickUpdate(releases, cur, { prereleases: true }).version, "2.1.0");
});

test("pickUpdate never offers same/older, and rejects a non-github page link", () => {
  assert.equal(
    pickUpdate(
      [{ tag_name: "v2.0.0", draft: false, prerelease: false, html_url: "https://github.com/x/y/releases/tag/v2.0.0" }],
      "2.0.0"
    ),
    null
  ); // same version
  assert.equal(
    pickUpdate(
      [{ tag_name: "v3.0.0", draft: false, prerelease: false, html_url: "https://evil.com/release" }],
      "2.0.0"
    ),
    null
  ); // newer but the link is off-host — not surfaced
  assert.equal(pickUpdate("not an array", "2.0.0"), null);
  assert.equal(pickUpdate([null, 7, {}], "2.0.0"), null);
});
