/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiBrowser Chrome-extension compatibility checker.
 *
 * Reads a Chrome extension's manifest.json and reports how well it will run on
 * Gecko (the Firefox engine AkiBrowser is built on). It classifies findings as:
 *   - "blocker"  : the extension will not load or a core feature cannot work.
 *   - "warning"  : it loads, but behaviour differs or a feature degrades.
 *   - "autofix"  : the convert step (convert-crx.mjs) rewrites this for you.
 *
 * This is static analysis of the manifest only; it does not run the extension
 * or scan its JavaScript for chrome.* calls. Pair it with the API reference in
 * docs/chrome-extensions.md.
 *
 * Usage:  node tools/chrome-compat/check-manifest.mjs path/to/manifest.json
 * Library: import { checkManifest } from "./check-manifest.mjs";
 *          checkManifest(manifestObject) -> { findings, summary }
 */

// Gecko does not implement these WebExtension APIs at all. Sources: MDN
// "Chrome incompatibilities" and the WebExtensions browser-support tables.
export const UNSUPPORTED_APIS = {
  offscreen: "No equivalent. Use a background script, a hidden tab, or a page the extension opens.",
  sidePanel: "Use the Firefox sidebar instead (sidebar_action manifest key + sidebarAction API).",
  gcm: "Google Cloud Messaging is Chrome-only. No Gecko equivalent.",
  debugger: "chrome.debugger is not implemented on Gecko (bug 1316741).",
  declarativeContent: "Not implemented. Use content scripts with your own matching, or the tabs API.",
  documentScan: "Chrome-only hardware API. No Gecko equivalent.",
  enterprise: "chrome.enterprise.* managed-policy APIs are not implemented.",
  fileSystemProvider: "Chrome OS only. No Gecko equivalent.",
  platformKeys: "chrome.platformKeys (enterprise cert access) is not implemented.",
  printing: "chrome.printing / printingMetrics are Chrome-only.",
  readingList: "chrome.readingList is not implemented.",
  tabGroups: "chrome.tabGroups is not implemented on Gecko.",
  wallpaper: "Chrome OS only.",
  vpnProvider: "Chrome OS only.",
};

// APIs Gecko lacks but convert-crx.mjs shims (AkiChromeConvert.sys.mjs). The
// install flow on an Aki build applies the same shim.
const SHIMMED_APIS = {
  offscreen: "Gecko has no offscreen API. convert adds Aki's shim, which runs the offscreen page as a hidden frame in the background page.",
  sidePanel: "Gecko has no sidePanel API. convert maps side_panel to sidebar_action and adds Aki's chrome.sidePanel shim.",
};

// Manifest keys that Gecko ignores or handles differently.
const MANIFEST_KEY_NOTES = {
  key: { level: "autofix", msg: "The 'key' id-pinning field is ignored by Gecko. Use browser_specific_settings.gecko.id instead (convert adds one)." },
  side_panel: { level: "autofix", msg: "side_panel has no Gecko equivalent; convert maps it to sidebar_action (Aki's sidebar)." },
  minimum_chrome_version: { level: "warning", msg: "Ignored by Gecko. Set browser_specific_settings.gecko.strict_min_version if you need a floor." },
  update_url: { level: "autofix", msg: "Points at Google's updater, which Gecko cannot use; convert removes it." },
};

