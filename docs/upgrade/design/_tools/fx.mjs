// Shared helpers for the feature pages (features/*.html). Same format as desktop/window-controls.html:
// today / safe / distinctive / bold, light and dark, recommendation, cost, honesty, hand-off.
import fs from "node:fs"; import path from "node:path";
import { ic } from "./lib.mjs";
import { SPACES, TABS, tabRow } from "./build-desktop.mjs";
import { table, list, fpage } from "./features-lib.mjs";
export { ic, SPACES, TABS, tabRow, table, list };
export const out = path.resolve(import.meta.dirname, "../features"); fs.mkdirSync(out, { recursive: true });
export const write = (f, s) => fs.writeFileSync(path.join(out, f), s);

export const FX_CSS = `
.vg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--s-4);align-items:start;margin-top:var(--s-4)} .vg.v3{grid-template-columns:repeat(3,minmax(0,1fr))} .vg.v2{grid-template-columns:repeat(2,minmax(0,1fr))}
.vc{min-width:0} .vc p{font-size:var(--t-sm);margin:var(--s-2) 0 0;min-height:4.2em} .vt{display:flex;align-items:center;gap:var(--s-3)} .vt b{font-weight:var(--w-medium)}
.vtag{display:inline-grid;place-items:center;min-height:22px;white-space:nowrap;padding:0 var(--s-3);border-radius:var(--r-pill);background:var(--surface);border:1px solid var(--border);font-size:var(--t-xs);color:var(--text-muted)}
.vtag.rec{background:var(--accent-fill);color:var(--on-accent-fill);border-color:transparent}
.crop{background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:var(--r-lg);padding:var(--s-3);margin-top:var(--s-3);overflow:hidden;font:var(--w-regular) var(--t-md)/var(--lh-ui) var(--font-ui);position:relative}
.crop .side{padding:0;min-width:0} .crop .tabs{flex:none} .crop .urlbar{margin:0 0 var(--s-3)}
.reco .dec{margin-top:var(--s-4);padding-top:var(--s-4);border-top:1px solid var(--border);color:var(--text)}
.hand{margin-top:var(--s-3)} .hand td:first-child{width:22%;font-weight:var(--w-medium);color:var(--text)} .hand td{color:var(--text-muted);line-height:var(--lh-body)}
.spaces .sp{min-width:0;padding-inline:var(--s-2)} .spaces .sp .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .lr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-4);margin:var(--s-3) 0} .lr .vt{margin-bottom:var(--s-2)}
.sub{font:var(--w-medium) var(--t-md)/var(--lh-ui) var(--font-ui);margin:var(--s-6) 0 var(--s-2);color:var(--text)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:var(--s-5)} .note{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-2)}
`;
// one column of a variant grid: tag, title, one sentence, mockup html
export const col = (tag, title, desc, body, rec = false) => `<div class="vc"><div class="vt"><span class="vtag${rec ? " rec" : ""}">${tag}</span><b>${title}</b></div><p>${desc}</p>${body}</div>`;
export const grid = (cols, n = 4) => `<div class="vg${n === 3 ? " v3" : n === 2 ? " v2" : ""}">${cols.join("")}</div>`;
// light and dark crop of a sidebar-width mockup. wash = space colour to tint the chrome, or null
export const duo = (fn, wash = null) => ["light", "dark"].map(t => `<div class="crop" data-theme="${t}"${wash ? ` style="background:color-mix(in srgb,var(--bg) ${t === "light" ? 93 : 94}%,${wash} ${t === "light" ? 7 : 6}%)"` : ""}>${fn(t)}</div>`).join("");
export const tabsOf = (space, n = 9) => TABS[space].slice(0, n).map(tabRow).join("");
export const spacesRow = (active) => { const i = SPACES.findIndex(s => s[0] === active); return `<div class="spaces" role="tablist" aria-label="Spaces"><span class="hl" style="--at:${i * 100}%"></span>${SPACES.map(([n, ico, c]) => `<div class="sp ${n === active ? "on" : ""}" role="tab" aria-selected="${n === active}" style="--c:${c}">${ic(ico, 16)}<span class="dot"></span><span class="nm">${n}</span></div>`).join("")}</div>`; };
export const colour = (space) => SPACES.find(s => s[0] === space)[2];
export const hand = (rows) => `<div class="sub">Hand-off</div>${table(["Part", "Spec"], rows, ["22%", "78%"]).replace("<table>", '<table class="hand">')}`;
export const reco = (html, decision) => `<h2>Recommendation</h2><div class="reco">${html}<p class="dec"><b>Decision for the CEO:</b> ${decision}</p></div>`;
export const cost = (rows) => `<h2>Cost</h2>${table(["", "Design budget"], rows, ["22%", "78%"])}<p class="cap">Design budgets, not measurements. Verify on a build.</p>`;
export const honesty = (items) => `<h2>Honesty</h2>${list(items)}`;
export const needs = (items) => `<h2>Needs a build to verify</h2>${list(items)}`;
export const decided = (title, body, extraCss = "") => fpage({ title: `Feature: ${title}`, css: FX_CSS + extraCss, body });
