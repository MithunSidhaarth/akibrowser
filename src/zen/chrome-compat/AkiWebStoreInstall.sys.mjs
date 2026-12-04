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
 * Wire-up (registering in ZenComponents / loading at startup, and the content
 * actor that surfaces the "Add to Aki" button) is still to do.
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
 * = false (converted add-ons are not AMO-signed). Chrome-only APIs still do not
 * run; check-manifest.mjs lists them.
 */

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

// --- Engine ----------------------------------------------------------------

export const AkiWebStoreInstall = {
  init() {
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

  async _repackAsXpi(_zipBytes, _id) {
    // SCAFFOLD: unzip -> convertManifest -> rezip to a temp .xpi. Needs
    // nsIZipReader/nsIZipWriter, available only in a build. See
    // docs/chrome-extensions.md for the exact steps.
    throw new Error(
      "Web Store install repackaging is not wired up yet (needs an Aki build)."
    );
  },
};
