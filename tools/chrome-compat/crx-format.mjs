/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * CRX format helpers for the AkiBrowser "Add from Chrome Web Store" flow.
 *
 * A .crx file is a small header followed by an ordinary ZIP. Stripping the
 * header yields the ZIP, which (after manifest conversion — see convert-crx.mjs)
 * is what Gecko installs as an XPI. This file is pure byte/string logic so it
 * can be unit tested without a browser.
 *
 *   CRX2:  "Cr24" | u32 version(=2) | u32 pubKeyLen | u32 sigLen | key | sig | ZIP
 *   CRX3:  "Cr24" | u32 version(=3) | u32 headerLen | header(proto) | ZIP
 * All integers are little-endian.
 */

const MAGIC = [0x43, 0x72, 0x32, 0x34]; // "Cr24"

function u32le(bytes, offset) {
  return (
    bytes[offset] +
    bytes[offset + 1] * 0x100 +
    bytes[offset + 2] * 0x10000 +
    bytes[offset + 3] * 0x1000000
  );
}

/**
 * Given the bytes of a .crx (Uint8Array / Buffer), return the offset at which
 * the embedded ZIP begins. Throws if the magic or version is not recognised.
 */
export function crxZipOffset(bytes) {
  if (bytes.length < 16 || MAGIC.some((b, i) => bytes[i] !== b)) {
    throw new Error("not a CRX file (missing Cr24 magic)");
  }
  const version = u32le(bytes, 4);
  if (version === 2) {
    const pubKeyLen = u32le(bytes, 8);
    const sigLen = u32le(bytes, 12);
    return 16 + pubKeyLen + sigLen;
  }
  if (version === 3) {
    const headerLen = u32le(bytes, 8);
    return 12 + headerLen;
  }
  throw new Error(`unsupported CRX version ${version}`);
}

/**
 * Return the embedded ZIP as a view over the same buffer (no copy). The result
 * must sniff as a ZIP (starts with "PK"), or the CRX is malformed.
 */
export function stripCrxHeader(bytes) {
  const offset = crxZipOffset(bytes);
  const zip = bytes.subarray(offset);
  if (zip.length < 2 || zip[0] !== 0x50 || zip[1] !== 0x4b) {
    throw new Error("CRX payload is not a ZIP (bad offset or corrupt file)");
  }
  return zip;
}

/** A Chrome Web Store extension id is 32 lowercase letters a–p. */
export function isWebStoreId(id) {
  return typeof id === "string" && /^[a-p]{32}$/.test(id);
}

/** Pull the extension id out of a Chrome Web Store detail URL, or null. */
export function webStoreIdFromUrl(url) {
  try {
    const u = new URL(url);
    if (
      u.hostname !== "chromewebstore.google.com" &&
      !(u.hostname === "chrome.google.com" && u.pathname.startsWith("/webstore"))
    ) {
      return null;
    }
    // .../detail/<slug>/<id>  or  .../detail/<id>
    const parts = u.pathname.split("/").filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      if (isWebStoreId(parts[i])) return parts[i];
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Build the Web Store backend URL that serves the raw .crx for an id. This is
 * the same "ondemand" endpoint Chrome itself uses; it 302-redirects to the
 * actual file. prodversion must look like a Chrome version or Google 400s it.
 */
export function buildCrxDownloadUrl(id, chromeVersion = "131.0.0.0") {
  if (!isWebStoreId(id)) throw new Error(`invalid Web Store id: ${id}`);
  const x = `id=${id}&installsource=ondemand&uc`;
  return (
    "https://clients2.google.com/service/update2/crx" +
    "?response=redirect" +
    "&acceptformat=crx2,crx3" +
    `&prodversion=${encodeURIComponent(chromeVersion)}` +
    `&x=${encodeURIComponent(x)}`
  );
}
