// Frame sequences + video of the Tara v2 site. node _tools/tara-v2-frames.mjs <name> <script> (run from design/)
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs";
const root = path.resolve(import.meta.dirname, "../tara/v2"); const url = "file:///" + path.join(root, "index.html").replace(/\\/g, "/");
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); const errs = [];
const vdir = path.join(root, "shots", "_vid"); fs.mkdirSync(vdir, { recursive: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: vdir, size: { width: 1280, height: 800 } } });
const p = await ctx.newPage(); p.on("console", m => m.type() === "error" && errs.push(m.text())); p.on("pageerror", e => errs.push(String(e)));
await p.goto(url + (process.argv[3] || "")); const t0 = Date.now();
const times = [250, 900, 1500, 2100, 2700, 3300, 3800, 4400, 5200, 6200];
for (const t of times) { const w = t - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w); await p.screenshot({ path: path.join(root, "shots", `${process.argv[2] || "loader"}-${String(t).padStart(4, "0")}.png`) }); }
await ctx.close(); await b.close();
for (const f of fs.readdirSync(vdir)) if (f.endsWith(".webm")) fs.renameSync(path.join(vdir, f), path.join(root, "shots", `${process.argv[2] || "loader"}.webm`));
fs.rmSync(vdir, { recursive: true, force: true }); console.log(errs.length ? "ERRORS " + errs.join(" | ") : "no console errors");
