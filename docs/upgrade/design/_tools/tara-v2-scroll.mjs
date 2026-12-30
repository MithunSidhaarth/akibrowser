// Scroll frames + recording of the Tara v2 scenes. node _tools/tara-v2-scroll.mjs [video]  (run from design/)
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs";
const root = path.resolve(import.meta.dirname, "../tara/v2"); const url = "file:///" + path.join(root, "index.html").replace(/\\/g, "/") + "?noloader";
const video = process.argv[2] === "video"; const b = await chromium.launch(); const errs = [];
const vdir = path.join(root, "shots", "_vid");
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...(video ? { recordVideo: { dir: vdir, size: { width: 1280, height: 800 } } } : {}) });
const p = await ctx.newPage(); p.on("console", m => m.type() === "error" && errs.push(m.text())); p.on("pageerror", e => errs.push(String(e)));
await p.goto(url); await p.waitForTimeout(1800);
if (video) { const total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); for (let y = 0; y < total; y += 70) { await p.mouse.wheel(0, 70); await p.waitForTimeout(24); } await p.waitForTimeout(1200); }
else {
  const secs = ["#press", "#layouts", "#icons", "#sky", "#light", "#get"]; const fr = { "#press": [.04, .3, .55, .8, .97], "#layouts": [.02, .22, .45, .7, .97], "#icons": [.1, .5], "#sky": [.05, .35, .65, .95], "#light": [.1, .5, .9], "#get": [.05, .25, .42, .6, .8, .98] };
  for (const s of secs) for (const f of fr[s]) { const y = await p.evaluate(([s, f]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return Math.max(0, r.top + scrollY + f * (r.height - innerHeight)); }, [s, f]);
    await p.evaluate(v => window.lenis ? lenis.scrollTo(v, { immediate: true, force: true }) : scrollTo(0, v), y); await p.waitForTimeout(1100); await p.screenshot({ path: path.join(root, "shots", `scene-${s.slice(1)}-${String(Math.round(f * 100)).padStart(3, "0")}.png`) }); } }
await ctx.close(); await b.close();
if (video && fs.existsSync(vdir)) { for (const f of fs.readdirSync(vdir)) if (f.endsWith(".webm")) fs.renameSync(path.join(vdir, f), path.join(root, "shots", "scroll-journey.webm")); fs.rmSync(vdir, { recursive: true, force: true }); }
console.log(errs.length ? "ERRORS " + errs.join(" | ") : "no console errors");
