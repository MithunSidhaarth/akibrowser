// Shots of tara/v6-settings/panel.html. Run from design/: node _tools/tara-v6-shots.mjs
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs";
const root = path.resolve(import.meta.dirname, "../tara/v6-settings"); fs.mkdirSync(path.join(root,"shots"),{recursive:true});
const b = await chromium.launch(); const errs=[];
const url = q => "file:///"+path.join(root,"panel.html").replace(/\\/g,"/")+"?"+q;
async function shot(name,q,w,h,full=false){
  const pg = await b.newPage({viewport:{width:w,height:h},reducedMotion:"reduce"});
  pg.on("pageerror",e=>errs.push(name+": "+e)); pg.on("console",m=>m.type()==="error"&&errs.push(name+": "+m.text()));
  await pg.goto(url(q)); await pg.waitForTimeout(350);
  await pg.screenshot({path:path.join(root,"shots",name+".png"),fullPage:full}); await pg.close();
}
for (const l of ["dawn","ember","terminal","paper","contrast"]) await shot(`appearance-${l}`,`look=${l}&tab=appearance`,560,768);
await shot("appearance-dawn-175","look=dawn&tab=appearance",780,439);
await shot("appearance-dawn-more","look=dawn&tab=appearance&more=1&full=1",560,768,true);
for (const l of ["dawn","ember","terminal"]) { await shot(`behaviour-${l}`,`look=${l}&tab=behaviour`,560,560); await shot(`widgets-${l}`,`look=${l}&tab=widgets&widgets=1`,560,560); await shot(`about-${l}`,`look=${l}&tab=about`,560,560); }
await shot("states-dawn","look=dawn&view=states",1280,900,true);
await b.close(); console.log(errs.length?errs:"no page errors");