function findingsForManifest(m) {
  const out = [];
  const add = (level, where, msg) => out.push({ level, where, msg });

  const mv = m.manifest_version;
  if (mv === undefined) {
    add("blocker", "manifest_version", "Missing manifest_version.");
  } else if (mv < 2) {
    add("blocker", "manifest_version", `manifest_version ${mv} is not a WebExtension. Gecko needs 2 or 3.`);
  } else if (mv > 3) {
    add("blocker", "manifest_version", `manifest_version ${mv} is unknown to current Gecko.`);
  }

  // Add-on id: required for signing and for a stable extension origin.
  const gecko = m.browser_specific_settings?.gecko || m.applications?.gecko;
  if (!gecko?.id) {
    add("autofix", "browser_specific_settings.gecko.id",
      "No Gecko add-on id. Needed for a stable moz-extension origin and for signing. convert adds one.");
  }

  // MV3 background: service_worker is Chrome-only.
  const bg = m.background;
  if (bg) {
    if (bg.service_worker) {
      if (bg.scripts) {
        add("warning", "background", "Has both service_worker and scripts; Gecko uses scripts and ignores service_worker.");
      } else {
        add("autofix", "background.service_worker",
          "Gecko does not run MV3 background service workers. convert rewrites this to background.scripts (an event page). Code using ServiceWorker-only globals must be adapted.");
      }
    }
    if (bg.type === "module" && bg.scripts) {
      add("warning", "background.type", "ES-module background scripts need Gecko 128+. Confirm your target version.");
    }
  }

  // API surface declared via permissions.
  const perms = [...(m.permissions || []), ...(m.optional_permissions || [])];
  for (const p of perms) {
    const api = String(p).split(".")[0];
    if (SHIMMED_APIS[api]) {
      add("autofix", `permissions:${p}`, SHIMMED_APIS[api]);
    } else if (UNSUPPORTED_APIS[api]) {
      const level = api === "tabGroups" ? "warning" : "blocker";
      add(level, `permissions:${p}`, UNSUPPORTED_APIS[api]);
    }
  }

  // Manifest keys that imply unsupported APIs.
  for (const [k, note] of Object.entries(MANIFEST_KEY_NOTES)) {
    if (k in m) add(note.level, k, note.msg);
  }

  // declarativeNetRequest ruleset limits differ from Chrome.
  const dnr = m.declarative_net_request;
  if (dnr?.rule_resources?.length) {
    add("warning", "declarative_net_request",
      "Gecko supports declarativeNetRequest but static rule and ruleset limits differ from Chrome. Large rulesets (ad blockers) may hit caps; test rule counts.");
  }

  // web_accessible_resources: Gecko uses a random per-install UUID origin.
  if (m.web_accessible_resources) {
    add("warning", "web_accessible_resources",
      "Gecko serves these from moz-extension://<random-uuid>/, not a fixed id. Code that hard-codes chrome-extension://<id>/ URLs or allow-lists a fixed origin in a CSP will break.");
  }

  // content_security_policy string form (MV2) vs object (MV3) is fine; flag unsafe-eval.
  const csp = m.content_security_policy;
  const cspStr = typeof csp === "string" ? csp : csp?.extension_pages || "";
  if (/unsafe-eval/.test(cspStr)) {
    add("warning", "content_security_policy", "'unsafe-eval' is restricted on Gecko extension pages; eval-based code may fail.");
  }

  return out;
}

export function checkManifest(manifest) {
  const findings = findingsForManifest(manifest);
  const summary = { blocker: 0, warning: 0, autofix: 0 };
  for (const f of findings) summary[f.level]++;
  return { findings, summary, loadable: summary.blocker === 0 };
}

async function main(argv) {
  const path = argv[2];
  if (!path) {
    console.error("usage: node check-manifest.mjs path/to/manifest.json");
    return 2;
  }
  const { readFileSync } = await import("node:fs");
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    console.error(`Could not read/parse ${path}: ${e.message}`);
    return 2;
  }
  const { findings, summary, loadable } = checkManifest(manifest);
  const icon = { blocker: "✗", warning: "!", autofix: "~" };
  for (const f of findings) console.log(`${icon[f.level]} [${f.level}] ${f.where}\n    ${f.msg}`);
  console.log(`\n${summary.blocker} blocker(s), ${summary.warning} warning(s), ${summary.autofix} auto-fixable.`);
  console.log(loadable
    ? "Verdict: should LOAD on AkiBrowser (review warnings)."
    : "Verdict: will NOT load as-is; resolve blockers first.");
  return loadable ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv).then((c) => process.exit(c));
}
