// WCAG contrast of every text node over its real rendered background, per sky.
// Hides text, screenshots, samples the brightest pixel under each text box, then composites the real text colour.
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs";
const root = path.resolve(import.meta.dirname, "../tara"); const b = await chromium.launch();
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const L = ([r, g, bl]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(bl);
const out = []; let worst = 99;
for (const sky of ["dawn", "day", "sunset", "night"]) for (const style of [1, 2, 3]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.goto("file:///" + path.join(root, "widgets-desktop.html").replace(/\\/g, "/") + `?only=ribbon&w=${style}&s=${sky}`); await pg.waitForTimeout(1600);
  const items = await pg.evaluate(() => { const r = []; const w = document.createTreeWalker(document.querySelector(".desk"), NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; if (!n.textContent.trim()) continue; const e = n.parentElement; const cs = getComputedStyle(e);
      if (e.closest(".win,.lookpanel")) continue; const ly = e.closest(".lay"); if (ly && getComputedStyle(ly).opacity !== "1") continue; if (e.closest(".lookpanel")) continue; const rg = document.createRange(); rg.selectNodeContents(n); const bb = rg.getBoundingClientRect(); if (bb.width < 2) continue;
      r.push({ t: n.textContent.trim().slice(0, 24), c: cs.color, fs: parseFloat(cs.fontSize) * (document.querySelector(".desk").getBoundingClientRect().width / 1280), x: bb.x, y: bb.y, w: bb.width, h: bb.height, big: parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700) }); } return r; });
  await pg.addStyleTag({ content: ".desk *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important} .desk svg *{stroke:none!important;fill:none!important} .desk .ic svg,.desk .art{visibility:hidden}" });
  const b64 = (await pg.screenshot()).toString("base64"); const cv = await b.newPage();
  const px = await cv.evaluate(async ({ b64, items }) => { const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    return items.map(it => { let best = -1, bp = [0, 0, 0]; const x0 = Math.max(0, Math.floor(it.x)), y0 = Math.max(0, Math.floor(it.y)), w = Math.max(1, Math.min(c.width - x0, Math.ceil(it.w))), h = Math.max(1, Math.min(c.height - y0, Math.ceil(it.h)));
      const d = g.getImageData(x0, y0, w, h).data; for (let i = 0; i < d.length; i += 8) { const l = .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]); if (l > best) { best = l; bp = [d[i], d[i + 1], d[i + 2]]; } } return bp; }); }, { b64, items });
  await cv.close();
  items.forEach((it, k) => { const p = px[k], best = L(p), m = it.c.match(/[\d.]+/g).map(Number), a = m[3] ?? 1, fg = [0, 1, 2].map(q => m[q] * a + p[q] * (1 - a)); const lf = L(fg), cr = (Math.max(lf, best) + .05) / (Math.min(lf, best) + .05), need = it.big ? 3 : 4.5;
    worst = Math.min(worst, cr / need); if (cr < need) out.push(`${sky}/s${style}  ${cr.toFixed(2)} < ${need}  "${it.t}" bg=${p}`); });
  await pg.close();
}
await b.close(); console.log(out.length ? out.join("\n") : "all text passes AA (worst ratio vs need: " + worst.toFixed(2) + "x)");
