/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiWebStoreInstall — "Add from Chrome Web Store" install flow (AkiBrowser).
 *
 * STATUS: engine integration is UNBUILT/UNTESTED. The Firefox source is not in
 * this repo, so this module has not been loaded or run against AddonManager.
 * The CRX parsing and URL building it relies on are implemented and unit-tested
 * in tools/chrome-compat/crx-format.mjs (the functions below mirror them), and
 * the manifest conversion is tested in tools/chrome-compat/convert-crx.mjs.
 * Registered as resource:///modules/aki/AkiWebStoreInstall.sys.mjs and
 * initialised at startup (ZenPreloadedScripts.js); the XPI repack is written
 * (nsIZipReader/nsIZipWriter). The "Add to Aki" button on store pages is the
 * AkiWebStore JSWindowActor (actors/AkiWebStoreChild/Parent.sys.mjs).
 *
 * Flow, when aki.chrome-compat.webstore-install.enabled is true:
 *   1. Send a Chrome UA on chromewebstore.google.com so the store serves its
 *      install UI instead of the "Switch to Chrome" banner.
 *   2. On an extension detail page, show an "Add to Aki" button (content actor).
 *   3. On click: download the .crx from the ondemand endpoint, strip the CRX
 *      header to the ZIP, convert manifest.json for Gecko, repackage as an XPI,
 *      and hand it to AddonManager, which prompts the user to confirm.
 *
 * Installing works only because Aki's build sets xpinstall.signatures.required
 * = false (converted add-ons are not AMO-signed). chrome.sidePanel and chrome.offscreen
 * are shimmed (AkiChromeConvert.sys.mjs); APIs with no Gecko counterpart still
 * do not run, and check-manifest.mjs lists them.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  FileUtils: "resource://gre/modules/FileUtils.sys.mjs",
  AkiChromeConvert: "resource:///modules/aki/AkiChromeConvert.sys.mjs",
});
const PREF_ENABLED = "aki.chrome-compat.webstore-install.enabled";
const UA_PREF = "general.useragent.override.chromewebstore.google.com";
const CHROME_VERSION = "131.0.0.0";

// --- CRX core (mirror of tools/chrome-compat/crx-format.mjs) ---------------

function u32le(b, o) {
  return b[o] + b[o + 1] * 0x100 + b[o + 2] * 0x10000 + b[o + 3] * 0x1000000;
}

function crxZipOffset(bytes) {
  const magic = [0x43, 0x72, 0x32, 0x34]; // "Cr24"
  if (bytes.length < 16 || magic.some((m, i) => bytes[i] !== m)) {
    throw new Error("not a CRX file");
  }
  const version = u32le(bytes, 4);
  if (version === 2) return 16 + u32le(bytes, 8) + u32le(bytes, 12);
  if (version === 3) return 12 + u32le(bytes, 8);
  throw new Error(`unsupported CRX version ${version}`);
}

function stripCrxHeader(bytes) {
  const zip = bytes.subarray(crxZipOffset(bytes));
  if (zip[0] !== 0x50 || zip[1] !== 0x4b) throw new Error("CRX payload not a ZIP");
  return zip;
}

function isWebStoreId(id) {
  return typeof id === "string" && /^[a-p]{32}$/.test(id);
}

function buildCrxDownloadUrl(id, chromeVersion = CHROME_VERSION) {
  if (!isWebStoreId(id)) throw new Error(`invalid Web Store id: ${id}`);
  const x = encodeURIComponent(`id=${id}&installsource=ondemand&uc`);
  return (
    "https://clients2.google.com/service/update2/crx?response=redirect" +
    `&acceptformat=crx2,crx3&prodversion=${encodeURIComponent(chromeVersion)}&x=${x}`
  );
}

function readEntry(reader, name) {
  const sis = Cc["@mozilla.org/scriptableinputstream;1"].createInstance(Ci.nsIScriptableInputStream);
  sis.init(reader.getInputStream(name));
  const bytes = sis.readBytes(sis.available());
  sis.close();
  return new TextDecoder().decode(Uint8Array.from(bytes, (c) => c.charCodeAt(0)));
}

// Mirror of tools/chrome-compat/convert-crx.mjs convertManifest() (tested
// there), with a fixed id derived from the Web Store id.
function convertManifestForGecko(input, geckoId) {
  const m = structuredClone(input);
  const existing = m.browser_specific_settings?.gecko?.id || m.applications?.gecko?.id;
  if (!existing) {
    m.browser_specific_settings = m.browser_specific_settings || {};
    m.browser_specific_settings.gecko = { ...(m.browser_specific_settings.gecko || {}), id: geckoId };
  }
  if (m.background?.service_worker) {
    const sw = m.background.service_worker;
    const type = m.background.type;
    if (!m.background.scripts) {
      m.background = { scripts: [sw], ...(type ? { type } : {}) };
    } else {
      delete m.background.service_worker;
    }
  }
  delete m.key;
  delete m.update_url; // points at Google's updater
  // Side panel → sidebar, plus the chrome.sidePanel / chrome.offscreen shim.
  const { needsShim } = lazy.AkiChromeConvert.applyChromeApiShims(m);
  return { manifest: m, needsShim };
}

// --- Engine ----------------------------------------------------------------

