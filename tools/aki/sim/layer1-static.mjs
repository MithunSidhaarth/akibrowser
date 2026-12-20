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

// .claude holds other sessions' worktrees; engine/ is the fetched Firefox source if present.
const SKIP_DIRS = new Set(["node_modules", ".git", "thumbs", ".claude", "engine"]);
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

// One line per rule. "warn" rules list hits for a human; the rest fail on a NEW hit.
// A hit is accepted in allow.json (with a reason) or is an open fault recorded in
// baseline.json (shown as KNOWN). Anything else is new and fails the run.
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
  // Performance budgets, quality-bar section 3b.
  { id: "timers", re: /\bsetInterval\s*\(/, text: "setInterval: needs a visible reason (3b idle)" },
  { id: "sync-io", re: /readUTF8File|readUTF8URI|NetUtil\.readInputStream|\.open\([^)]*,\s*false\s*\)|openFileOutputStream|nsIFileInputStream|nsIFileOutputStream|nsIConverterInputStream|IOUtils\.\w+Sync\b/, text: "synchronous I/O (3b main thread)" },
  { id: "infinite-animation", re: /animation[^;{}]*\binfinite\b|animation-iteration-count\s*:\s*infinite|iterations\s*:\s*Infinity/, text: "infinite animation (3b frames)", ext: /\.(css|html|m?js)$/ },
  { id: "invented-mb", re: /\d\s?(?:MB|GB)\b/, text: "a megabyte/gigabyte number shown to people (decision: no MB numbers unless measured)", ext: /\.(m?js|html|ftl)$/, code: true },
];

// Properties the compositor can animate without layout or paint (quality-bar section 3).
const COMPOSITOR = new Set(["transform", "opacity", "translate", "rotate", "scale", "offset", "offset-distance", "will-change"]);

/** @keyframes blocks and transition lists that animate anything but transform/opacity. */
function animationHits(f, text) {
  const out = [];
  const lineOf = (i) => text.slice(0, i).split("\n").length;
  for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    const bad = [...new Set([...m[2].matchAll(/([a-z-]+)\s*:/g)].map((x) => x[1]))].filter((p) => !COMPOSITOR.has(p));
    if (bad.length) out.push({ file: f, line: lineOf(m.index), l: `@keyframes ${m[1]} animates ${bad.join(", ")}` });
  }
  for (const m of text.matchAll(/transition(?:-property)?\s*:\s*([^;}{]+)/g)) {
    const props = m[1].split(",").map((x) => x.trim().split(/\s+/)[0]).filter((p) => p && !/^\d|^var\(|^none$|^\.|^inherit$|^initial$/.test(p));
    const bad = props.filter((p) => !COMPOSITOR.has(p));
    if (bad.length) out.push({ file: f, line: lineOf(m.index), l: `transition on ${bad.join(", ")} | ${m[0].trim().slice(0, 70)}` });
  }
  return out;
}

const keyOf = (rule, h) => `${rule}|${h.file}|${h.l.trim()}`;

