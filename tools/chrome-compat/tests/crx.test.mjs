/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  crxZipOffset,
  stripCrxHeader,
  isWebStoreId,
  webStoreIdFromUrl,
  buildCrxDownloadUrl,
} from "../crx-format.mjs";

const ZIP = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4]); // "PK\x03\x04..."

function u32(n) {
  return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff];
}

function makeCrx3(headerBytes, zip = ZIP) {
  return Uint8Array.from([
    0x43, 0x72, 0x32, 0x34, // Cr24
    ...u32(3), // version 3
    ...u32(headerBytes.length), // header length
    ...headerBytes,
    ...zip,
  ]);
}

function makeCrx2(keyLen, sigLen, zip = ZIP) {
  return Uint8Array.from([
    0x43, 0x72, 0x32, 0x34,
    ...u32(2),
    ...u32(keyLen),
    ...u32(sigLen),
    ...new Array(keyLen).fill(0xaa),
    ...new Array(sigLen).fill(0xbb),
    ...zip,
  ]);
}

test("strips a CRX3 header to the embedded ZIP", () => {
  const header = Uint8Array.from([9, 8, 7, 6, 5]);
  const crx = makeCrx3(header);
  assert.equal(crxZipOffset(crx), 12 + header.length);
  assert.deepEqual([...stripCrxHeader(crx)], [...ZIP]);
});

test("strips a CRX2 header to the embedded ZIP", () => {
  const crx = makeCrx2(4, 6);
  assert.equal(crxZipOffset(crx), 16 + 4 + 6);
  assert.deepEqual([...stripCrxHeader(crx)], [...ZIP]);
});

test("rejects non-CRX and corrupt payloads", () => {
  assert.throws(() => crxZipOffset(ZIP), /Cr24/);
  // Right magic/version but the offset lands on non-ZIP bytes.
  const bad = makeCrx3(Uint8Array.from([1, 2, 3]), Uint8Array.from([0, 0, 0, 0]));
  assert.throws(() => stripCrxHeader(bad), /not a ZIP/);
});

test("validates and extracts Web Store ids", () => {
  const id = "a".repeat(32);
  assert.ok(isWebStoreId(id));
  assert.ok(!isWebStoreId("z".repeat(32))); // z is out of a–p range
  assert.ok(!isWebStoreId("abc"));
  assert.equal(
    webStoreIdFromUrl(`https://chromewebstore.google.com/detail/ublock/${id}`),
    id
  );
  assert.equal(
    webStoreIdFromUrl(`https://chrome.google.com/webstore/detail/${id}`),
    id
  );
  assert.equal(webStoreIdFromUrl("https://example.com/detail/" + id), null);
});

test("builds the ondemand CRX download URL", () => {
  const id = "p".repeat(32);
  const url = buildCrxDownloadUrl(id, "131.0.0.0");
  assert.match(url, /clients2\.google\.com\/service\/update2\/crx/);
  assert.match(url, /response=redirect/);
  assert.match(url, /prodversion=131\.0\.0\.0/);
  assert.ok(decodeURIComponent(url).includes(`id=${id}&installsource=ondemand&uc`));
  assert.throws(() => buildCrxDownloadUrl("nope"), /invalid Web Store id/);
});
