// Layer 2: render every start theme in a real Chromium and assert on the result.
// Matrix per theme: 2 viewports x light/dark x reduced motion on/off x data state
// (sample = no browser bridge, empty = bridge present but nothing in it).
//
// Asserts: no console errors, no network except file:, no horizontal overflow,
// layout shift under the limit, text contrast (WCAG), sample data is labelled,
// every visible <kbd> hint does something when pressed (heuristic -> WARN).
//
// Playwright is not a repo dependency. Point SIM_PW_DIR at a folder that has it
// installed (npm i playwright; npx playwright install chromium) or run from one.
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, res, config } from "./lib.mjs";

const THEME_DIR = resolve(ROOT, "src/aki/newtab/themes");

function loadPlaywright() {
  const paths = [process.env.SIM_PW_DIR, ROOT, process.cwd()].filter(Boolean);
  const req = createRequire(import.meta.url);
  for (const p of paths) {
    try { return req(req.resolve("playwright", { paths: [p] })); } catch { /* try next */ }
  }
  return null;
}

// Runs inside the page. Returns a plain object; no closures leave the page.
function inPage() {
  const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (css) => { // any CSS colour syntax -> [r,g,b,a]
    cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = css; cv.fillRect(0, 0, 1, 1);
    const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, bot) => { // composite top over bot
    const a = top[3] + bot[3] * (1 - top[3]);
    return a === 0 ? [0, 0, 0, 0] : [0, 1, 2].map((i) => (top[i] * top[3] + bot[i] * bot[3] * (1 - top[3])) / a).concat(a);
  };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

  const contrast = { measured: 0, indeterminate: 0, failing: [], min: 99 };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let t; (t = walker.nextNode());) {
    const el = t.parentElement;
    if (!el || seen.has(el) || !t.textContent.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue;
    seen.add(el);
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || cs.visibility === "hidden" || cs.display === "none" || el.disabled) continue;
    // Walk up: collect opacity, find the opaque background under the text.
    let opacity = 1, layers = [], indet = null;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      opacity *= parseFloat(s.opacity);
      if (s.backgroundImage !== "none") { indet = "gradient/image behind text"; break; }
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) { layers.unshift(c); if (c[3] >= 0.99) break; }
    }
    if (opacity < 0.05) continue; // effectively invisible
    if (indet || !layers.length || layers[0][3] < 0.99) { contrast.indeterminate++; continue; }
    let bg = layers[0];
    for (const l of layers.slice(1)) bg = over(l, bg);
    const fg0 = rgba(cs.color);
    const fg = over([fg0[0], fg0[1], fg0[2], fg0[3] * opacity], bg);
    const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700;
    const need = px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5;
    const cr = ratio(fg, bg);
    contrast.measured++;
    contrast.min = Math.min(contrast.min, cr);
    if (cr < need) contrast.failing.push({ ratio: +cr.toFixed(2), need, px, text: t.textContent.trim().slice(0, 28), tag: el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : "") });
  }
  contrast.failing.sort((a, b) => a.ratio - b.ratio);

  const root = document.documentElement;
  const visibleText = document.body.innerText || "";
  const sample = !!window.__sampleUsed; // set by the AkiData wrapper from addInitScript
  return {
    overflow: root.scrollWidth - root.clientWidth,
    contrast,
    sample,
    sampleLabelled: [...document.querySelectorAll(".aki-sample")].some((e) => e.getBoundingClientRect().width > 0 && e.textContent.trim()) || /sample/i.test(visibleText),
    textLen: visibleText.trim().length,
    kbds: [...document.querySelectorAll("kbd")].filter((k) => k.getBoundingClientRect().width > 0).map((k) => k.textContent.trim()),
  };
}

function keyFor(label) {
  const m = { esc: "Escape", enter: "Enter", "↵": "Enter", "⏎": "Enter", "/": "/", tab: "Tab", space: " " };
  const l = label.toLowerCase();
  if (m[l]) return { key: m[l] };
  const c = /^(?:ctrl|⌃|cmd|⌘)\s*\+?\s*(\w)$/i.exec(label);
  if (c) return { key: c[1].toLowerCase(), ctrl: true };
  return label.length === 1 ? { key: label } : null;
}

