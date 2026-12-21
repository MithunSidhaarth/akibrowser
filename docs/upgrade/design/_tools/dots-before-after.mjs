// Before/after crop of the rest-state dots (old vs 3:1 colours). node dots-before-after.mjs
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs";
import { DOTS_CSS } from "./build-desktop.mjs";
const root = path.resolve(import.meta.dirname, "..");
const dot = (k) => `<span class="d"><i class="k-${k}"></i></span>`;
const row = (theme, label, vars) => `<div class="cell" data-theme="${theme}"><div class="dots" style="${vars}">${dot("close")}${dot("min")}${dot("max")}</div><span class="lb">${label}</span></div>`;
const OLD = "--r-close:#c97a6c;--r-min:#c49a5c;--r-max:#6aa3b8", NEW = "--r-close:#b87063;--r-min:#9f7d4b;--r-max:#5a8a9b";
const html = `<!DOCTYPE html><html><head><link rel="stylesheet" href="../tokens.css"><style>${DOTS_CSS}
body{margin:0;padding:24px 24px 0;background:#d8d5cf;font:13px var(--font-ui);display:grid;grid-template-columns:repeat(2,300px);gap:12px}
.cell{display:flex;align-items:center;gap:24px;height:64px;padding:0 24px;background:var(--bg);color:var(--text);border-radius:10px}
.cell .dots{margin-left:0;height:44px;align-self:center} .cell .dots .d:first-child{width:var(--hit);padding-left:0} .lb{color:var(--text-muted);flex:1;text-align:right}
</style></head><body>${row("light", "Before, light", OLD)}${row("light", "After, light (3.4:1)", NEW)}</body></html>`;
fs.writeFileSync(path.join(root, "desktop/_ba.html"), html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 700, height: 112 }, deviceScaleFactor: 3 });
await p.goto("file:///" + path.join(root, "desktop/_ba.html").replace(/\\/g, "/")); await p.waitForTimeout(200);
await p.screenshot({ path: path.join(root, "shots/dots-rest-before-after.png"), fullPage: true }); await b.close(); fs.rmSync(path.join(root, "desktop/_ba.html"));
console.log("shots/dots-rest-before-after.png");
