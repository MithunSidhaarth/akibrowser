import { chromium } from 'playwright'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../tara/v7-december'); const u = p => 'file:///' + root.replace(/\\/g, '/') + '/settings.html?' + p;
const jobs = [['look=ember&view=top','settings-ember-top'],['look=ember&view=full','settings-ember-full'],['look=ember&view=top&tune=1&state=custom','settings-ember-tune'],['look=paper&view=top','settings-paper-top'],['look=dawn&view=top','settings-dawn-top'],['look=terminal&view=top','settings-terminal-top']];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 760 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
for (const [q, n] of jobs) { await p.goto(u(q)); await p.waitForSelector('body[data-ready]'); await p.waitForTimeout(150); await p.screenshot({ path: `${root}/shots/${n}.png`, fullPage: true }); }
console.log(errs.length ? errs : 'no page errors'); await b.close();