export const notSimulated = [
  "The start-page CSP (meta tag, chrome: only): the sim loads from file:// with CSP bypassed; tools/aki/tests/newtab-csp.test.mjs checks the policy text, only a Gecko build proves chrome:// accepts it",
  "Contrast over gradients, images, blurred or overlapping layers is marked 'indeterminate' and not measured",
  "Real data states: the 'empty' state is a stub bridge, not the real chrome newtab actor",
  "Real fonts, GPU, and Gecko rendering: this is Chromium with system fonts, so layout can differ by a few px in the build",
  "Frame rate (60 fps) and animation interruption: not measured; the sim checks which properties animate, infinite loops and idle work, not fps",
  "First paint is Chromium on file:// (a proxy); the real number comes from the CI smoke on the Gecko build",
  "Animations that only start on interaction (edit mode, hover) are not triggered here; the static grep rules cover those",
];

// Proves the contrast maths before we trust it: #767676 on white is 4.54:1 (just passes AA),
// #777 on white is 4.48:1 (just fails), 24px #959595 on white is 2.95:1 (fails the 3:1 large-text rule).
async function selfTest(browser) {
  const page = await browser.newPage();
  await page.setContent('<body style="background:#fff;margin:0"><p id=a style="color:#767676;font:16px sans-serif">pass</p><p id=b style="color:#777;font:16px sans-serif">fail</p><p style="color:#959595;font:24px sans-serif">large fail</p><p style="color:#000;font:16px sans-serif">black</p>');
  const m = await page.evaluate(inPage);
  await page.close();
  const f = m.contrast.failing.map((x) => x.text).sort().join(",");
  const ok = m.contrast.measured === 4 && f === "fail,large fail";
  return res("render:selftest", ok ? "PASS" : "FAIL", ok ? "contrast maths agrees with known pairs" : `harness bug: measured ${m.contrast.measured}, failing [${f}]`);
}

