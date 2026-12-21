// Shared pieces for features/*.html, in the same format as desktop/window-controls.html:
// today / safe / distinctive / bold, light and dark, recommendation, cost, honesty.
import { page } from "./lib.mjs";

export const FCSS = `
.opt{margin-top:var(--s-9)} .oh{display:flex;gap:var(--s-5);align-items:flex-start;margin-bottom:var(--s-5)} .oh p{margin:0}
.oh .id{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:var(--r-md);background:var(--surface);border:1px solid var(--border);font-weight:var(--w-medium)}
.verdict{font-weight:var(--w-regular);color:var(--text-muted);font-size:var(--t-sm);margin-left:var(--s-3)}
.sh{margin:0} .sh img{display:block;width:100%;height:auto;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface)} .sh figcaption{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-2)}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:var(--s-4)} .g3{display:grid;grid-template-columns:664fr 190fr 190fr 190fr;gap:var(--s-4);margin-top:var(--s-4)} .g1{display:grid;gap:var(--s-4)}
.spec{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s-5);margin-top:var(--s-5)} .spec>div{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:var(--s-5)} .spec ul{margin:0;padding-left:var(--s-5);color:var(--text-muted);font-size:var(--t-sm);line-height:var(--lh-body)} .spec li+li{margin-top:var(--s-2)}
.win-wrap{display:grid;gap:var(--s-5);justify-items:start} .win-wrap .win{max-width:100%}
.sheet ul.plain{margin:0 0 var(--s-4);padding-left:var(--s-5);color:var(--text-muted);max-width:70ch;line-height:var(--lh-body)} .sheet ul.plain li+li{margin-top:var(--s-2)}
.back{display:inline-block;margin-bottom:var(--s-5);font-size:var(--t-sm);color:var(--accent-text-violet);text-decoration:none} .back:hover{text-decoration:underline}
.reco{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:var(--s-5) var(--s-6);margin-top:var(--s-5)} .reco p{max-width:none} .reco p:last-child{margin-bottom:0}
`;

export const opt = (id, title, verdict, desc, body) => `<section class="opt"><div class="oh"><span class="id">${id}</span><div><h3>${title} <span class="verdict">${verdict}</span></h3><p>${desc}</p></div></div>${body}</section>`;
export const shot = (name, cap, alt) => `<figure class="sh"><img src="shots/${name}.png" alt="${alt || cap}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
export const ext = (src, cap, alt) => `<figure class="sh"><img src="${src}" alt="${alt || cap}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
export const specCols = (cols) => `<div class="spec">${cols.map(([h, items]) => `<div><h3>${h}</h3><ul>${items.map(i => `<li>${i}</li>`).join("")}</ul></div>`).join("")}</div>`;
export const table = (head, rows, widths = []) => `<table><tr>${head.map((h, i) => `<th${widths[i] ? ` style="width:${widths[i]}"` : ""}>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
export const list = (items) => `<ul class="plain">${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
export const fpage = ({ title, body, css = "", bg = "var(--surface-2)" }) => page({ title, bg, css: FCSS + css, body: `<div class="sheet"><a class="back" href="index.html">All feature pages</a>${body}</div>` });
