import {chromium} from 'playwright';import path from 'path';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:900}});
const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));
for(const q of process.argv.slice(2)){await p.goto('file:///'+path.resolve('../tara/v3/desk.html').replace(/\\/g,'/')+'?'+q);await p.waitForTimeout(2500);
 await (await p.$('#scr')).screenshot({path:`../tara/v3/shots-desk-${q.replace(/[^a-z0-9]/gi,'_')}.png`});}
console.log(errs);await b.close();
