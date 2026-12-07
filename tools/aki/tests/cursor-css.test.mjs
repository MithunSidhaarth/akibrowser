/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { SVG, HOTSPOT, cursor, pageCss, chromeCss, startPageCss } from "../../../src/aki/cursor/aki-cursor-css.mjs";

test("cursor images are small, self-contained SVGs", () => {
  for (const [k, svg] of Object.entries(SVG)) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="22" height="22"/, k);
    assert.ok(!/href=|<script|<image/i.test(svg), k + " must not load anything");
    const [x, y] = HOTSPOT[k];
    assert.ok(x >= 0 && x < 22 && y >= 0 && y < 22, k + " hotspot inside image");
  }
});

test("every cursor value has a system fallback", () => {
  assert.match(cursor("arrow", "default"), /^url\("data:image\/svg\+xml,[^"]+"\) 4 3, default$/);
  for (const css of [pageCss(), chromeCss(), startPageCss()]) {
    for (const m of css.matchAll(/cursor: ([^;]+);/g)) {
      assert.match(m[1], /\) \d+ \d+, (default|pointer|text)( !important)?$/, m[1].slice(-40));
    }
  }
});

test("page sheet never uses !important, so a site's own cursor wins", () => {
  assert.ok(!pageCss().includes("!important"));
});

test("chrome sheet only applies with :root[aki-cursor]", () => {
  for (const rule of chromeCss().split("\n").filter((l) => l.includes("{"))) {
    assert.ok(rule.startsWith(":root[aki-cursor]"), rule.slice(0, 60));
  }
});

test("sheets are valid enough to parse: balanced braces", () => {
  for (const css of [pageCss(), chromeCss(), startPageCss()]) {
    assert.equal((css.match(/{/g) || []).length, (css.match(/}/g) || []).length);
  }
});
