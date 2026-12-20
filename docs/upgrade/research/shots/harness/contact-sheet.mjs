// Builds contact sheets from the per-theme PNGs. Usage: node contact-sheet.mjs <shotsDir> <suffix> <perSheet> <cellW>
import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
const [dir, suffix, per, cellW] = [path.resolve(process.argv[2]), process.argv[3], +process.argv[4], +process.argv[5]];
const ids = fs.readdirSync(dir).filter((f) => f.endsWith(`-${suffix}.png`)).map((f) => f.slice(0, -(suffix.length + 5)));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: cellW * per + 20, height: 900 } });
for (let i = 0; i < ids.length; i += per) {
  const chunk = ids.slice(i, i + per);
  const html = `<body style="margin:10px;background:#888;display:flex;gap:0;font:12px sans-serif">` + chunk.map((id) => `<figure style="margin:0;width:${cellW}px"><img src="file:///${dir.replace(/\\/g, "/")}/${id}-${suffix}.png" style="width:${cellW}px;display:block"><figcaption style="background:#fff;padding:2px 4px">${id}</figcaption></figure>`).join("") + `</body>`;
  fs.writeFileSync(path.join(dir,"_sheet.html"), html); await p.goto("file:///"+dir.replace(/\\/g,"/")+"/_sheet.html"); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(dir, `sheet-${suffix}-${i / per + 1}.png`), fullPage: true });
}
fs.unlinkSync(path.join(dir,"_sheet.html")); await b.close();
