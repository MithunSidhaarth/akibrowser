// Tara widget check: WCAG contrast of every text node over its real pane (worst case = specular peak) + text collisions.
// Usage: node tara-widget-check.mjs <dir with w-*.html> [name[:query|query...]] ...
//   e.g. node tara-widget-check.mjs ../tara/v3 clock:p=set|p=set&v=analog|p=empty dayarc
//   no widget args = Dev 3's five widgets. Env: ROOT (widget root selector, default "#tw, .tw"), WALLS (e.g. "day,busy"), TINT (extra CSS to test a token).
// Assumes each page takes URL params w (dawn|day|dusk|night|busy), m (dark|light), mat (wallpaper|baked), z (sm|md|lg), x (short|long), s (scale).
// Contrast: hide text + specular, screenshot, take the worst pane pixel under each text box (brightest AND darkest),
// also with --spec white added on top (pointer right over the text), composite the real text colour x opacity. Need 4.5 (3 for big text).
// Collisions: element boxes inside the 14 px padding box (scaled), no overlaps; S/M/L x short/long x scale 1/1.5.
import { chromium } from "playwright";
import path from "node:path";
const dir = path.resolve(process.argv[2] || "."), b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const ALL = { focus: [{ p: "idle" }, { p: "run" }, { p: "done" }], countdown: [{ p: "count" }, { p: "past" }, { p: "empty" }], month: [{}],
  clock: [{ p: "set" }, { p: "set", v: "analog" }, { p: "plan" }, { p: "empty" }],
  system: [{ p: "laptop" }, { p: "low" }, { p: "diskfull" }, { p: "desktop" }, { p: "empty" }] };
const ARGS = process.argv.slice(3), ROOT = process.env.ROOT || "#tw, .tw";
if (ARGS.length) { for (const k of Object.keys(ALL)) delete ALL[k]; for (const a of ARGS) { const [n, qs] = a.split(":"); ALL[n] = qs ? qs.split("|").map(q => Object.fromEntries(new URLSearchParams(q))) : [{}]; } }
const W = Object.fromEntries(Object.entries(ALL).filter(([k]) => !process.env.ONLY || process.env.ONLY.split(",").includes(k)));
const url = (n, q) => "file:///" + path.join(dir, `w-${n}.html`).replace(/\\/g, "/") + "?" + new URLSearchParams(q);
const go = async u => { await pg.goto(u); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(250); };
const fails = [], coll = [], agg = new Map(), combo = new Map(), wc = new Map(); let worst = 99, worstAt = "", runs = 0;
const ITEMS = sel => { const tw = document.querySelector(sel), out = [], w = document.createTreeWalker(tw, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode; if (!n.textContent.trim()) continue; let e = n.parentElement;
    /* skipped: screen-reader-only text, Month's hidden next ticket + flying ghost, grid overlay, inactive (dimmed/disabled) controls */
    if (e.closest(".sr,#under,.ghost,.gridov,.dim,[disabled]") || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    e = e.closest(".flap") || e.closest(".dg") || e;   /* digit rolls and flaps: the visible cell, not the clipped slots */
    const cs = getComputedStyle(n.parentElement), isSvg = n.parentElement instanceof SVGElement; let op = 1;
    for (let a = n.parentElement; a && a !== document.body; a = a.parentElement) op *= +getComputedStyle(a).opacity;
    const rg = document.createRange(); rg.selectNodeContents(n); const eb = e.getBoundingClientRect(), r0 = rg.getBoundingClientRect();
    /* clip the ink box to the element box: an ellipsis line's range runs past its visible end */
    const x1 = Math.max(r0.x, eb.x), y1 = Math.max(r0.y, eb.y), r = { x: x1, y: y1, width: Math.min(r0.right, eb.right) - x1, height: Math.min(r0.bottom, eb.bottom) - y1 };
    if (r.width < 2) continue; const fs = parseFloat(cs.fontSize);
    out.push({ t: n.textContent.trim().slice(0, 22), c: isSvg ? cs.fill : cs.color, op, x: r.x, y: r.y, w: r.width, h: r.height,
      ex: eb.x, ey: eb.y, ew: eb.width, eh: eb.height, flap: !!n.parentElement.closest(".flap"), big: fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700) }); }
  const tr = tw.getBoundingClientRect(), s = tr.width / tw.offsetWidth, pad = 14 * s; return { items: out, spec: parseFloat(getComputedStyle(tw).getPropertyValue("--spec")) || .10, box: [tr.x + pad, tr.y + pad, tr.right - pad, tr.bottom - pad] }; };
const PIX = async ({ b64, items }) => { const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode();
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
  const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = p => .2126 * lin(p[0]) + .7152 * lin(p[1]) + .0722 * lin(p[2]);
  return items.map(it => { const x0 = Math.max(0, Math.floor(it.x)), y0 = Math.max(0, Math.floor(it.y)), w = Math.max(1, Math.ceil(it.w)), h = Math.max(1, Math.ceil(it.h));
    const d = g.getImageData(x0, y0, w, h).data; let lo = [9, null], hi = [-1, null];
    for (let i = 0; i < d.length; i += 4) { const p = [d[i], d[i + 1], d[i + 2]], l = L(p); if (l < lo[0]) lo = [l, p]; if (l > hi[0]) hi = [l, p]; }
    return [lo[1], hi[1]]; }); };
