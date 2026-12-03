/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { chromeUA, baseDomain, resolveOverride } from "../ua-overrides.mjs";

const overrides = JSON.parse(readFileSync(new URL("../../../src/zen/chrome-compat/chrome-ua-overrides.json", import.meta.url)));

test("starter list is valid JSON with sites", () => {
  assert.ok(overrides.sites && Object.keys(overrides.sites).length >= 3);
});

test("chromeUA builds a plausible desktop Chrome UA", () => {
  const ua = chromeUA("131.0.0.0", "Linux");
  assert.match(ua, /Chrome\/131\.0\.0\.0 Safari\/537\.36/);
  assert.match(ua, /X11; Linux x86_64/);
});

test("baseDomain handles subdomains and two-level TLDs", () => {
  assert.equal(baseDomain("web.whatsapp.com"), "whatsapp.com");
  assert.equal(baseDomain("a.b.example.co.uk"), "example.co.uk");
  assert.equal(baseDomain("meet.google.com"), "google.com");
});

test("resolveOverride matches exact host and base domain", () => {
  assert.ok(resolveOverride("meet.google.com", overrides, "Windows").includes("Chrome/"));
  // subdomain of a listed base domain
  assert.ok(resolveOverride("foo.chatgpt.com", overrides));
  assert.equal(resolveOverride("example.org", overrides), null);
});

test("a full UA string override is returned verbatim", () => {
  const o = { chromeVersion: "131.0.0.0", sites: { "x.test": "Mozilla/5.0 custom" } };
  assert.equal(resolveOverride("x.test", o), "Mozilla/5.0 custom");
});
