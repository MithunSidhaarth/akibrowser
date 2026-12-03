/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Parse a Chromium-family "Bookmarks" file (Chrome, Edge, Brave, Chromium,
 * Vivaldi, Opera) into a flat list of { title, url, folder }.
 *
 * AkiBrowser does NOT need this at runtime: Gecko's built-in migration
 * (MigrationUtils / ChromeProfileMigrator, which Zen already extends in
 * src/zen/migration/) imports bookmarks, history and passwords from these
 * browsers directly. This helper exists to (a) let us test the data shape with
 * sample data here, and (b) give a dependency-free fallback/export path.
 * See docs/chrome-import.md.
 */

export function parseBookmarks(json) {
  const data = typeof json === "string" ? JSON.parse(json) : json;
  const out = [];
  const roots = data?.roots || {};
  const walk = (node, folder) => {
    if (!node) return;
    if (node.type === "folder") {
      const f = folder ? `${folder}/${node.name}` : node.name;
      for (const c of node.children || []) walk(c, f);
    } else if (node.type === "url") {
      out.push({ title: node.name || "", url: node.url || "", folder: folder || "" });
    }
  };
  for (const key of Object.keys(roots)) walk(roots[key], "");
  return out;
}
