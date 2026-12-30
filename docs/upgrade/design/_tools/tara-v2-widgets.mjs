import {chromium} from 'playwright';
import path from 'path';
const base='file:///'+path.resolve('../tara/v2/widgets.html').replace(/\\/g,'/');
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));
for(const [n,q] of [['lib','?l=library&u=1'],['shelves','?l=shelves&u=1&s=day'],['ribbon','?l=ribbon&u=1&s=sunset'],['lib125','?l=library&u=1.25&s=night']]){
 await p.goto(base+q);await p.waitForTimeout(1800);
 await (await p.$('#mon')).screenshot({path:`../tara/v2/shots/widgets-${n}.png`});}
await p.goto(base);await p.waitForTimeout(800);
await (await p.$('#gal')).screenshot({path:'../tara/v2/shots/widgets-gallery.png'});
console.log(errs);await b.close();