export const AkiWebStoreInstall = {
  _initialized: false,

  // App-wide; called from every window's startup, so only the first call acts.
  init() {
    if (this._initialized) return;
    this._initialized = true;
    Services.prefs.addObserver(PREF_ENABLED, this);
    this._sync();
  },

  observe(_s, _t, data) {
    if (data === PREF_ENABLED) this._sync();
  },

  _sync() {
    if (Services.prefs.getBoolPref(PREF_ENABLED, false)) {
      // Make the store treat Aki as Chrome so it serves the install UI.
      Services.prefs.setStringPref(
        UA_PREF,
        `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ` +
          `(KHTML, like Gecko) Chrome/${CHROME_VERSION} Safari/537.36`
      );
    } else if (Services.prefs.prefHasUserValue(UA_PREF)) {
      Services.prefs.clearUserPref(UA_PREF);
    }
  },

  /**
   * Install a Chrome Web Store extension by id. Downloads the CRX, converts it
   * to a Gecko add-on, and asks AddonManager to install it (which prompts the
   * user). Returns the installed add-on, or throws with a user-facing reason.
   */
  async installFromId(id, browser) {
    if (!isWebStoreId(id)) throw new Error("That is not a Chrome Web Store id.");

    // 1. Download the CRX (the endpoint 302-redirects to the file).
    const url = buildCrxDownloadUrl(id);
    const resp = await fetch(url, { redirect: "follow" });
    if (!resp.ok) throw new Error(`Web Store returned ${resp.status}.`);
    const crx = new Uint8Array(await resp.arrayBuffer());

    // 2. Strip the CRX header to the ZIP.
    const zipBytes = stripCrxHeader(crx);

    // 3. Convert manifest.json inside the ZIP for Gecko, repackage as an XPI,
    //    and write it to a temp file. (Uses ZipReader/ZipWriter + the
    //    conversion from convert-crx.mjs; omitted here — see docs. This is the
    //    part that needs a real build to exercise.)
    const xpiFile = await this._repackAsXpi(zipBytes, id);

    // 4. Hand the XPI to AddonManager; it shows the install prompt. Requires
    //    xpinstall.signatures.required=false (set by the Aki build).
    const { AddonManager } = ChromeUtils.importESModule(
      "resource://gre/modules/AddonManager.sys.mjs"
    );
    const install = await AddonManager.getInstallForFile(xpiFile, "application/x-xpinstall");
    if (!install) throw new Error("Could not prepare the extension for install.");
    AddonManager.installAddonFromWebpage(
      "application/x-xpinstall",
      browser,
      Services.scriptSecurityManager.createNullPrincipal({}),
      install
    );
    return install;
  },

  /**
   * Repackage the extension ZIP as a Gecko XPI in the temp dir: copy every
   * entry, and replace manifest.json with the Gecko-converted manifest (same
   * rules as tools/chrome-compat/convert-crx.mjs convertManifest(), which is
   * unit-tested; mirrored in convertManifestForGecko below).
   */
  async _repackAsXpi(zipBytes, id) {
    const tmpDir = PathUtils.tempDir;
    const zipPath = PathUtils.join(tmpDir, `aki-webstore-${id}.zip`);
    const xpiPath = PathUtils.join(tmpDir, `aki-webstore-${id}.xpi`);
    await IOUtils.write(zipPath, zipBytes);

    const reader = Cc["@mozilla.org/libjar/zip-reader;1"].createInstance(Ci.nsIZipReader);
    const writer = Cc["@mozilla.org/zipwriter;1"].createInstance(Ci.nsIZipWriter);
    const PR_RDWR = 0x04, PR_CREATE_FILE = 0x08, PR_TRUNCATE = 0x20;
    try {
      reader.open(new lazy.FileUtils.File(zipPath));
      if (!reader.hasEntry("manifest.json")) {
        throw new Error("The download has no manifest.json.");
      }
      const manifest = JSON.parse(readEntry(reader, "manifest.json"));
      const { manifest: converted, needsShim } =
        convertManifestForGecko(manifest, `${id}@chrome.akibrowser`);

      writer.open(new lazy.FileUtils.File(xpiPath), PR_RDWR | PR_CREATE_FILE | PR_TRUNCATE);
      const now = Date.now() * 1000;
      for (const name of reader.findEntries("*")) {
        if (name === "manifest.json" || name.startsWith("_metadata/")) {
          continue; // replaced below / Chrome-only verification data
        }
        if (name.endsWith("/")) {
          if (!writer.hasEntry(name)) writer.addEntryDirectory(name, now, false);
          continue;
        }
        writer.addEntryStream(name, now, Ci.nsIZipWriter.COMPRESSION_DEFAULT,
          reader.getInputStream(name), false);
      }
      const body = new TextEncoder().encode(JSON.stringify(converted, null, 2));
      const stream = Cc["@mozilla.org/io/arraybuffer-input-stream;1"]
        .createInstance(Ci.nsIArrayBufferInputStream);
      stream.setData(body.buffer, 0, body.byteLength);
      writer.addEntryStream("manifest.json", now, Ci.nsIZipWriter.COMPRESSION_DEFAULT, stream, false);
      if (needsShim) {
        const shim = new TextEncoder().encode(lazy.AkiChromeConvert.SHIM_SOURCE);
        const shimStream = Cc["@mozilla.org/io/arraybuffer-input-stream;1"]
          .createInstance(Ci.nsIArrayBufferInputStream);
        shimStream.setData(shim.buffer, 0, shim.byteLength);
        writer.addEntryStream(lazy.AkiChromeConvert.SHIM_FILE, now,
          Ci.nsIZipWriter.COMPRESSION_DEFAULT, shimStream, false);
      }
    } finally {
      try { writer.close(); } catch (_) {}
      try { reader.close(); } catch (_) {}
      IOUtils.remove(zipPath, { ignoreAbsent: true }).catch(() => {});
    }
    return new lazy.FileUtils.File(xpiPath);
  },
};
