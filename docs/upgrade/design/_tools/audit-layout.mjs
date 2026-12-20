// Layout audit: sidebar width x text scale. Reports clipped text and overlapping siblings; saves screenshots.
// node audit-layout.mjs  (pages: spaces, private)
import { chromium } from "playwright"; import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."); const url = (p) => "file:///" + path.join(root, "features", p).replace(/\\/g, "/");
const WIDTHS = [["narrow", 220], ["default", 280], ["wide", 360]]; const SCALES = [1, 1.25, 1.5];
const SIZES = { "2xs": 11, xs: 12, sm: 13, md: 14, lg: 16, xl: 20, "2xl": 28 };
const b = await chromium.launch(); let bad = 0;
for (const page of ["spaces", "private"]) for (const [wn, w] of WIDTHS) for (const sc of SCALES) {
  const p = await b.newPage({ viewport: { width: 1500, height: 900 }, reducedMotion: "reduce" }); await p.goto(url(page + ".html"));
  const css = `:root{${Object.entries(SIZES).map(([k, v]) => `--t-${k}:${(v * sc).toFixed(1)}px`).join(";")}} .vg{grid-template-columns:1fr!important} .st3{grid-template-columns:1fr!important} .crop{width:${w + 26}px!important;max-width:none!important} .inwin{display:none!important}`;
  await p.addStyleTag({ content: css }); await p.waitForTimeout(150);
  const found = await p.evaluate(() => {
    const out = []; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    for (const crop of document.querySelectorAll(".crop")) {
      const cb = crop.getBoundingClientRect();
      const nm = (e) => String(e.getAttribute("class") || e.tagName);
      for (const e of crop.querySelectorAll("*")) {
        if (!vis(e) || e.closest("svg")) continue; const cs = getComputedStyle(e);
        if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== "visible" && cs.textOverflow !== "ellipsis" && e.clientWidth > 0) out.push("clipped: " + nm(e) + " '" + (e.textContent || "").trim().slice(0, 30) + "'");
        const r = e.getBoundingClientRect(); const pr = e.parentElement && e.parentElement.getBoundingClientRect(); if (pr && e.parentElement !== crop && getComputedStyle(e.parentElement).display.includes("flex") && r.height > pr.height + 2) out.push("taller than parent: " + nm(e) + " '" + (e.textContent || "").trim().slice(0, 24) + "'"); if (r.right > cb.right + 1 || r.left < cb.left - 1) out.push("outside crop: " + nm(e) + " '" + (e.textContent || "").trim().slice(0, 24) + "'");
        const kids = [...e.children].filter(k => vis(k) && getComputedStyle(k).position !== "absolute" && !k.classList.contains("hl"));
        for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) { const a = kids[i].getBoundingClientRect(), c = kids[j].getBoundingClientRect(); const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 1.5 && oy > 1.5) out.push("overlap in " + (nm(e) || e.tagName) + ": " + nm(kids[i]) + " / " + nm(kids[j])); }
      }
    } return [...new Set(out)];
  });
  const tag = `${page}-${wn}-${Math.round(sc * 100)}`; bad += found.length;
  console.log(tag, found.length ? found.join(" | ") : "ok");
  if (sc === 1 || sc === 1.5) await p.screenshot({ path: path.join(root, "shots", `layout-${tag}.png`), fullPage: true });
  await p.close();
}
await b.close(); console.log(bad ? `${bad} findings` : "all clear");
