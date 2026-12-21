// Full-page PNG of a design page. node shoot.mjs <page.html relative to design/> <out.png relative to design/> [width] [theme] [extra query]
// Plus a console/overflow check so a broken page fails loudly.
import { chromium } from "playwright"; import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."); const [page, out, w = "1440", theme = "", q = ""] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errs = []; p.on("console", m => m.type() === "error" && errs.push(m.text())); p.on("pageerror", e => errs.push(String(e))); p.on("requestfailed", r => errs.push("failed " + r.url()));
const url = "file:///" + path.join(root, page).replace(/\\/g, "/") + (theme || q ? `?${[theme && "theme=" + theme, q].filter(Boolean).join("&")}` : "");
await p.goto(url); await p.waitForTimeout(250);
// paint lazy images and iframes that start below the fold, then return to the top
const total = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < total; y += 700) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(60); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
await p.screenshot({ path: path.join(root, out), fullPage: true }); await b.close();
console.log(out, errs.length ? "ERRORS: " + errs.join(" | ") : "no console errors", over > 0 ? `HORIZONTAL OVERFLOW ${over}px` : "no overflow");
