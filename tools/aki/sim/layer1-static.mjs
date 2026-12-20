// Layer 1: static checks and unit tests. No browser needed.
//  - node unit tests (floor from config.json)
//  - pref YAML parses
//  - every path named in jar.inc.mn / moz.build exists
//  - every shipped .js/.mjs parses (node --check)
//  - grep rules from quality-bar.md section 6 item 4, plus MPL header and invariants
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { resolve, relative, dirname, join } from "node:path";
import { ROOT, res, config, loadJSON, SIM_DIR, exists } from "./lib.mjs";

const SKIP_DIRS = new Set(["node_modules", ".git", "thumbs"]);
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}
const rel = (p) => relative(ROOT, p).replaceAll("\\", "/");
const shippedFiles = () =>
  config.shippedDirs.filter((d) => exists(d)).flatMap((d) => walk(resolve(ROOT, d)));

function unitTests() {
  let pass = 0, fail = 0;
  for (const glob of ["tools/chrome-compat/tests/*.test.mjs", "tools/aki/tests/*.test.mjs"]) {
    const r = spawnSync(process.execPath, ["--test", glob], { cwd: ROOT, encoding: "utf8" });
    pass += +(/# pass (\d+)/.exec(r.stdout) || [0, 0])[1];
    fail += +(/# fail (\d+)/.exec(r.stdout) || [0, 0])[1];
  }
  return [
    res("static:unit-tests", fail === 0 ? "PASS" : "FAIL", `${pass} pass, ${fail} fail`),
    res("static:test-floor", pass >= config.testFloor ? "PASS" : "FAIL", `${pass} passing, floor ${config.testFloor}`),
  ];
}

function prefYaml() {
  const code = "import yaml,glob,sys\nfs=glob.glob('prefs/**/*.yaml',recursive=True)\n[yaml.safe_load(open(f,encoding='utf-8')) for f in fs]\nprint(len(fs))";
  let last = "python not found";
  for (const py of ["python3", "python"]) {
    const r = spawnSync(py, ["-c", code], { cwd: ROOT, encoding: "utf8" });
    if (r.error) continue;
    if (r.status === 0) return [res("static:pref-yaml", "PASS", `${r.stdout.trim()} files parse`)];
    last = `${py}: ${r.stderr.trim().split("\n").pop()}`;
  }
  // A missing PyYAML is a tool problem, not a fault in the prefs.
  return [res("static:pref-yaml", /No module named|not found/.test(last) ? "SKIP" : "FAIL", last)];
}

// jar.inc.mn lines end in "(../../aki/x/y)": relative to browser/base/jar.mn, which the
// build maps onto src/. Paths under ../../shared are relative to the jar file itself.
function packagedPaths() {
  const missing = [];
  let n = 0;
  const all = walk(resolve(ROOT, "src"));
  for (const f of all.filter((p) => p.endsWith("jar.inc.mn"))) {
    for (const line of readFileSync(f, "utf8").split("\n")) {
      const m = /\((\.\.\/[^)\s]+)\)\s*$/.exec(line);
      if (!m) continue;
      n++;
      const viaSrc = resolve(ROOT, "src", m[1].replace(/^(\.\.\/)+/, ""));
      const viaSelf = resolve(dirname(f), m[1]);
      const viaParent = resolve(dirname(dirname(f)), m[1]); // src/browser/themes/shared/zen-icons/jar.inc.mn
      if (![viaSrc, viaSelf, viaParent].some((c) => exists(relative(ROOT, c)))) missing.push(`${rel(f)} -> ${m[1]}`);
    }
  }
  for (const f of all.filter((p) => p.endsWith("moz.build") && !p.includes("gtest"))) {
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(/"([\w./-]+\.(?:mjs|js|json|css|svg|html|xhtml|ftl|png|ico))"/g)) {
      n++;
      if (!exists(relative(ROOT, resolve(dirname(f), m[1])))) missing.push(`${rel(f)} -> ${m[1]}`);
    }
  }
  return [res("static:packaged-paths", missing.length ? "FAIL" : "PASS", missing.length ? `${missing.length} missing: ${missing.slice(0, 5).join("; ")}` : `${n} paths exist`)];
}

function syntax() {
  const bad = [];
  const files = shippedFiles().filter((p) => /\.(m?js)$/.test(p));
  for (const f of files) {
    const r = spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
    if (r.status !== 0) bad.push(`${rel(f)}: ${(r.stderr.split("\n").find((l) => /Error/.test(l)) || "").trim()}`);
  }
  return [res("static:js-syntax", bad.length ? "FAIL" : "PASS", bad.length ? bad.slice(0, 4).join("; ") : `${files.length} files parse (syntax only, not ESLint)`)];
}

