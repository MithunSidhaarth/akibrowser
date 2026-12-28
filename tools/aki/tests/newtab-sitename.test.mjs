/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Start-page tiles used to label sites with host.split(".")[0], which produced
// "Bbc", "En" (from en.wikipedia.org) and "Github". AkiData.siteName replaces
// that. This runs the SHIPPED siteName (extracted from aki-start-data.js).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const src = readFileSync(
  resolve(import.meta.dirname, "../../../src/aki/newtab/aki-start-data.js"),
  "utf8"
);
const m = /const SITE_NAMES = \{[\s\S]*?\n {2}function siteName\(url\) \{[\s\S]*?\n {2}\}/.exec(src);
assert.ok(m, "could not extract siteName() from aki-start-data.js");
// URL is a Node global, so the extracted code runs as-is.
const siteName = new Function(`${m[0]}; return siteName;`)();

test("siteName gives real names, not host.split fragments", () => {
  assert.equal(siteName("https://en.wikipedia.org/wiki/Web_browser"), "Wikipedia");
  assert.equal(siteName("bbc.com"), "BBC");
  assert.equal(siteName("https://github.com/"), "GitHub");
  assert.equal(siteName("https://archive.org/"), "Archive");
  assert.equal(siteName("docs.google.com"), "Google");
  assert.equal(siteName("www.youtube.com"), "YouTube");
});

test("siteName handles a two-part public suffix", () => {
  assert.equal(siteName("https://example.co.uk/"), "Example");
});

test("siteName no longer produces the old mangled labels", () => {
  assert.notEqual(siteName("en.wikipedia.org"), "En");
  assert.notEqual(siteName("bbc.com"), "Bbc");
  assert.notEqual(siteName("github.com"), "Github");
});

test("siteName is robust to odd input", () => {
  assert.equal(siteName(""), "");
  assert.equal(siteName("localhost:3000"), "Localhost");
  assert.equal(typeof siteName(null), "string");
});
