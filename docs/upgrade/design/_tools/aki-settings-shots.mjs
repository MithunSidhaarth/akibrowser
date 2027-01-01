// Screenshots of aki-settings/mock.html (light+dark). Run from design/: node _tools/aki-settings-shots.mjs
import { chromium } from "playwright"; import path from "node:path";
const root = path.resolve(import.meta.dirname, "../aki-settings"); const b = await chromium.launch();
const errs = [];
for (const theme of ["light","dark"]) for (const [view, full, name] of [["general",0,"general"],["appearance",0,"appearance-top"],["appearance",1,"appearance-long"],["states",0,"states"]]) {
  const pg = await b.newPage({ viewport: { width: view==="states"?1200:980, height: view==="states"?760:816 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  pg.on("pageerror", e => errs.push(name+": "+e)); pg.on("console", m => m.type()==="error" && errs.push(name+": "+m.text()));
  await pg.goto("file:///"+path.join(root,"mock.html").replace(/\\/g,"/")+`?view=${view}&theme=${theme}${full?"&full=1":""}`);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(root,"shots",`${name}-${theme}.png`), fullPage: !!full || view==="states" });
  await pg.close();
}
await b.close(); console.log(errs.length? errs : "no page errors");
