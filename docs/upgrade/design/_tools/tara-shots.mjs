// Element/viewport shots of the Tara site states. node tara/_shots.mjs  (run from design/)
import { chromium } from "playwright"; import path from "node:path";
const root = path.resolve(import.meta.dirname, "../tara"); const b = await chromium.launch();
const url = (p, q = "") => "file:///" + path.join(root, p).replace(/\\/g, "/") + q;
const errs = [];
async function shot(name, p, q, w, h, sel) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  pg.on("console", m => m.type() === "error" && errs.push(name + ": " + m.text())); pg.on("pageerror", e => errs.push(name + ": " + e));
  await pg.goto(url(p, q)); await pg.waitForTimeout(500);
  if (sel) await pg.locator(sel).first().scrollIntoViewIfNeeded(), await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(root, "shots", name + ".png"), fullPage: !!process.env.FULL && !sel || name.startsWith("widgets") });
  await pg.close();
}
const S = "site/index.html";
await shot("site-hero-default", S, "", 1440, 1000);
await shot("site-hero-dragged", S, "?drag=1", 1440, 1000);
await shot("site-hero-revealed-shelves-night", S, "?revealed=1&layout=shelves&sky=night&icons=frost", 1440, 1000);
await shot("site-hero-ribbon-day-mono", S, "?revealed=1&layout=ribbon&sky=day&icons=mono", 1440, 1000);
await shot("site-hero-monolith-sunset", S, "?revealed=1&layout=monolith&sky=sunset", 1440, 1000);
await shot("site-hero-mobile", S, "", 390, 844);
await shot("site-hero-mobile-revealed", S, "?revealed=1&layout=library&sky=night", 390, 844);
await shot("site-search-1440", S, "?q=intent", 1440, 900, "#alt");
const WG = "widgets.html", WD = "widgets-desktop.html";
for (const k of ["dawn", "day", "sunset", "night"]) await shot("widgets-gallery-" + k, WG, "?sky=" + k, 1440, 900);
const names = { 1: "frost", 2: "tint", 3: "etched" };
for (const w of [1, 2, 3]) { await shot("widgets-desk-" + names[w] + "-day", WD, `?w=${w}&s=day`, 1440, 900); await shot("widgets-desk-" + names[w] + "-night", WD, `?w=${w}&s=night&i=frost`, 1440, 900); }
for (const l of ["library", "shelves", "monolith", "ribbon"]) await shot("widgets-" + l + "-tint-dawn", WD, `?only=${l}&w=2&s=dawn`, 1440, 900);
await b.close(); console.log(errs.length ? "ERRORS " + errs.join(" | ") : "no console errors");
