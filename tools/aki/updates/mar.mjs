/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Read, write, sign and check MAR files (the update file format) with Node only,
 * so signing needs no Mozilla tools on the owner's PC.
 *
 * Layout, all numbers big-endian (modules/libmar/src/mar_private.h):
 *   "MAR1" | index offset u32 | file size u64
 *   signature count u32, then per signature: algorithm u32, length u32, bytes
 *   section count u32, then per section: size u32, id u32, body
 *     (id 1 = product info: channel\0version\0)
 *   file contents | index size u32 | index: offset, size, flags u32, name\0
 * Algorithm 2 is RSA PKCS#1 v1.5 with SHA-384, the only one the updater accepts.
 * A signature covers every byte of the file except the signature bytes.
 */

import { createPrivateKey, createPublicKey, sign, verify, X509Certificate } from "node:crypto";

const ALG_RSA_SHA384 = 2;
const SIG_START = 16; // where the signature count sits
const MAX_SIGNATURES = 8;
const MAX_SIGNATURE_LENGTH = 2048;

const u32 = n => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
const cstr = s => Buffer.from(`${s}\0`, "utf8");

/** Build an unsigned MAR. `entries`: [{ name, data }], data already xz-compressed. */
export function createMar(entries, { channel, version }) {
  const info = Buffer.concat([cstr(channel), cstr(version)]);
  const head = Buffer.concat([u32(0), u32(1), u32(info.length + 8), u32(1), info]);
  let offset = SIG_START + head.length;
  const index = Buffer.concat(
    entries.flatMap(e => {
      const row = [u32(offset), u32(e.data.length), u32(0o644), cstr(e.name)];
      offset += e.data.length;
      return row;
    })
  );
  const mar = Buffer.concat([
    Buffer.from("MAR1"),
    u32(offset),
    Buffer.alloc(8),
    head,
    ...entries.map(e => e.data),
    u32(index.length),
    index,
  ]);
  mar.writeBigUInt64BE(BigInt(mar.length), 8);
  return mar;
}

/** Parse the header, signatures, product info and index. Throws if malformed. */
export function readMar(mar) {
  if (mar.toString("latin1", 0, 4) !== "MAR1") throw new Error("not a MAR file");
  if (mar.readBigUInt64BE(8) !== BigInt(mar.length)) {
    throw new Error("file size does not match the MAR header (cut short or padded)");
  }
  const indexOffset = mar.readUInt32BE(4);
  let p = SIG_START;
  const count = mar.readUInt32BE(p);
  p += 4;
  if (count > MAX_SIGNATURES) throw new Error("too many signatures");
  const signatures = [];
  for (let i = 0; i < count; i++) {
    const algorithm = mar.readUInt32BE(p);
    const length = mar.readUInt32BE(p + 4);
    if (length > MAX_SIGNATURE_LENGTH) throw new Error("signature too long");
    signatures.push({ algorithm, start: p + 8, end: p + 8 + length });
    p += 8 + length;
  }
  const sigEnd = p;
  const sections = mar.readUInt32BE(p);
  p += 4;
  let channel, version;
  for (let i = 0; i < sections; i++) {
    const size = mar.readUInt32BE(p);
    if (size < 8 || p + size > mar.length) throw new Error("bad section size");
    if (mar.readUInt32BE(p + 4) === 1) {
      [channel, version] = mar.toString("utf8", p + 8, p + size).split("\0");
    }
    p += size;
  }
  const entries = [];
  const indexEnd = indexOffset + 4 + mar.readUInt32BE(indexOffset);
  for (let q = indexOffset + 4; q < indexEnd; ) {
    const end = mar.indexOf(0, q + 12);
    if (end < 0) throw new Error("bad index");
    entries.push({
      offset: mar.readUInt32BE(q),
      size: mar.readUInt32BE(q + 4),
      name: mar.toString("utf8", q + 12, end),
    });
    q = end + 1;
  }
  return { signatures, sigEnd, channel, version, entries, indexOffset };
}

/** Every byte of the file except the signature bytes themselves. */
function signedBytes(mar, signatures) {
  const parts = [];
  let from = 0;
  for (const s of signatures) {
    parts.push(mar.subarray(from, s.start));
    from = s.end;
  }
  parts.push(mar.subarray(from));
  return Buffer.concat(parts);
}

/** Return a signed copy. Refuses a MAR that is already signed. */
export function signMar(mar, privateKey) {
  const info = readMar(mar);
  if (info.signatures.length) throw new Error("this MAR is already signed");
  const key = privateKey.type === "private" ? privateKey : createPrivateKey(privateKey);
  if (key.asymmetricKeyType !== "rsa") throw new Error("the key must be RSA");
  const length = key.asymmetricKeyDetails.modulusLength / 8;
  const shift = 8 + length;
  const out = Buffer.concat([
    mar.subarray(0, SIG_START),
    u32(1),
    u32(ALG_RSA_SHA384),
    u32(length),
    Buffer.alloc(length),
    mar.subarray(info.sigEnd),
  ]);
  // Everything after the signature moved, so fix the offsets before signing.
  out.writeUInt32BE(info.indexOffset + shift, 4);
  out.writeBigUInt64BE(BigInt(out.length), 8);
  let q = info.indexOffset + shift + 4;
  for (const e of info.entries) {
    out.writeUInt32BE(e.offset + shift, q);
    q += 12 + Buffer.byteLength(e.name) + 1;
  }
  const { signatures } = readMar(out);
  sign("sha384", signedBytes(out, signatures), key).copy(out, signatures[0].start);
  return out;
}

/** True only for exactly one signature, made by the key in `certDer`. */
export function verifyMar(mar, certDer) {
  const { signatures } = readMar(mar);
  if (signatures.length !== 1 || signatures[0].algorithm !== ALG_RSA_SHA384) return false;
  const key = createPublicKey(new X509Certificate(certDer).publicKey.export({ type: "spki", format: "pem" }));
  const { start, end } = signatures[0];
  return verify("sha384", signedBytes(mar, signatures), key, mar.subarray(start, end));
}
