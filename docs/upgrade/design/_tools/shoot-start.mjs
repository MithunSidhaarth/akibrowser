// Renders every start theme in every state to features/shots/start-<theme>-<variant>.png and checks each for console errors and overflow.
// node shoot-start.mjs [theme ...]
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs";
const root = path.resolve(import.meta.dirname, ".."); const shots = path.join(root, "features/shots"); fs.mkdirSync(shots, { recursive: true });
const all = ["quiet", "launchpad", "columns", "ledger", "workbench"]; const themes = process.argv.length > 2 ? process.argv.slice(2) : all;
const V = [["d-light", 1440, 900, "theme=light"], ["d-dark", 1440, 900, "theme=dark"], ["d-empty", 1440, 900, "theme=light&empty=1"], ["p-light", 390, 844, "theme=light"], ["p-dark", 390, 844, "theme=dark"], ["p-empty", 390, 844, "theme=light&empty=1"]];
const b = await chromium.launch(); let bad = 0;
for (const t of themes) for (const [v, w, h, q] of V) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "reduce" }); const errs = [];
  p.on("console", m => m.type() === "error" && errs.push(m.text())); p.on("pageerror", e => errs.push(String(e))); p.on("requestfailed", r => errs.push("failed " + r.url()));
  await p.goto("file:///" + path.join(root, `features/start/${t}.html`).replace(/\\/g, "/") + "?" + q); await p.waitForTimeout(120);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await p.screenshot({ path: path.join(shots, `start-${t}-${v}.png`) }); await p.close();
  if (errs.length || over > 0) { bad++; console.log(t, v, errs.join(" | ") || "", over > 0 ? `OVERFLOW ${over}px` : ""); }
}
await b.close(); console.log(bad ? `${bad} problem(s)` : `${themes.length * V.length} shots, no console errors, no overflow`);
