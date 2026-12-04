/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiBrowser Chrome-extension converter.
 *
 * Takes an unpacked Chrome extension directory (or an already-parsed manifest)
 * and produces a Gecko-compatible manifest by applying the mechanical fixes
 * that check-manifest.mjs marks "autofix":
 *   - add browser_specific_settings.gecko.id if missing (derived, stable);
 *   - rewrite an MV3 background service_worker into background.scripts;
 *   - drop the Chrome-only "key" and "update_url" fields;
 *   - map side_panel to sidebar_action and add a shim for chrome.sidePanel and
 *     chrome.offscreen (src/zen/chrome-compat/AkiChromeConvert.sys.mjs, shared
 *     with the browser's Web Store installer).
 * It never edits the extension's own JavaScript; APIs with no Gecko
 * counterpart stay unsupported — run check-manifest.mjs and read its blockers.
 *
 * This file is pure data-in/data-out so it can be unit tested. The CRX
 * download/unpack/repack flow is described in docs/chrome-extensions.md; we do
 * not bundle a CRX downloader because fetching from the Chrome Web Store is
 * subject to Google's terms and the user must choose to do it.
 *
 * Library:  import { convertManifest, deriveGeckoId } from "./convert-crx.mjs";
 */

import { createHash } from "node:crypto";
import { applyChromeApiShims, SHIM_FILE, SHIM_SOURCE } from "../../src/zen/chrome-compat/AkiChromeConvert.sys.mjs";

export { SHIM_FILE, SHIM_SOURCE };

/**
 * Derive a stable, valid Gecko add-on id from the extension's name.
 * Gecko ids are either an email-like string or a GUID; we use the email form.
 */
export function deriveGeckoId(manifest, seed = "") {
  const base = (manifest.name || "extension")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "extension";
  const hash = createHash("sha256")
    .update((manifest.name || "") + "\u0000" + (manifest.version || "") + "\u0000" + seed)
    .digest("hex")
    .slice(0, 8);
  return `${base}-${hash}@akibrowser.chrome-compat`;
}

/**
 * Convert a Chrome manifest object to a Gecko-compatible one.
 * Returns { manifest, changes, needsShim }. When needsShim is true, write
 * SHIM_SOURCE into the package as SHIM_FILE.
 * The input object is not mutated.
 */
export function convertManifest(input, { geckoId, strictMinVersion } = {}) {
  const m = structuredClone(input);
  const changes = [];

  // 1. Gecko add-on id.
  const existing = m.browser_specific_settings?.gecko?.id || m.applications?.gecko?.id;
  if (!existing) {
    const id = geckoId || deriveGeckoId(m);
    m.browser_specific_settings = m.browser_specific_settings || {};
    m.browser_specific_settings.gecko = {
      ...(m.browser_specific_settings.gecko || {}),
      id,
    };
    if (strictMinVersion) {
      m.browser_specific_settings.gecko.strict_min_version = String(strictMinVersion);
    }
    changes.push(`Added browser_specific_settings.gecko.id = ${id}`);
  }

  // 2. MV3 background service worker -> event-page scripts.
  if (m.background?.service_worker) {
    const sw = m.background.service_worker;
    const type = m.background.type; // "module" | undefined
    if (!m.background.scripts) {
      m.background = { scripts: [sw], ...(type ? { type } : {}) };
      changes.push(`Rewrote background.service_worker "${sw}" to background.scripts (event page). Service-worker-only globals must be adapted by hand.`);
    } else {
      delete m.background.service_worker;
      changes.push("Removed background.service_worker; kept existing background.scripts.");
    }
  }

  // 3. Drop the Chrome-only id-pinning "key".
  if ("key" in m) {
    delete m.key;
    changes.push('Removed Chrome-only "key" field (Gecko derives the origin from the add-on id).');
  }
  if ("update_url" in m) {
    delete m.update_url;
    changes.push('Removed "update_url" (it points at Google\'s updater).');
  }

  // 4. Side panel / offscreen: map and shim.
  const shim = applyChromeApiShims(m);
  changes.push(...shim.changes);

  return { manifest: m, changes, needsShim: shim.needsShim };
}

async function main(argv) {
  const dir = argv[2];
  if (!dir) {
    console.error("usage: node convert-crx.mjs path/to/unpacked-extension [--write]");
    return 2;
  }
  const { readFileSync, writeFileSync, existsSync, copyFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const mfPath = join(dir, "manifest.json");
  if (!existsSync(mfPath)) {
    console.error(`No manifest.json in ${dir}`);
    return 2;
  }
  const input = JSON.parse(readFileSync(mfPath, "utf8"));
  const { manifest, changes, needsShim } = convertManifest(input);
  for (const c of changes) console.log("~ " + c);
  if (!changes.length) console.log("No mechanical changes needed.");
  if (argv.includes("--write")) {
    copyFileSync(mfPath, mfPath + ".chrome.bak");
    writeFileSync(mfPath, JSON.stringify(manifest, null, 2) + "\n");
    if (needsShim) writeFileSync(join(dir, SHIM_FILE), SHIM_SOURCE);
    console.log(`\nWrote Gecko manifest to ${mfPath} (original backed up as manifest.json.chrome.bak).`);
    console.log("Load it with about:debugging > This Firefox > Load Temporary Add-on, or zip it to an .xpi and sign it.");
  } else {
    console.log("\n(dry run — pass --write to update manifest.json)");
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv).then((c) => process.exit(c));
}
