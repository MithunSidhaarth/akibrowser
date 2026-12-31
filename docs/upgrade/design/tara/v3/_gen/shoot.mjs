import { chromium } from "file:///C:/Users/Mithun%20Sidhaarth%20AM/akibrowser-1/docs/upgrade/design/_tools/node_modules/playwright/index.mjs";
import path from "node:path";
const dir = process.argv[2], b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 760 } }), errs = [];
pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => m.type() === "error" && !/favicon|ERR_FILE_NOT_FOUND/.test(m.text()) && errs.push(m.text()));
const S = { focus: ["z=md&w=dawn&m=dark", "z=lg&w=night&m=light&x=long&p=pause", "z=sm&w=busy&m=dark&p=run", "z=md&w=busy&m=light&mat=baked&s=1.25"],
  countdown: ["z=md&w=night&m=dark", "z=md&w=day&m=light&x=long", "z=lg&w=day&m=light&x=long", "z=sm&w=busy&m=dark"],
  month: ["z=md&w=dawn&m=dark", "z=md&w=night&m=light", "z=lg&w=night&m=light&x=long", "z=sm&w=busy&m=dark"],
  clock: ["z=md&w=dawn&m=dark", "z=md&w=night&m=light&v=analog", "z=lg&w=day&m=light&x=long", "z=lg&w=dusk&m=dark&p=plan&v=analog", "z=sm&w=busy&m=dark"],
  system: ["z=md&w=dawn&m=dark", "z=md&w=day&m=light&p=desktop&x=long", "z=lg&w=night&m=light&x=long", "z=lg&w=busy&m=dark&p=diskfull", "z=sm&w=dusk&m=dark&p=low"] };
for (const k of Object.keys(S)) if (process.env.ONLY && !process.env.ONLY.split(",").includes(k)) delete S[k];
for (const [n, qs] of Object.entries(S)) for (const q of qs) {
  await pg.goto("file:///" + path.join(dir, `w-${n}.html`).replace(/\\/g, "/") + "?" + q); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(700); await pg.mouse.move(0, 0);
  await pg.screenshot({ path: path.join(dir, `shots-w-${n}-${q.replace(/[=&.]/g, "_")}.png`) }); }
await b.close(); console.log("errors:", errs.length ? errs : "none");
