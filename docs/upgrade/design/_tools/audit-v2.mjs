// v2 scale audit: load each v2 page at 100/125/150% UI text and 1366/1920/2560 px,
// report horizontal overflow, clipped text, and overlapping non-absolute siblings.
import { chromium } from "playwright"; import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const url = (p) => "file:///" + path.join(root, "features", p).replace(/\\/g, "/");
const PAGES = ["v2-rail.html", "v2-moments.html", "v2-customize.html", "v2-layouts.html"];
const SIZES = { "2xs": 11, xs: 12, sm: 13, md: 14, lg: 16, xl: 20, "2xl": 28, "3xl": 40, display: 56 };
const WIDTHS = [1366, 1920, 2560]; const SCALES = [1, 1.25, 1.5];
const b = await chromium.launch(); let bad = 0;
for (const page of PAGES) for (const w of WIDTHS) for (const sc of SCALES) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
  await p.goto(url(page));
  await p.addStyleTag({ content: `:root{${Object.entries(SIZES).map(([k, v]) => `--t-${k}:${(v * sc).toFixed(1)}px`).join(";")}}` });
  await p.waitForTimeout(120);
  const found = await p.evaluate(() => {
    const out = []; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const nm = (e) => String(e.getAttribute("class") || e.tagName);
    const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    if (over > 1) out.push("page overflow " + over + "px");
    for (const e of document.querySelectorAll("main *, .sheet *")) {
      if (!vis(e) || e.closest("svg")) continue; const cs = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== "visible" && cs.textOverflow !== "ellipsis" && cs.overflowX !== "auto" && e.clientWidth > 0)
        out.push("clipped: " + nm(e) + " '" + (e.textContent || "").trim().slice(0, 28) + "'");
      const kids = [...e.children].filter(k => vis(k) && getComputedStyle(k).position !== "absolute");
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i].getBoundingClientRect(), c = kids[j].getBoundingClientRect();
        const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
        if (ox > 1.5 && oy > 1.5) out.push("overlap in " + nm(e) + ": " + nm(kids[i]) + " / " + nm(kids[j]));
      }
    }
    return [...new Set(out)];
  });
  const tag = `${page.replace(".html", "")}-${w}-${Math.round(sc * 100)}`; bad += found.length;
  console.log(tag, found.length ? "FAIL: " + found.join(" | ") : "ok");
  await p.close();
}
await b.close(); console.log(bad ? `${bad} findings` : "all clear");