const RULES = [
  { id: "eval", re: /\beval\s*\(|new Function\s*\(/, text: "eval / new Function" },
  { id: "innerHTML", re: /\.(?:inner|outer)HTML\s*=|insertAdjacentHTML|document\.write\(/, text: "HTML string sinks" },
  { id: "cleartext-http", re: /http:\/\/(?!mozilla\.org\/MPL|localhost|127\.0\.0\.1|www\.w3\.org)/, text: "http:// to a non-local host" },
  { id: "cors-wildcard", re: /Access-Control-Allow-Origin["']?\s*[:,]\s*["']?\*/, text: "wildcard CORS" },
  { id: "todo", re: /\b(?:TODO|FIXME|XXX)\b/, text: "TODO left behind" },
  { id: "console-log", re: /console\.log\(/, text: "console.log in shipped code" },
  { id: "secrets", re: /AIza[0-9A-Za-z_-]{35}|ghp_[A-Za-z0-9]{30,}|\bsk-[A-Za-z0-9]{20,}|xox[bp]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|secret|token)["']?\s*[:=]\s*["'][A-Za-z0-9_-]{24,}["']/i, text: "hard-coded key or token" },
  { id: "banned-copy", re: /supercharg|seamless|\bpowerful\b|unleash|game-chang|revolutioni/i, text: "banned marketing word (quality-bar 4)" },
  { id: "ads-wording", re: /sponsor|affiliate|\badvertis|\bpromoted\b/i, text: "ad / sponsored wording: a human must read each hit", warn: true },
];

function greps() {
  const allow = loadJSON(resolve(SIM_DIR, "allow.json"), []);
  const files = shippedFiles().filter((p) => /\.(m?js|css|html|xhtml|json|ftl)$/.test(p));
  const hits = Object.fromEntries(RULES.map((r) => [r.id, []]));
  const lines = new Map(files.map((f) => [f, readFileSync(f, "utf8").split("\n")]));
  for (const [f, ls] of lines) {
    ls.forEach((l, i) => {
      for (const r of RULES) if (r.re.test(l)) hits[r.id].push({ file: rel(f), line: i + 1, l });
    });
  }
  return RULES.map((r) => {
    const fresh = hits[r.id].filter((h) => !allow.some((a) => a.rule === r.id && a.file === h.file && h.l.includes(a.contains)));
    const allowed = hits[r.id].length - fresh.length;
    const where = fresh.slice(0, 3).map((h) => `${h.file}:${h.line}`).join(", ");
    const tail = allowed ? ` (${allowed} allow-listed in allow.json)` : "";
    if (!fresh.length) return res(`static:grep-${r.id}`, allowed ? "WARN" : "PASS", allowed ? `0 new${tail}` : "0 hits");
    return res(`static:grep-${r.id}`, r.warn ? "WARN" : "FAIL", `${fresh.length} hit(s): ${where}${tail}`);
  });
}

function mplHeaders() {
  const missing = shippedFiles()
    .filter((p) => /\.(m?js|css|html|xhtml|mn)$/.test(p))
    .filter((p) => !readFileSync(p, "utf8").split("\n").slice(0, 8).join("\n").includes("subject to the terms of the Mozilla Public"))
    .map(rel);
  return [res("static:mpl-header", missing.length ? "FAIL" : "PASS", missing.length ? `${missing.length} without header: ${missing.slice(0, 4).join(", ")}` : "every shipped source file has the MPL header")];
}

function invariants() {
  const out = [];
  const read = (p) => (exists(p) ? readFileSync(resolve(ROOT, p), "utf8") : "");
  out.push(res("invariant:update-url-dead", /updates\.akibrowser\.invalid/.test(read("surfer.json")) ? "PASS" : "FAIL", "surfer.json update URL must stay .invalid"));
  out.push(res("invariant:license", exists("LICENSE") ? "PASS" : "FAIL", "LICENSE (MPL 2.0) present"));
  const sig = ["prefs/zen/chrome-webstore.yaml", ...walk(resolve(ROOT, "prefs")).map(rel)].filter((p, i, a) => a.indexOf(p) === i && p.endsWith(".yaml"))
    .filter((p) => /xpinstall\.signatures\.required[\s\S]{0,80}?value:\s*false/.test(read(p)));
  out.push(res("invariant:signatures-enforced", sig.length ? "FAIL" : "PASS", sig.length ? `signature enforcement turned off in ${sig.join(", ")} (plan decision F: must be ON)` : "no pref turns extension signature checks off"));
  return out;
}

export const notSimulated = [
  "ESLint (not installed in the repo); only `node --check` syntax is run",
  "Anything that needs the Gecko engine: chrome:// registration actually serving, prefs actually applied, actors, JSActor messages",
];

export async function run() {
  return [...unitTests(), ...prefYaml(), ...packagedPaths(), ...syntax(), ...greps(), ...mplHeaders(), ...invariants()];
}
