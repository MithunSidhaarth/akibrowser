/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseBookmarks } from "../parse-chrome-bookmarks.mjs";

test("parses a sample Chrome Bookmarks file into a flat list with folders", () => {
  const json = readFileSync(new URL("./sample-chrome-profile/Bookmarks", import.meta.url), "utf8");
  const items = parseBookmarks(json);
  assert.equal(items.length, 3);
  const byTitle = Object.fromEntries(items.map((i) => [i.title, i]));
  assert.equal(byTitle.Example.url, "https://example.com/");
  assert.equal(byTitle.Example.folder, "Bookmarks bar");
  assert.equal(byTitle.Docs.folder, "Bookmarks bar/Work");
  assert.equal(byTitle.News.folder, "Other bookmarks");
});
