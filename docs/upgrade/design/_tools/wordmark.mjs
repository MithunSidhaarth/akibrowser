// The "aki" wordmark: drawn from the mark's own strokes (monoline, round caps), so it needs no font licence.
// node wordmark.mjs  -> ../icon/aki-wordmark*.svg and a test render
import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
const out = path.resolve(import.meta.dirname, "../icon");
const w = 15, r = 26, B = 100, cy = B - w / 2 - r;          // baseline at 100, ring centre-line
const top = cy - r, bot = cy + r;                            // stem ends match the ring
const ax = 7 + w / 2 + r, as = ax + r + w * .5;              // a: ring + stem (same geometry as the mark)
const ks = as + w + 21, asc = 12;                            // k stem, ascender top
const jy = cy + 4, kx = ks + w * .3;                         // k junction
const ka = [ks + 31, top], kl = [ks + 33, bot];              // arm end, leg end
const is = ks + 33 + w + 18;                                 // i stem
const W = is + w / 2 + 7;
const body = (c) => `<g fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">
<circle cx="${ax}" cy="${cy}" r="${r}"/><path d="M${as} ${top}V${bot}"/>
<path d="M${ks} ${asc}V${bot}"/><path d="M${kx} ${jy}L${ka[0]} ${ka[1]}"/><path d="M${kx + 9} ${jy - 9}L${kl[0]} ${kl[1]}"/>
<path d="M${is} ${top}V${bot}"/></g><circle cx="${is}" cy="${asc + w / 2 - 1}" r="${w / 2 + 1}" fill="${c}"/>`;
const svg = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${B + 8}">${body(c)}</svg>\n`;
fs.writeFileSync(path.join(out, "aki-wordmark.svg"), svg("#17131F")); fs.writeFileSync(path.join(out, "aki-wordmark-white.svg"), svg("#FFFFFF"));
const t = path.join(out, "_wm.html");
fs.writeFileSync(t, `<body style="margin:0;padding:40px;background:#f4f2ee;display:grid;gap:40px;font:14px system-ui"><div style="display:flex;gap:28px;align-items:center"><img src="aki-plate.svg" width="96"><img src="aki-wordmark.svg" height="72"></div><div style="display:flex;gap:28px;align-items:center;background:#100f14;padding:24px;border-radius:16px"><img src="aki-mark.svg" width="72"><img src="aki-wordmark-white.svg" height="48"></div><div style="display:flex;gap:16px;align-items:center"><img src="aki-plate.svg" width="28"><img src="aki-wordmark.svg" height="20"><span style="font:600 22px system-ui">Aki</span></div></body>`);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 700, height: 460 }, deviceScaleFactor: 2 });
await p.goto("file:///" + t.replace(/\\/g, "/")); await p.screenshot({ path: path.join(out, "_wm.png") }); await b.close(); fs.unlinkSync(t);