/** Collect every rule's hits. Exported so run.mjs --update-baseline can write them. */
export function collectHits() {
  const files = shippedFiles().filter((p) => /\.(m?js|css|html|xhtml|json|ftl)$/.test(p));
  const hits = Object.fromEntries([...RULES.map((r) => [r.id, []]), ["anim-noncompositor", []]]);
  for (const f of files) {
    const text = readFileSync(f, "utf8").replaceAll("\r\n", "\n");
    text.split("\n").forEach((l, i) => {
      const comment = /^\s*(?:\/\/|\/?\*|#)/.test(l); // "code" rules skip comment-only lines
      for (const r of RULES) if ((!r.ext || r.ext.test(f)) && !(r.code && comment) && r.re.test(l)) hits[r.id].push({ file: rel(f), line: i + 1, l });
    });
    if (/\.(css|html|m?js)$/.test(f)) hits["anim-noncompositor"].push(...animationHits(rel(f), text));
  }
  return hits;
}

/** Split one rule's hits into allowed / known (baseline) / fresh. Pure, so selfTest() can check it. */
export function partition(ruleId, all, allow, base) {
  const isAllowed = (h) => allow.some((a) => a.rule === ruleId && (a.file === "*" || a.file === h.file) && h.l.includes(a.contains));
  const allowed = all.filter(isAllowed);
  const known = all.filter((h) => !isAllowed(h) && base.has(keyOf(ruleId, h)));
  const fresh = all.filter((h) => !isAllowed(h) && !base.has(keyOf(ruleId, h)));
  return { allowed, known, fresh };
}

function greps() {
  const allow = loadJSON(resolve(SIM_DIR, "allow.json"), []);
  const base = new Set(loadJSON(resolve(SIM_DIR, "baseline.json"), []));
  const hits = collectHits();
  const rules = [...RULES, { id: "anim-noncompositor", text: "animation on a non-compositor property (quality-bar 3)" }];
  return rules.map((r) => {
    const { allowed, known, fresh } = partition(r.id, hits[r.id], allow, base);
    const where = (list) => list.slice(0, 3).map((h) => `${h.file}:${h.line}`).join(", ") + (list.length > 3 ? ", ..." : "");
    const tail = [allowed.length && `${allowed.length} allowed (allow.json)`, known.length && `${known.length} known (baseline.json)`].filter(Boolean).join(", ");
    if (fresh.length) return res(`static:grep-${r.id}`, r.warn ? "WARN" : "FAIL", `${fresh.length} new hit(s), ${r.text}: ${where(fresh)}${tail ? ` (+ ${tail})` : ""}`);
    if (known.length) return res(`static:grep-${r.id}`, "KNOWN", `0 new; ${known.length} open on main: ${where(known)}${allowed.length ? `; ${allowed.length} allowed` : ""}`);
    return res(`static:grep-${r.id}`, allowed.length ? "WARN" : "PASS", allowed.length ? `0 new (${tail})` : "0 hits");
  });
}

// Proves the ratchet and the animation parser before their results are trusted.
function selfTest() {
  const h = (file, l) => ({ file, line: 1, l });
  const base = new Set([keyOf("timers", h("a.js", "setInterval(old, 1000)"))]);
  const allow = [{ rule: "timers", file: "*", contains: "setInterval(clock, 60000)" }];
  const p = partition("timers", [h("a.js", "setInterval(old, 1000)"), h("b.js", "setInterval(clock, 60000)"), h("c.js", "setInterval(newOne, 500)")], allow, base);
  const anim = animationHits("x.css", "@keyframes grow { from { height: 0 } to { height: 9px } }\n.a { transition: opacity .2s, transform .2s }\n.b { transition: box-shadow .2s }");
  const ok = p.known.length === 1 && p.allowed.length === 1 && p.fresh.length === 1 && p.fresh[0].file === "c.js"
    && anim.length === 2 && /height/.test(anim[0].l) && /box-shadow/.test(anim[1].l);
  return [res("static:harness-selftest", ok ? "PASS" : "FAIL", ok ? "ratchet (new/known/allowed) and animation parser behave" : `harness bug: ${JSON.stringify({ p: [p.known.length, p.allowed.length, p.fresh.length], anim })}`)];
}

/** The baseline: every current hit that is not allowed. Written only on purpose, by a reviewer. */
export function baselineKeys() {
  const allow = loadJSON(resolve(SIM_DIR, "allow.json"), []);
  const hits = collectHits();
  const keys = [];
  for (const [rule, list] of Object.entries(hits)) {
    if (RULES.find((r) => r.id === rule)?.warn) continue;
    for (const h of list) if (!allow.some((a) => a.rule === rule && (a.file === "*" || a.file === h.file) && h.l.includes(a.contains))) keys.push(keyOf(rule, h));
  }
  return [...new Set(keys)].sort();
}

// The plan forbids DisableDeveloperTools: it breaks Marionette, so the CI smoke test cannot run.
function policies() {
  const files = walk(ROOT).filter((p) => /policies\.json$/i.test(p) && !p.includes(`${"node_modules"}`));
  const bad = files.filter((p) => /DisableDeveloperTools/.test(readFileSync(p, "utf8"))).map(rel);
  return [res("static:policies-no-devtools-lock", bad.length ? "FAIL" : "PASS", bad.length ? `DisableDeveloperTools in ${bad.join(", ")}` : `${files.length} policies.json file(s), none lock developer tools`)];
}

// Heuristic, never fails: a Map/Set that only grows, or listeners that are never removed.
function unbounded() {
  const notes = [];
  for (const f of shippedFiles().filter((p) => /\.m?js$/.test(p) && !/[\\/]themes[\\/]/.test(p))) {
    const t = readFileSync(f, "utf8");
    const grows = /new (?:Map|Set)\(/.test(t) && /\.(?:set|add)\(/.test(t) && !/\.(?:delete|clear)\(/.test(t);
    const adds = (t.match(/\b(?:addEventListener|addObserver|addProgressListener|addTabsProgressListener)\(/g) || []).length;
    const removes = (t.match(/\b(?:removeEventListener|removeObserver|removeProgressListener|removeTabsProgressListener)\(/g) || []).length;
    if (grows) notes.push(`${rel(f)} (Map/Set never pruned)`);
    if (adds && !removes) notes.push(`${rel(f)} (${adds} listener(s), none removed)`);
  }
  return [res("static:unbounded-heuristic", notes.length ? "WARN" : "PASS", notes.length ? `${notes.length} to read by hand: ${notes.slice(0, 4).join("; ")}${notes.length > 4 ? "; ..." : ""}` : "no growing Map/Set or unremoved listeners found")];
}

// A pref read WITHOUT a default value throws if nothing defines the pref. So: every
// get*Pref("aki.x") with a single argument must name a pref defined in prefs/**/*.yaml.
function prefsDefined() {
  const defined = new Set();
  for (const f of walk(resolve(ROOT, "prefs")).filter((p) => p.endsWith(".yaml")))
    for (const m of readFileSync(f, "utf8").matchAll(/name:\s*([\w.-]+)/g)) defined.add(m[1]);
  const bad = [];
  for (const f of shippedFiles().filter((p) => /\.(m?js|xhtml|html)$/.test(p))) {
    for (const m of readFileSync(f, "utf8").matchAll(/get(?:Bool|Int|String|Char|Float)Pref\(\s*["'](aki\.[\w.-]+)["']\s*\)/g))
      if (!defined.has(m[1])) bad.push(`${m[1]} (${rel(f)})`);
  }
  return [res("static:prefs-defined", bad.length ? "FAIL" : "PASS", bad.length ? `${bad.length} read(s) with no default of an undefined pref: ${bad.slice(0, 3).join("; ")}` : `${defined.size} prefs defined; no default-less read of an undefined aki.* pref`)];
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
  "Grep rules are line-based: a timer or animation built across several lines, or by a helper, can slip past; the render sim catches some of these at runtime",
  "Anything that needs the Gecko engine: chrome:// registration actually serving, prefs actually applied, actors, JSActor messages",
];

export async function run() {
  return [...selfTest(), ...unitTests(), ...prefYaml(), ...packagedPaths(), ...syntax(), ...greps(), ...policies(), ...prefsDefined(), ...unbounded(), ...mplHeaders(), ...invariants()];
}
