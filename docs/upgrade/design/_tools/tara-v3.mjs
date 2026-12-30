import {chromium} from 'playwright';import path from 'path';
const f=process.argv[2];const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file:///'+path.resolve(`../tara/v3/${f}.html`).replace(/\\/g,'/'));await p.waitForTimeout(1200);
await p.mouse.move(600,400);await p.screenshot({path:`../tara/v3/${f}-1.png`});
if(f==='a'){await p.keyboard.press('Alt+Space');await p.keyboard.type('mu');await p.waitForTimeout(1800);await p.screenshot({path:'../tara/v3/a-2.png'});
 await p.keyboard.press('Enter');await p.waitForTimeout(900);await p.mouse.wheel(0,500);await p.waitForTimeout(1500);await p.screenshot({path:'../tara/v3/a-3.png'});}
console.log(errs);await b.close();
