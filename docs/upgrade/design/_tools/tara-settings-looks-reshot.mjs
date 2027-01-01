import { chromium } from "playwright"; import path from "node:path";
const f = path.resolve(import.meta.dirname,"../tara/v3"); const b = await chromium.launch();
const pg = await b.newPage({viewport:{width:520,height:700}}); await pg.goto("file:///"+path.join(f,"settings-looks.html").replace(/\\/g,"/")); await pg.waitForTimeout(300);
await pg.screenshot({path:path.join(f,"shots-settings-looks.png"),fullPage:true}); await b.close();
