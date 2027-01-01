import { chromium } from 'playwright';
import path from 'node:path'; import fs from 'node:fs';
const root = path.resolve(import.meta.dirname, '../tara/v7-december'); fs.mkdirSync(root + '/shots', { recursive: true });
const jobs = (process.argv[2] || 'ember:sizes,ember:empty,paper:sizes,harbor:sizes').split(',').map(s => s.split(':'));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
for (const [look, view] of jobs) {
  await p.goto('file:///' + root.replace(/\\/g, '/') + `/cards.html?look=${look}&view=${view}`); await p.waitForSelector('body[data-ready]'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${root}/shots/cards-${look}-${view}.png`, fullPage: true });
}
console.log(errs.length ? errs : 'no page errors'); await b.close();
