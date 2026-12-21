/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
// Every Fluent id the customization pane asks for at runtime must exist in
// zen-settings.ftl — no missing strings. Build-time guard; the pane itself
// needs a build to verify.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GROUPS,
  DIALS,
  ACCENTS,
  PRESET_IDS,
} from "../../../src/aki/customize/aki-customize-model.mjs";

const ftl = readFileSync(
  new URL("../../../locales/en-US/browser/browser/zen-settings.ftl", import.meta.url),
  "utf8"
);
const has = id => new RegExp(`^${id} =`, "m").test(ftl);

test("every customize Fluent id resolves", () => {
  const ids = [
    "aki-customize-header",
    "aki-customize-lede",
    "aki-customize-presets-label",
    "aki-customize-reset",
    "aki-customize-reset-all",
    "aki-customize-edited",
  ];
  for (const id of PRESET_IDS) {
    ids.push(`aki-customize-preset-${id}`, `aki-customize-preset-${id}-tag`);
  }
  for (const g of GROUPS) {
    ids.push(`aki-customize-group-${g}`);
  }
  for (const d of DIALS) {
    ids.push(`aki-customize-dial-${d.id}`, `aki-customize-dial-${d.id}-desc`);
    if (d.kind === "enum") {
      for (const o of d.options) {
        ids.push(`aki-customize-opt-${d.id}-${o.id}`);
      }
    }
  }
  for (const a of ACCENTS) {
    ids.push(`aki-customize-accent-${a.id}`);
  }
  const missing = ids.filter(id => !has(id));
  assert.deepEqual(missing, [], `missing Fluent ids: ${missing.join(", ")}`);
});