export async function run(opts = {}) {
  const pw = loadPlaywright();
  if (!pw) return [res("render:playwright", "SKIP", "playwright not found; set SIM_PW_DIR to a folder with it installed (npm i playwright; npx playwright install chromium)")];
  let browser;
  try { browser = await pw.chromium.launch(); } catch (e) { return [res("render:chromium", "SKIP", `chromium would not launch: ${String(e.message).split("\n")[0]}`)]; }

  const results = [await selfTest(browser)];
  const all = readdirSync(THEME_DIR).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).sort();
  const wanted = opts.themes ? opts.themes : all;
  for (const theme of wanted) {
    const kept = opts.allKept || config.keptThemes.includes(theme);
    const tag = kept ? "" : " (cut theme, report only)";
    const agg = { errors: new Set(), net: new Set(), overflow: [], cls: [], contrast: [], unlabelled: [], dead: new Set(), blank: [], indet: 0, measured: 0, kbdSeen: new Set(), kbdLabels: new Set(), maxLoad: 0, runs: 0, fcp: [], idle: [], polling: [], anim: new Set(), infinite: new Set(), rmBad: [] };
    const combos = [];
    for (const [w, h] of config.viewports)
      for (const scheme of ["light", "dark"])
        for (const motion of ["no-preference", "reduce"])
          for (const state of ["sample", "empty"]) combos.push({ w, h, scheme, motion, state });
    // A small pool: each combo gets its own browser context, 6 at a time.
    const runCombo = async ({ w, h, scheme, motion, state }) => {
      const combo = `${w}x${h}/${scheme}/${motion === "reduce" ? "reduced" : "motion"}/${state}`;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: motion, bypassCSP: true });
      const page = await ctx.newPage();
      page.on("console", (m) => { if (m.type() === "error") agg.errors.add(m.text().slice(0, 120)); });
      page.on("pageerror", (e) => agg.errors.add(String(e).slice(0, 120)));
      page.on("request", (q) => { if (!/^(file|data|blob|about):/.test(q.url())) agg.net.add(q.url().slice(0, 90)); });
      await page.addInitScript((st) => {
        window.__cls = 0;
        // Performance probes (quality-bar 3b): timers, rAF loops and animations.
        const P = (window.__perf = { intervals: new Map(), idle: false, intervalFires: 0, timeoutFires: 0, rafFires: 0, anim: new Set(), infinite: new Set() });
        const si = window.setInterval, ci = window.clearInterval, sto = window.setTimeout, raf = window.requestAnimationFrame;
        window.setInterval = function (fn, ms, ...a) {
          const id = si.call(window, function (...b) { if (P.idle) P.intervalFires++; return typeof fn === "function" ? fn.apply(this, b) : undefined; }, ms, ...a);
          P.intervals.set(id, Number(ms) || 0);
          return id;
        };
        window.clearInterval = function (id) { P.intervals.delete(id); return ci.call(window, id); };
        window.setTimeout = function (fn, ms, ...a) { return sto.call(window, function (...b) { if (P.idle) P.timeoutFires++; return typeof fn === "function" ? fn.apply(this, b) : undefined; }, ms, ...a); };
        window.requestAnimationFrame = function (cb) { return raf.call(window, function (t) { if (P.idle) P.rafFires++; return cb(t); }); };
        const OK = new Set(["offset", "easing", "composite", "computedOffset", "transform", "opacity", "translate", "rotate", "scale"]);
        const look = (an, label) => {
          try {
            for (const k of an.effect.getKeyframes()) for (const prop of Object.keys(k)) if (!OK.has(prop)) P.anim.add(`${prop} (${label})`);
            if (an.effect.getComputedTiming().iterations === Infinity) P.infinite.add(label);
          } catch { /* animation already gone */ }
        };
        addEventListener("animationstart", (e) => { const an = e.target.getAnimations?.().find((x) => x.animationName === e.animationName); if (an) look(an, `@keyframes ${e.animationName}`); }, true);
        addEventListener("transitionstart", (e) => { if (!OK.has(e.propertyName)) P.anim.add(`${e.propertyName} (transition)`); }, true);
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (...args) { const an = animate.apply(this, args); look(an, "element.animate()"); return an; };
        try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); } catch { /* old engine */ }
        // Wrap both data layers (AkiData, AkiLive) the moment they are assigned, and record
        // whether any getter handed the theme sample data. The 'sample-label' check reads this.
        for (const name of ["AkiData", "AkiLive"]) {
          let obj;
          Object.defineProperty(window, name, { configurable: true, get: () => obj, set: (v) => {
            obj = v;
            for (const k of ["spaces", "stats", "reading", "playing", "dev"]) {
              const f = v && v[k];
              if (typeof f === "function") v[k] = function (...a) { const r = f.apply(this, a); if (Array.isArray(r) ? r.some((x) => x && x.sample) : r && r.sample) window.__sampleUsed = true; return r; };
            }
          } });
        }
        if (st === "empty") window.__akiNewtab = { spaces: [], tiles: [], actions: {} };
      }, state);
      const t0 = Date.now();
      await page.goto(pathToFileURL(resolve(THEME_DIR, theme + ".html")).href, { waitUntil: "load" });
      agg.maxLoad = Math.max(agg.maxLoad, Date.now() - t0);
      await page.waitForTimeout(opts.settleMs ?? 800);
      // Idle window: no input for idleMs. Count timers and frames that still run.
      await page.evaluate(() => { const P = window.__perf; P.idle = true; P.intervalFires = P.timeoutFires = P.rafFires = 0; });
      await page.waitForTimeout(config.idleMs ?? 1500);
      const perf = await page.evaluate(() => {
        const P = window.__perf; P.idle = false;
        const inf = document.getAnimations().filter((a) => a.playState === "running" && a.effect && a.effect.getComputedTiming().iterations === Infinity);
        return {
          intervals: [...P.intervals.values()], intervalFires: P.intervalFires, timeoutFires: P.timeoutFires, rafFires: P.rafFires,
          anim: [...P.anim], infinite: [...P.infinite], infRunning: inf.map((a) => a.animationName || "element.animate()"),
          fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null,
        };
      });
      const m = await page.evaluate(inPage);
      const cls = await page.evaluate(() => window.__cls);
      if (perf.fcp != null) agg.fcp.push(perf.fcp);
      const fast = perf.intervals.filter((ms) => ms <= 1000);
      const rafLoop = perf.rafFires > (config.idleRafMax ?? 15);
      if (fast.length || rafLoop) agg.idle.push(`${combo}: ${fast.length ? `${fast.length} timer(s) every ${fast.join("/")} ms` : ""}${fast.length && rafLoop ? ", " : ""}${rafLoop ? `${perf.rafFires} frames in ${config.idleMs ?? 1500} ms idle` : ""}`);
      if (perf.timeoutFires > 3) agg.polling.push(`${combo}: ${perf.timeoutFires} setTimeout calls while idle`);
      perf.anim.forEach((a) => agg.anim.add(a));
      perf.infinite.concat(perf.infRunning).forEach((a) => agg.infinite.add(a));
      if (motion === "reduce" && (perf.infRunning.length || rafLoop)) agg.rmBad.push(`${combo}: ${perf.infRunning.length ? `still running ${perf.infRunning.join(", ")}` : `${perf.rafFires} frames while idle`}`);
      agg.runs++;
      if (m.overflow > 0) agg.overflow.push(`${combo} +${m.overflow}px`);
      if (cls > config.clsLimit) agg.cls.push(`${combo} ${cls.toFixed(3)}`);
      if (m.textLen < 20) agg.blank.push(combo);
      agg.measured += m.contrast.measured; agg.indet += m.contrast.indeterminate;
      if (m.contrast.failing.length) agg.contrast.push({ combo, n: m.contrast.failing.length, worst: m.contrast.failing[0] });
      if (state === "sample" && m.sample && !m.sampleLabelled) agg.unlabelled.push(combo);
      for (const l of m.kbds) agg.kbdLabels.add(l);
      await ctx.close();
    };
    // Cut themes are only sampled (2 combos) unless --full: they are about to be deleted.
    const queue = kept || opts.full ? [...combos] : combos.filter((c) => c.scheme === "light" && c.motion === "no-preference" && c.state === "sample");
    await Promise.all(Array.from({ length: opts.workers ?? 6 }, async () => { for (let c; (c = queue.shift());) await runCombo(c).catch((e) => agg.errors.add(`harness: ${String(e.message).split("\n")[0].slice(0, 100)}`)); }));
    // Key hints run on their own page with the network blocked, so a hint that opens a
    // site (e.g. "1" opens the first tile) cannot add requests or errors to the numbers above.
    if (agg.kbdLabels.size) {
      const ctx = await browser.newContext({ viewport: { width: config.viewports[0][0], height: config.viewports[0][1] }, bypassCSP: true });
      await ctx.route((u) => !/^(file|data|blob|about):/.test(u.href), (r) => r.abort());
      const url = pathToFileURL(resolve(THEME_DIR, theme + ".html")).href;
      for (const label of agg.kbdLabels) {
        const k = keyFor(label);
        if (!k) { agg.dead.add(`"${label}" (cannot map to a key)`); continue; }
        agg.kbdSeen.add(label);
        const page = await ctx.newPage();
        await page.goto(url, { waitUntil: "load" });
        await page.waitForTimeout(400);
        const changed = await page.evaluate((k) => new Promise((done) => {
          const before = location.href + document.activeElement?.outerHTML?.slice(0, 80);
          const mo = new MutationObserver(() => { mo.disconnect(); done(true); });
          mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
          const ev = (type) => new KeyboardEvent(type, { key: k.key, ctrlKey: !!k.ctrl, bubbles: true, cancelable: true });
          (document.activeElement || document.body).dispatchEvent(ev("keydown"));
          document.dispatchEvent(ev("keyup"));
          setTimeout(() => { mo.disconnect(); done(before !== location.href + document.activeElement?.outerHTML?.slice(0, 80)); }, 250);
        }), k).catch(() => true); // the page navigated away: that is an effect
        await page.close();
        if (!changed) agg.dead.add(`"${label}"`);
      }
      await ctx.close();
    }
    const id = (c) => `render:${theme}:${c}`;
    const bad = (cond, ok, why) => res(id(why.name), cond ? (kept ? "FAIL" : "WARN") : "PASS", cond ? `${why.text}${tag}` : ok);
    results.push(bad(agg.errors.size, `0 console errors in ${agg.runs} loads`, { name: "console", text: `${agg.errors.size} console error(s): ${[...agg.errors].slice(0, 2).join(" | ")}` }));
    results.push(bad(agg.net.size, "no network requests", { name: "network", text: `${agg.net.size} non-file request(s): ${[...agg.net].slice(0, 2).join(" | ")}` }));
    results.push(bad(agg.overflow.length, "no horizontal overflow", { name: "overflow", text: `${agg.overflow.length} combo(s) overflow: ${agg.overflow.slice(0, 2).join("; ")}` }));
    results.push(bad(agg.cls.length, `layout shift <= ${config.clsLimit}`, { name: "cls", text: `${agg.cls.length} combo(s) over ${config.clsLimit}: ${agg.cls.slice(0, 2).join("; ")}` }));
    const w = agg.contrast.sort((a, b) => a.worst.ratio - b.worst.ratio)[0];
    results.push(bad(agg.contrast.length, `${agg.measured} text nodes measured, ${agg.indet} indeterminate, none below AA`, { name: "contrast", text: `${agg.contrast.length} combo(s) below AA, worst ${w?.worst.ratio}:1 (needs ${w?.worst.need}) "${w?.worst.text}" <${w?.worst.tag}> at ${w?.combo}; ${agg.measured} measured, ${agg.indet} indeterminate` }));
    results.push(bad(agg.unlabelled.length, "sample data is labelled (or absent)", { name: "sample-label", text: `sample data shown with no visible 'sample' label in ${agg.unlabelled.length} combo(s)` }));
    results.push(bad(agg.blank.length, "page has visible text in every state", { name: "blank", text: `near-empty page in: ${agg.blank.slice(0, 2).join("; ")}` }));
    results.push(bad(agg.idle.length, "no 1 s timers or frame loops while idle", { name: "idle", text: `work while idle (3b): ${agg.idle.slice(0, 2).join("; ")}` }));
    results.push(res(id("polling"), agg.polling.length ? "WARN" : "PASS", agg.polling.length ? `${agg.polling[0]} (check by hand)` : "no setTimeout polling while idle"));
    results.push(bad(agg.anim.size, "every animation uses transform/opacity only", { name: "anim-compositor", text: `non-compositor animation (quality-bar 3): ${[...agg.anim].slice(0, 4).join(", ")}` }));
    results.push(bad(agg.infinite.size, "no infinite animation", { name: "anim-infinite", text: `infinite animation (3b): ${[...agg.infinite].slice(0, 4).join(", ")}` }));
    results.push(bad(agg.rmBad.length, "reduced motion stops looping motion", { name: "reduced-motion", text: `still moving with reduced motion: ${agg.rmBad.slice(0, 2).join("; ")}` }));
    const sorted = [...agg.fcp].sort((x, y) => x - y), med = sorted[Math.floor(sorted.length / 2)], budget = config.fcpBudgetMs ?? 100;
    results.push(med == null ? res(id("first-paint"), "SKIP", "no paint timing reported") : bad(med > budget, `first paint median ${Math.round(med)} ms, max ${Math.round(sorted.at(-1))} ms (budget ${budget} ms; Chromium proxy)`, { name: "first-paint", text: `first paint median ${Math.round(med)} ms > ${budget} ms budget (Chromium proxy, file://)` }));
    results.push(res(id("key-hints"), agg.dead.size ? "WARN" : "PASS", agg.dead.size ? `hint(s) with no observable effect when pressed: ${[...agg.dead].join(", ")} (heuristic: check by hand)` : agg.kbdSeen.size ? `${agg.kbdSeen.size} hint(s) respond` : "no <kbd> hints shown"));
  }
  await browser.close();
  return results;
}
