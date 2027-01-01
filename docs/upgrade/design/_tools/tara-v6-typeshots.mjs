import { chromium } from "playwright"; import path from "node:path";
const root = path.resolve(import.meta.dirname,"../tara/v6-settings/type"); const b = await chromium.launch();
for (const d of [1,1.25,1.5,2]) { const pg = await b.newPage({viewport:{width:1200,height:520},deviceScaleFactor:d});
 await pg.goto("file:///"+path.join(root,"compare.html").replace(/\\/g,"/"),{timeout:120000}); await pg.waitForTimeout(400,{waitUntil:"domcontentloaded",timeout:90000});
 if(d===1){const has=await pg.evaluate(()=>{const c=document.createElement('canvas').getContext('2d');const w=f=>{c.font=`20px ${f}`;return c.measureText('Quit Tara keeps it Monolith').width};return {segoeVar:w('"Segoe UI Variable Text"'),fallbackMono:w('monospace'),segoe:w('"Segoe UI"'),sans:w('sans-serif')}});console.log(JSON.stringify(has))}
 await pg.screenshot({path:path.join(root,`compare-${d}x.png`)}); await pg.close(); }
await b.close();
