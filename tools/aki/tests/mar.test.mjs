import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { createMar, readMar, signMar } from "../updates/mar.mjs";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const files = [
  { name: "updatev3.manifest", data: Buffer.from("manifest") },
  { name: "dir/a.txt", data: Buffer.from("hello") },
];
const mar = createMar(files, { channel: "release", version: "2.0.2" });
const body = m => readMar(m).entries.map(e => [e.name, m.toString("utf8", e.offset, e.offset + e.size)]);

test("a MAR reads back what was written", () => {
  const r = readMar(mar);
  assert.deepEqual([r.channel, r.version, r.signatures.length], ["release", "2.0.2", 0]);
  assert.deepEqual(body(mar), [["updatev3.manifest", "manifest"], ["dir/a.txt", "hello"]]);
});

test("signing keeps the contents and covers every other byte", () => {
  const signed = signMar(mar, privateKey);
  assert.deepEqual(body(signed), body(mar));
  const { start, end } = readMar(signed).signatures[0];
  const ok = m =>
    verify("sha384", Buffer.concat([m.subarray(0, start), m.subarray(end)]), publicKey, m.subarray(start, end));
  assert.equal(ok(signed), true);
  const bad = Buffer.from(signed);
  bad[bad.length - 2] ^= 1;
  assert.equal(ok(bad), false);
});

test("refuses a signed, cut-short or foreign file", () => {
  assert.throws(() => signMar(signMar(mar, privateKey), privateKey), /already signed/);
  assert.throws(() => readMar(mar.subarray(0, mar.length - 1)), /file size/);
  assert.throws(() => readMar(Buffer.from("PK\x03\x04 not a mar file")), /not a MAR/);
});
