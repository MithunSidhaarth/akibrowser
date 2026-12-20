// Screenshots the three static concept mocks (light, dark, mobile dark/light, empty state). node shoot-concepts.mjs <conceptsDir>
import path from "node:path"; import { chromium } from "playwright";
const dir = path.resolve(process.argv[2]); const b = await chromium.launch();
for (const id of ["ledger", "harbour", "workbench"]) {
  for (const [name, w, h, qs] of [["light", 1440, 900, "?theme=light"], ["dark", 1440, 900, "?theme=dark"], ["mobile", 390, 844, "?theme=light"], ["mobile-dark", 390, 844, "?theme=dark"], ["empty", 1440, 900, "?theme=light&empty=1"]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
    await p.goto("file:///" + dir.replace(/\\/g, "/") + `/${id}.html${qs}`); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(dir, `${id}-${name}.png`) }); await p.close();
  }
}
await b.close();
