/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The start page runs as a privileged chrome:// document, so a script that
// slips in would run with browser privileges. Every start-page document must
// carry a CSP that only lets scripts load from chrome:// files, and must not
// use inline scripts or inline event handlers (which that CSP would block).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const DIR = resolve(import.meta.dirname, "../../../src/aki/newtab");
const docs = [
  "aki-newtab.html",
  ...readdirSync(resolve(DIR, "themes"))
    .filter(f => f.endsWith(".html"))
    .map(f => "themes/" + f),
];

function csp(html) {
  const m = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html);
  assert.ok(m, "missing CSP meta tag");
  return Object.fromEntries(
    m[1]
      .split(";")
      .map(d => d.trim().split(/\s+/))
      .filter(d => d[0])
      .map(([name, ...vals]) => [name, vals])
  );
}

for (const file of docs) {
  test(`start page CSP: ${file}`, () => {
    const html = readFileSync(resolve(DIR, file), "utf8");
    const p = csp(html);
    assert.deepEqual(p["script-src"], ["chrome:"], "scripts only from chrome:");
    assert.deepEqual(p["default-src"], ["'none'"]);
    assert.deepEqual(p["object-src"], ["'none'"]);
    assert.ok(!/unsafe-eval/.test(JSON.stringify(p)), "no unsafe-eval");
    assert.ok(!(p["connect-src"] || []).some(v => v === "*" || v === "https:" || v === "http:"), "no wide connect-src");
    // Inline scripts and on*= handlers would be blocked, and are the way in.
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), "inline <script>");
    assert.ok(!/\son[a-z]+\s*=\s*["']/i.test(html), "inline event handler");
  });
}