const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = p => .2126 * lin(p[0]) + .7152 * lin(p[1]) + .0722 * lin(p[2]);
const cr = (col, op, bg) => { const m = col.match(/[\d.]+/g).map(Number), a = (m[3] ?? 1) * op, f = [0, 1, 2].map(q => m[q] * a + bg[q] * (1 - a)), x = L(f), y = L(bg); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// 1) contrast: every wallpaper x treatment x material, M and L, long text, every state
for (const [n, ps] of Object.entries(W)) for (const p of ps) for (const z of ["sm", "md", "lg"]) for (const w of (process.env.WALLS || "dawn,day,dusk,night,busy").split(",")) for (const m of ["dark", "light"]) for (const mat of ["wallpaper", "baked"]) {
  const q = { w, m, mat, z, x: "long", ...p }; await go(url(n, q)); await pg.mouse.move(0, 0); runs++;
  if (process.env.TINT) await pg.addStyleTag({ content: process.env.TINT });
  const { items, spec } = await pg.evaluate(ITEMS, ROOT);
  await pg.addStyleTag({ content: ROOT.split(",").map(r => `${r} *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important} ${r} svg text{fill:transparent!important} ${r}::after{display:none!important}`).join(" ") });
  const b64 = (await pg.screenshot()).toString("base64"), px = await pg.evaluate(PIX, { b64, items });
  items.forEach((it, k) => { const pk = q => q.map(c => c + (255 - c) * spec), r = Math.min(...[px[k][0], px[k][1], pk(px[k][0]), pk(px[k][1])].map(bg => cr(it.c, it.op, bg))), need = it.big ? 3 : 4.5;
    { const ck = `${w}/${m}/${mat}`, o = combo.get(ck); if (!o || r / need < o.q) combo.set(ck, { q: r / need, r, t: `${n} ${z} "${it.t}"` }); }
    { const wk = `${n}|${w}/${m}/${mat}`, o = wc.get(wk); if (!o || r / need < o.q) wc.set(wk, { q: r / need, r, t: `${z} ${Object.values(p).join("/")} "${it.t}"` }); }
    if (r / need < worst) { worst = r / need; worstAt = `${n} ${Object.values(p).join("/")} ${z} ${w}/${m}/${mat} "${it.t}" ${r.toFixed(2)}`; }
    if (r < need) { const key = `${n} ${z} "${it.t}" need ${need}`, o = agg.get(key); if (!o || r < o.r) agg.set(key, { r, at: `${Object.values(p).join("/")} ${w}/${m}/${mat}`, k: (o?.k || 0) + 1 }); else o.k++; fails.push(1); } });
}
// 2) collisions: element boxes inside the padding box, no overlaps; S/M/L x short/long x scale 1/1.5
for (const [n, ps] of Object.entries(W)) for (const p of ps) for (const z of ["sm", "md", "lg"]) for (const x of ["short", "long"]) for (const s of [1, 1.5]) {
  const q = { z, x, s, ...p }; await go(url(n, q)); const { items, box } = await pg.evaluate(ITEMS, ROOT), tag = `${n} ${Object.values(p).join("/")} ${z} ${x} s${s}`;
  const els = [...new Map(items.map(i => [`${i.ex},${i.ey},${i.ew},${i.eh}`, i])).values()];
  for (const i of els) if (i.ex < box[0] - .5 || i.ey < box[1] - .5 || i.ex + i.ew > box[2] + .5 || i.ey + i.eh > box[3] + .5) coll.push(`${tag} OUT "${i.t}"`);
  for (let a = 0; a < els.length; a++) for (let c = a + 1; c < els.length; c++) { const A = els[a], B = els[c];
    const ox = Math.min(A.ex + A.ew, B.ex + B.ew) - Math.max(A.ex, B.ex), oy = Math.min(A.ey + A.eh, B.ey + B.eh) - Math.max(A.ey, B.ey);
    const inside = (P, Q) => P.ex >= Q.ex - .5 && P.ey >= Q.ey - .5 && P.ex + P.ew <= Q.ex + Q.ew + .5 && P.ey + P.eh <= Q.ey + Q.eh + .5;
    if (ox > .5 && oy > .5 && !inside(A, B) && !inside(B, A)) coll.push(`${tag} OVERLAP "${A.t}" x "${B.t}"`); }
}
await b.close();
console.log(`contrast: ${runs} pages, ${fails.length} fails; worst ${worst.toFixed(2)}x of need at ${worstAt}`);
for (const [k, o] of agg) console.log(`${k}: min ${o.r.toFixed(2)} at ${o.at} (${o.k} cases)`);
for (const [k, o] of [...combo].sort()) console.log(`  ${k.padEnd(22)} worst ${o.r.toFixed(2)} (${(o.q * 100).toFixed(0)}% of need) ${o.t}`);
for (const n of Object.keys(W)) { const rows = [...wc].filter(([k]) => k.startsWith(n + "|")), bad = rows.filter(([, o]) => o.q < 1), lo = rows.reduce((a, [, o]) => Math.min(a, o.r), 99);
  console.log(`${n}: ${rows.length - bad.length}/${rows.length} phase x look combos pass, worst ${lo.toFixed(2)}`); bad.forEach(([k, o]) => console.log(`   FAIL ${k.split("|")[1]} ${o.r.toFixed(2)} ${o.t}`)); }
console.log(`collisions: ${coll.length}`); console.log(coll.slice(0, 40).join("\n"));
