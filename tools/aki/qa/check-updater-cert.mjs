/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Test 1, layer A — static MAR cert-identity gate (docs/research/mar-updates.md
 * §0.2, §8.1). Confirms that a built updater.exe embeds the MAR signing cert we
 * expect — OURS — and not Zen's ("Release MAR signing key 1/2"), Mozilla's, or
 * none. It does NOT prove signature verification is enforced (that is layer B,
 * the dynamic test); it proves identity, which is what stops us shipping an
 * update-enabled build whose updater would reject every Aki-signed MAR.
 *
 * Why this matters: windows-installer.yml does not run `scripts/mar_sign.sh -i`,
 * so today's Windows build inherits whatever certs are in the engine (verified:
 * Zen's). Before Aki can ship a real update, that step must embed our cert AND
 * we must hold the matching private key. This gate makes a missing/ wrong cert
 * a hard CI failure instead of a silent "updates never apply".
 *
 * Pure Node stdlib (node:crypto X509Certificate, node:fs). No openssl, no
 * network, no secrets. Reused by tools/aki/tests/check-updater-cert.test.mjs.
 *
 * STATUS: the logic here is unit-tested and runnable now. Its CI use is inert
 * until update-shipping is enabled (see windows-installer.yml); it needs a real
 * build's updater.exe to run against.
 */

import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";

// A DER X.509 cert begins with SEQUENCE + 2-byte length: 0x30 0x82 HH LL.
// We only pre-filter by a generous size window; X509Certificate parsing is the
// real filter (it throws on anything that is not a well-formed cert).
const MIN_CERT_LEN = 0x100; // 256 B — smaller than any real signing cert
const MAX_CERT_LEN = 0x2000; // 8 KiB — larger than an RSA-4096 cert

/**
 * Find every embedded DER X.509 certificate in a binary buffer.
 * @param {Buffer|Uint8Array} buf
 * @returns {{subject: string, fingerprint256: string}[]} unique by fingerprint
 */
export function extractCerts(buf) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i + 4 <= buf.length; i++) {
    if (buf[i] !== 0x30 || buf[i + 1] !== 0x82) {
      continue;
    }
    const len = (buf[i + 2] << 8) | buf[i + 3];
    if (len < MIN_CERT_LEN || len > MAX_CERT_LEN) {
      continue;
    }
    const total = len + 4;
    if (i + total > buf.length) {
      continue;
    }
    const der = buf.subarray(i, i + total);
    let cert;
    try {
      cert = new X509Certificate(der);
    } catch {
      continue; // a 0x3082 sequence that is not a certificate
    }
    const fingerprint256 = cert.fingerprint256;
    if (seen.has(fingerprint256)) {
      continue;
    }
    seen.add(fingerprint256);
    out.push({ subject: cert.subject, fingerprint256 });
  }
  return out;
}

/** SHA-256 fingerprint (colon-hex) of a DER cert, the identity we compare on. */
export function fingerprintOf(der) {
  return new X509Certificate(der).fingerprint256;
}

/**
 * Does `updaterBuf` embed the certificate whose DER is `expectedDer`?
 * @returns {{ok: boolean, found: boolean, expectedFp: string,
 *            expectedSubject: string, embedded: {subject,fingerprint256}[]}}
 */
export function checkUpdaterTrusts(updaterBuf, expectedDer) {
  const embedded = extractCerts(updaterBuf);
  const expectedCert = new X509Certificate(expectedDer);
  const expectedFp = expectedCert.fingerprint256;
  const found = embedded.some(c => c.fingerprint256 === expectedFp);
  return {
    ok: found,
    found,
    expectedFp,
    expectedSubject: expectedCert.subject,
    embedded,
  };
}

// ---- CLI ------------------------------------------------------------------
// Usage: node check-updater-cert.mjs <updater.exe> <expected-public-cert.der>
// Exit 0 if the expected cert is embedded; 1 if not (or on bad input). Prints
// every embedded cert so a failure shows WHICH cert is there instead (Zen's).
function main(argv) {
  const [updaterPath, expectedDerPath] = argv;
  if (!updaterPath || !expectedDerPath) {
    console.error(
      "Usage: node check-updater-cert.mjs <updater.exe> <expected-public-cert.der>"
    );
    return 2;
  }
  let updaterBuf;
  let expectedDer;
  try {
    updaterBuf = readFileSync(updaterPath);
    expectedDer = readFileSync(expectedDerPath);
  } catch (e) {
    console.error(`Could not read input: ${e.message}`);
    return 2;
  }
  const r = checkUpdaterTrusts(updaterBuf, expectedDer);
  console.log(`Target updater : ${updaterPath}`);
  console.log(`Expected cert  : ${r.expectedSubject} [${r.expectedFp}]`);
  console.log(`Embedded certs : ${r.embedded.length}`);
  for (const c of r.embedded) {
    const mark = c.fingerprint256 === r.expectedFp ? " <= expected" : "";
    console.log(`  - ${c.subject} [${c.fingerprint256}]${mark}`);
  }
  if (r.found) {
    console.log("PASS: the updater embeds our MAR signing cert.");
    return 0;
  }
  console.error(
    "FAIL: our MAR signing cert is NOT embedded in this updater. It will " +
      "reject every Aki-signed MAR. Run scripts/mar_sign.sh -i with our " +
      "public_key.der before building, and confirm we hold the private key."
  );
  return 1;
}

// Run as a script, but stay importable for the test.
if (import.meta.url === `file://${process.argv[1]}` ||
    process.argv[1]?.endsWith("check-updater-cert.mjs")) {
  process.exit(main(process.argv.slice(2)));
}
