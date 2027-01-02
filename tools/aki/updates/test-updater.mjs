/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Runs a real updater.exe on small test updates and checks which it accepts
 * (docs/research/mar-updates.md, section 8). Made for GitHub's Windows runner.
 *
 *   node tools/aki/updates/test-updater.mjs <updater.exe> <its version> [out dir]
 *
 * First the updater as shipped, then a COPY whose two embedded certificates are
 * replaced with throwaway ones, so the accept cases need no real key. The swap
 * works because a certificate sits in the exe as plain bytes: the new one only
 * has to be the same length. All keys are made here and deleted at the end.
 *
 * With an out dir, only writes that copy (updater.exe) and a matching good
 * update (update.mar) there, for the admin-prompt test in update-tests.yml.
 */

import { spawnSync } from "node:child_process";
import { X509Certificate, createPrivateKey } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createMar, signMar, verifyMar } from "./mar.mjs";

const [updaterArg, version, outDir] = process.argv.slice(2);
if (process.env.GITHUB_ACTIONS !== "true" || process.platform !== "win32" || !version) {
  console.error("Usage (GitHub's Windows runner only): test-updater.mjs <updater.exe> <version>");
  process.exit(2);
}
const shipped = resolve(updaterArg);
const work = mkdtempSync(join(tmpdir(), "aki-updater-"));

function run(cmd, args, input) {
  const r = spawnSync(cmd, args, { input, timeout: 120_000, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new Error(`${cmd} failed: ${r.error ?? r.stderr}`);
  return r.stdout;
}

const xz = data =>
  run("python", ["-c", "import sys,lzma;sys.stdout.buffer.write(lzma.compress(sys.stdin.buffer.read(),check=lzma.CHECK_CRC64))"], data);

/** Where the embedded certificates are: [{ at, length, subject }]. */
function findCerts(exe) {
  const found = [];
  for (let i = exe.indexOf("3082", 0, "hex"); i >= 0; i = exe.indexOf("3082", i + 1, "hex")) {
    const length = exe.readUInt16BE(i + 2) + 4;
    if (length < 256 || length > 8192) continue;
    try {
      const c = new X509Certificate(exe.subarray(i, i + length));
      found.push({ at: i, length, subject: c.subject });
    } catch {}
  }
  return found;
}

/** A throwaway key and, if `length` is given, a certificate of exactly that size. */
function throwaway(name, length) {
  const key = join(work, `${name}.pem`);
  const der = join(work, `${name}.der`);
  // Our own config, so OpenSSL adds no extensions and the size is up to us.
  const config = join(work, "openssl.cnf");
  writeFileSync(config, "[req]\ndistinguished_name = dn\n[dn]\n");
  run("openssl", ["genrsa", "-out", key, "4096"]);
  const make = (subject, serial = "0x11223344") => {
    run("openssl", ["req", "-config", config, "-new", "-x509", "-key", key, "-outform", "DER", "-out", der,
      "-subj", subject, "-days", "30", "-sha384", "-set_serial", serial]);
    return readFileSync(der);
  };
  // The name is stored twice (subject and issuer), so padding adds 2 bytes at a
  // time; a serial number one byte longer covers an odd gap.
  let made = make(`/CN=${name}`);
  if (length) {
    const gap = length - made.length;
    made = make(`/CN=${name}${"x".repeat(Math.max(0, gap >> 1))}`, gap % 2 ? "0x1122334455" : undefined);
    if (made.length !== length) throw new Error(`certificate is ${made.length} bytes, need ${length}`);
  }
  return { key: createPrivateKey(readFileSync(key)), der: made };
}

let n = 0;
/** Applies `mar` to a tiny fake install. Returns the status and the file's content. */
function apply(updater, mar) {
  const dir = join(work, `case${++n}`);
  const install = join(dir, "install");
  const patch = join(dir, "patch");
  mkdirSync(install, { recursive: true });
  mkdirSync(patch);
  writeFileSync(join(install, "update-settings.ini"), "[Settings]\r\nACCEPTED_MAR_CHANNEL_IDS=release\r\n");
  writeFileSync(join(install, "app.txt"), "old");
  writeFileSync(join(patch, "update.mar"), mar);
  copyFileSync(updater, join(patch, "updater.exe"));
  const r = spawnSync(join(patch, "updater.exe"), ["3", patch, install, install, "first"], { timeout: 60_000 });
  const read = p => {
    try {
      return readFileSync(p, "utf8").trim();
    } catch {
      return "";
    }
  };
  return {
    status: read(join(patch, "update.status")) || `no status (exit ${r.status}, ${r.error ?? "no error"})`,
    content: read(join(install, "app.txt")),
    log: read(join(patch, "update.log")),
  };
}

let failures = 0;
/** `want` is "succeeded" or the updater's error number (updatererrors.h). */
function check(name, updater, mar, want) {
  const r = apply(updater, mar);
  const expected = want === "succeeded" ? "succeeded" : `failed: ${want}`;
  const content = want === "succeeded" ? "new" : "old";
  const ok = r.status === expected && r.content === content;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${r.status}, file is ${r.content}` +
    (ok ? "" : ` (expected ${expected}, ${content})\n${r.log}`));
}

try {
  const files = [
    { name: "updatev3.manifest", data: xz(Buffer.from('type "complete"\nadd "app.txt"\n')) },
    { name: "app.txt", data: xz(Buffer.from("new")) },
  ];
  const build = (v = version, channel = "release") => createMar(files, { channel, version: v });

  const exe = readFileSync(shipped);
  const certs = findCerts(exe);
  console.log(`Updater ${version} embeds: ${certs.map(c => c.subject).join(" | ")}`);
  if (certs.length !== 2) throw new Error(`expected 2 embedded certificates, found ${certs.length}`);

  const primary = throwaway("primary", certs[0].length);
  const spare = throwaway("spare", certs[1].length);
  const stranger = throwaway("stranger");
  const good = signMar(build(), primary.key);
  if (!verifyMar(good, primary.der) || verifyMar(good, spare.der)) throw new Error("mar.mjs signature self-check failed");

  const swapped = join(work, "updater-swapped.exe");
  const copy = Buffer.from(exe);
  primary.der.copy(copy, certs[0].at);
  spare.der.copy(copy, certs[1].at);
  writeFileSync(swapped, copy);

  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    copyFileSync(swapped, join(outDir, "updater.exe"));
    writeFileSync(join(outDir, "update.mar"), good);
    console.log(`Wrote a test updater and update to ${outDir}`);
  } else {
    console.log("\nAs shipped:");
    check("signed by a stranger", shipped, signMar(build(), stranger.key), 19);
    check("not signed", shipped, build(), 19);

    console.log("\nWith two throwaway certificates inside:");
    check("signed by the primary key", swapped, good, "succeeded");
    check("signed by the spare key alone", swapped, signMar(build(), spare.key), "succeeded");
    check("signed by a stranger", swapped, signMar(build(), stranger.key), 19);
    check("not signed", swapped, build(), 19);
    check("replay of an older version", swapped, signMar(build("1.9.9"), primary.key), 23);
    check("wrong channel", swapped, signMar(build(version, "twilight"), primary.key), 22);
    const damaged = Buffer.from(good);
    damaged[damaged.length - 60] ^= 1;
    check("one damaged byte", swapped, damaged, 19);
    check("cut short", swapped, good.subarray(0, good.length - 40), 19);
  }
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
}
if (!outDir) console.log(failures ? `\n${failures} case(s) FAILED` : "\nAll cases passed");
process.exit(failures ? 1 : 0);
