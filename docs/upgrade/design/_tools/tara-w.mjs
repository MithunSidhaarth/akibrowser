import {chromium} from 'playwright';import path from 'path';
const f=process.argv[2];const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));
for(const q of process.argv.slice(3)){await p.goto('file:///'+path.resolve(`../tara/v3/${f}.html`).replace(/\\/g,'/')+'?'+q);await p.waitForTimeout(900);
 await (await p.$('#wp')).screenshot({path:`../tara/v3/shots-${f}-${q.replace(/[^a-z0-9]/gi,'_')}.png`});}
console.log(errs);await b.close();
