/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Guards the First run contract (docs/upgrade/design/features/firstrun.html).
// It reads the written code; the real flow needs a build to verify.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../../../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");
const mjs = read("src/zen/welcome/ZenWelcome.mjs");
const css = read("src/zen/welcome/zen-welcome.css");
const ftl = read("locales/en-US/browser/browser/zen-welcome.ftl");

test("four steps in the order ads, import, spaces, look", () => {
  const ids = [...mjs.matchAll(/^\s{6}id: "(\w+)",$/gm)].map(m => m[1]);
  assert.deepEqual(ids, ["ads", "import", "spaces", "look"]);
});
test("ad step is honest and not shouted", () => {
  assert.match(ftl, /stops ads and trackers before they load/);
  assert.match(ftl, /zen-welcome-block-ads-no-note = Tracking protection stays on\./);
  assert.doesNotMatch(ftl, /ad-free|<strong>|\bYES\b|\bNO\b/);
  assert.doesNotMatch(ftl, /!/);
});
test("Esc skips, Back starts at step 2, last button is Open Aki", () => {
  assert.match(mjs, /event\.key === "Escape"/);
  assert.match(mjs, /this\.#back\.hidden = index < 1/);
  assert.match(ftl, /aki-firstrun-open = Open Aki/);
});
test("motion is 80-360 ms, compositor-only, no timers", () => {
  for (const [, ms] of mjs.matchAll(/const k(?:In|Out) = (\d+)/g)) {
    assert.ok(+ms >= 80 && +ms <= 360, ms);
  }
  assert.doesNotMatch(mjs, /setInterval|setTimeout/);
  for (const [, ms] of css.matchAll(/transition: transform (\d+)ms/g)) {
    assert.ok(+ms >= 80 && +ms <= 360, ms);
  }
  assert.doesNotMatch(css, /transition:[^;]*(width|height|margin|top|left|filter|background)/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
test("progress is a 4-segment progressbar", () => {
  assert.match(mjs, /role="progressbar" aria-valuemin="1" aria-valuemax="4"/);
  assert.equal((mjs.match(/<html:span><html:i><\/html:i><\/html:span>/g) || []).length, 4);
});
test("Skip setup is on every step and does the same as Esc; the bar has an accessible name", () => {
  assert.match(ftl, /aki-firstrun-skip-setup = Skip setup/);
  assert.match(ftl, /aki-firstrun-step = Step \{ \$n \} of \{ \$total \}/);
  assert.match(mjs, /aki-fr-skipall"\)\s*\.addEventListener\("click", \(\) => this\.finish\(\)\)/);
  assert.match(mjs, /setAttributes\(bar, "aki-firstrun-step"/);
});
