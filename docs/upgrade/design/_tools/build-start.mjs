// Start page themes as real static pages -> features/start/<id>.html
// Switches: ?theme=light|dark  and  ?empty=1 (a fresh profile). All names, tabs and counts are SAMPLE content for layout.
// Sources of truth for what a module may show: research/D-start-themes-design.md sections 3 and 5.
import fs from "node:fs"; import path from "node:path";
import { ic } from "./lib.mjs";
const out = path.resolve(import.meta.dirname, "../features/start"); fs.mkdirSync(out, { recursive: true });

/* ---------- sample content (labelled as sample on the feature page) ---------- */
const QUICK = [["GitHub", "github.com"], ["MDN Web Docs", "developer.mozilla.org"], ["Python docs", "docs.python.org"], ["Wikipedia", "wikipedia.org"], ["OpenStreetMap", "openstreetmap.org"], ["Hacker News", "news.ycombinator.com"], ["arXiv", "arxiv.org"], ["Stack Overflow", "stackoverflow.com"], ["Can I use", "caniuse.com"]];
const OPEN = [
  { t: "Sprint board", h: "github.com", s: "Work", age: "2 min ago" },
  { t: "Pull request 14", h: "github.com", s: "Work", age: "9 min ago" },
  { t: "Design review notes", h: "notes.example.org", s: "Work", age: "31 min ago", rest: 1 },
  { t: "Applications tracker", h: "jobs.example.com", s: "Job", age: "1 hour ago" },
  { t: "Recipes", h: "recipes.example.org", s: "Home", age: "Yesterday" },
];
const SPACES = [
  { n: "Job", c: "var(--dawn-violet)", i: "briefcase", tabs: [["Applications tracker", "jobs.example.com", "globe"], ["Shortlist, careers page", "careers.example.com", "globe"], ["Résumé draft", "docs.example.org", "book"]] },
  { n: "Work", c: "var(--dawn-coral)", i: "code", on: 1, tabs: [["Sprint board", "github.com", "globe"], ["Pull request 14", "github.com", "globe"], ["Design review notes", "notes.example.org", "book", "rest"], ["Build log", "ci.example.org", "globe", "play"], ["Inbox", "mail.example.org", "mail"]] },
  { n: "Home", c: "var(--dawn-cyan)", i: "house", tabs: [["Recipes", "recipes.example.org", "globe"], ["Train timetable", "railways.example.in", "globe"]] },
];
const tabsLabel = (s, empty) => { const n = empty ? (s.on ? 1 : 0) : s.tabs.length; const r = empty ? 0 : s.tabs.filter(x => x[3] === "rest").length; return n === 0 ? "No tabs" : `${n} ${n === 1 ? "tab" : "tabs"}${r ? ` · ${r} resting` : ""}`; };

/* ---------- shared pieces ---------- */
const lt = (name) => `<span class="lt" aria-hidden="true">${name[0]}</span>`;
const wm = `<img class="wm l" src="../../icon/aki-wordmark.svg" alt="aki"><img class="wm d" src="../../icon/aki-wordmark-white.svg" alt="aki">`;
const search = (ph, cls = "") => `<div class="sb ${cls}" role="search">${ic("search", 20)}<span class="ph">${ph}</span></div>`;
const status = (count) => `<p class="status">${ic("shield", 14)}<span>Ad blocking is on${count ? ` · ${count} trackers stopped in the last 7 days` : ""}</span></p>`;
const spaceList = (empty) => `<ul class="spl">${SPACES.map(s => `<li class="${s.on ? "on" : ""}" style="--c:${s.c}"><span class="dot"></span><span class="nm">${s.n}</span><span class="ct">${tabsLabel(s, empty)}</span></li>`).join("")}</ul>`;
const rowTab = ([t, h, icon, st = ""]) => `<li class="${st}"><span class="fv">${ic(icon, 12)}</span><span class="tt"><b>${t}</b><i>${h}</i></span>${st === "rest" ? `<span class="mn" title="Resting">${ic("resting", 14)}</span>` : ""}${st === "play" ? `<span class="play" title="Playing"><u style="transform:scaleY(.45)"></u><u></u><u style="transform:scaleY(.7)"></u></span>` : ""}</li>`;
const noneQuick = `<div class="none"><p>Quick tabs you add, and sites you visit often, appear here.</p><button class="btn">Add quick tab</button></div>`;

/* ---------- the five themes ---------- */
const THEMES = {
  quiet: (e) => `<main class="q">${wm}${search("Search or enter address")}
    ${e ? noneQuick : `<div class="qt">${QUICK.slice(0, 8).map(([n]) => `<a class="tile">${lt(n)}<span>${n}</span></a>`).join("")}</div>`}
    ${status(e ? "" : "1,204")}</main>`,

  launchpad: (e) => `<main class="lp"><div class="lp-top">${search("Search, or type / for commands", "sm")}</div>
    <div class="lp-g"><section><h2>Quick tabs</h2>
      ${e ? noneQuick.replace("appear here.", "appear here. Once you add some, keys 1 to 9 open them.") : `<div class="lp-t">${QUICK.slice(0, 9).map(([n], i) => `<a class="tile"><span class="k">${i + 1}</span>${lt(n)}<span>${n}</span></a>`).join("")}</div>`}</section>
      <aside><h2>Spaces</h2>${spaceList(e)}<h2>Focus</h2><div class="fc"><div><b>25 minutes</b><span>Your other spaces rest while it runs.</span></div><button class="btn s">Start</button></div></aside></div></main>`,

  columns: (e) => `<main class="cl"><div class="cl-top">${search("Search or enter address", "sm")}</div>
    <div class="cols">${SPACES.map(s => `<section class="col ${s.on ? "on" : ""}" style="--c:${s.c}"><button class="ch"><span class="dot"></span><b>${s.n}</b><span class="ct">${tabsLabel(s, e)}</span>${ic("forward", 14)}</button>
      ${e ? `<p class="cn">${s.on ? "This is your first tab here." : "Tabs you open in this space show here."}</p>` : `<ul class="rows">${s.tabs.map(rowTab).join("")}</ul>`}</section>`).join("")}</div></main>`,

  ledger: (e) => `<main class="ld"><div class="ld-h"><span>Sunday 20 December</span>${e ? "" : `<span class="tr">${ic("shield", 14)}1,204 trackers stopped in the last 7 days</span>`}</div>${search("Search or enter address")}
    <div class="ld-g"><section><h2>Pick up where you left off</h2>
      ${e ? `<p class="cn">Nothing to pick up yet. Tabs you open will show here, newest first.</p>` : `<ol class="pk">${OPEN.map((o, i) => `<li><span class="n">${i + 1}</span><span class="fv">${ic("globe", 12)}</span><span class="tt"><b>${o.t}</b><i>${o.h} · ${o.s} · ${o.age}</i></span>${o.rest ? `<span class="mn" title="Resting">${ic("resting", 14)}</span>` : ""}</li>`).join("")}</ol>`}</section>
      <aside><h2>Spaces</h2>${spaceList(e)}${e ? "" : `<p class="fact">1 tab is resting in Work.</p>`}</aside></div>
    ${e ? "" : `<section class="often"><h2>Often</h2><div class="chips">${QUICK.slice(0, 6).map(([n]) => `<a class="chip">${lt(n)}${n}</a>`).join("")}</div></section>`}</main>`,

  workbench: (e) => `<main class="wb"><div class="pal"><div class="in">${ic("search", 20)}<span class="ph">Search or type a command</span></div>
    <div class="grp"><h2>Favorites</h2><ul>${e ? `<li class="mute">No favorites yet. Add a quick tab and it shows here.</li>` : QUICK.slice(0, 3).map(([n, h], i) => `<li class="${i === 0 ? "sel" : ""}">${lt(n)}<span class="tt"><b>${n}</b><i>${h}</i></span></li>`).join("")}</ul></div>
    <div class="grp"><h2>Recent tabs</h2><ul>${e ? `<li class="mute">No other tabs open.</li>` : OPEN.slice(0, 3).map(o => `<li><span class="fv">${ic("globe", 12)}</span><span class="tt"><b>${o.t}</b><i>${o.h} · ${o.s}</i></span>${o.rest ? `<span class="mn">${ic("resting", 14)}</span>` : ""}</li>`).join("")}</ul></div>
    <div class="grp"><h2>Commands</h2><ul><li><code>/space</code><span class="tt"><b>Switch space</b></span></li><li><code>/rest</code><span class="tt"><b>Rest other spaces</b></span></li><li><code>/focus</code><span class="tt"><b>Start a focus timer</b></span></li></ul></div>
    <footer><span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Clear</span></footer></div></main>`,
};

/* ---------- css ---------- */
const CSS = `
.q::before{content:"";position:absolute;left:0;right:0;top:0;height:min(46vh,380px);pointer-events:none;background:radial-gradient(ellipse 55% 100% at 50% 0,color-mix(in srgb,var(--dawn-coral) 13%,transparent),color-mix(in srgb,var(--dawn-pink) 6%,transparent) 48%,transparent 74%)} .q::after{content:"";position:absolute;left:50%;top:0;width:min(560px,70%);height:2px;transform:translateX(-50%);border-radius:var(--r-pill);background:linear-gradient(90deg,transparent,var(--dawn-coral),var(--dawn-pink),var(--dawn-violet),transparent);opacity:.8} .q>*{position:relative;z-index:1}
*{box-sizing:border-box;margin:0;padding:0} html,body{height:100%}
body{background:var(--surface);color:var(--text);font:var(--w-regular) var(--t-md)/var(--lh-ui) var(--font-ui);font-variant-numeric:tabular-nums;overflow-x:hidden}
button{font:inherit;color:inherit;border:0;background:none;cursor:default} ul,ol{list-style:none}
h2{font:var(--w-medium) var(--t-xs)/var(--lh-ui) var(--font-ui);color:var(--text-muted);margin:0 0 var(--s-3)}
.wm{height:28px;width:auto;display:block;margin:0 auto var(--s-7)} [data-theme=light] .wm.d,[data-theme=dark] .wm.l{display:none}
.sb{display:flex;align-items:center;gap:var(--s-4);height:56px;padding:0 var(--s-5);background:var(--surface-2);border-radius:var(--r-md);color:var(--text-muted)} .sb.sm{height:44px} .sb .ic{opacity:.8} .sb .ph{font-size:var(--t-lg)} .sb.sm .ph{font-size:var(--t-md)}
.lt{display:grid;place-items:center;width:56px;height:56px;border-radius:var(--r-md);background:var(--surface-2);color:var(--text-muted);font-size:var(--t-xl);font-weight:var(--w-medium)}
.tile{position:relative;display:grid;justify-items:center;gap:var(--s-3);padding:var(--s-4) var(--s-2);border-radius:var(--r-md);font-size:var(--t-xs);color:var(--text-muted);text-align:center} .tile:hover{background:var(--hover)} .tile span:last-child{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tile .k{position:absolute;top:var(--s-3);left:var(--s-4);font-size:var(--t-xs);color:var(--text-muted)}
.btn{display:inline-grid;place-items:center;height:36px;padding:0 var(--s-5);border-radius:var(--r-md);background:var(--accent-fill);color:var(--on-accent-fill);font-weight:var(--w-medium);font-size:var(--t-sm)} .btn.s{background:none;color:var(--text);box-shadow:inset 0 0 0 1px var(--border-strong)}
.none p{color:var(--text-muted);margin-bottom:var(--s-4);max-width:44ch}
.status{display:flex;align-items:center;gap:var(--s-3);font-size:var(--t-sm);color:var(--text-muted)} .status .ic{color:var(--text-muted)}
.fv{flex:none;display:grid;place-items:center;width:16px;height:16px;border-radius:var(--r-sm);background:var(--surface-2);color:var(--text-muted)}
.tt{flex:1;min-width:0;display:grid} .tt b{font-weight:var(--w-medium);font-size:var(--t-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .tt i{font-style:normal;font-size:var(--t-xs);color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn{color:var(--text-muted);display:grid} .play{display:flex;align-items:flex-end;gap:2px;height:12px} .play u{display:block;width:2px;height:12px;background:var(--accent-text-cyan);border-radius:1px;transform-origin:bottom}
.spl li{display:flex;align-items:center;gap:var(--s-3);height:44px;padding:0 var(--s-4);border-radius:var(--r-md);font-size:var(--t-sm)} .spl li.on{background:var(--surface-2);font-weight:var(--w-medium)} .spl .dot,.ch .dot{width:8px;height:8px;border-radius:50%;background:var(--c);flex:none} .spl .nm{flex:1} .spl .ct{color:var(--text-muted);font-size:var(--t-xs);font-weight:var(--w-regular)}
/* Quiet */
.q{position:relative;min-height:100%;display:flex;flex-direction:column;align-items:center;padding:18vh var(--s-6) var(--s-7)} .q>.sb,.q .qt,.q .none{width:min(640px,100%)} .q .qt{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s-3);margin-top:var(--s-7)} .q .none{margin-top:var(--s-7);text-align:center;justify-items:center} .q .none p{margin-inline:auto} .q .status{margin-top:auto;padding-top:var(--s-7)}
/* Launchpad */
.lp{max-width:1040px;margin:0 auto;padding:var(--s-8) var(--s-6)} .lp-top{margin-bottom:var(--s-7)} .lp-g{display:grid;grid-template-columns:2fr 1fr;gap:var(--s-8)} .lp-t{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s-3)} .lp .tile{background:var(--surface-2);padding:var(--s-6) var(--s-3) var(--s-5);font-size:var(--t-sm);color:var(--text)} .lp .tile:hover{background:var(--hover)} .lp .tile .lt{background:var(--surface);}
.lp aside h2:not(:first-child){margin-top:var(--s-7)} .fc{display:flex;align-items:center;justify-content:space-between;gap:var(--s-4);padding:var(--s-4) var(--s-5);border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--border)} .fc div{display:grid} .fc b{font-weight:var(--w-medium);font-size:var(--t-sm)} .fc span{font-size:var(--t-xs);color:var(--text-muted)}
/* Columns */
.cl{padding:var(--s-6);height:100%;display:flex;flex-direction:column;gap:var(--s-6)} .cl-top{max-width:560px;width:100%;margin:0 auto} .cols{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s-4)}
.col{display:flex;flex-direction:column;min-height:0;border-radius:var(--r-md);background:color-mix(in srgb,var(--surface) 93%,var(--c) 7%);box-shadow:inset 0 0 0 1px var(--border);padding:var(--s-3)} [data-theme=dark] .col{background:color-mix(in srgb,var(--surface) 94%,var(--c) 6%)} .col.on{box-shadow:inset 0 0 0 1.5px var(--border-strong)}
.ch{display:flex;align-items:center;gap:var(--s-3);height:48px;padding:0 var(--s-4);border-radius:var(--r-md);text-align:left} .ch:hover{background:var(--hover)} .ch b{font-weight:var(--w-medium)} .ch .ct{flex:1;font-size:var(--t-xs);color:var(--text-muted)} .ch .ic{color:var(--text-muted)}
.rows{padding:var(--s-2) var(--s-1)} .rows li,.pk li{display:flex;align-items:center;gap:var(--s-4);min-height:48px;padding:var(--s-3) var(--s-4);border-radius:var(--r-sm)} .rows li.rest b,.rows li.rest i{color:var(--text-muted)} .cn{color:var(--text-muted);padding:var(--s-4);font-size:var(--t-sm);max-width:44ch}
/* Ledger */
.ld{max-width:1040px;margin:0 auto;padding:var(--s-8) var(--s-6)} .ld-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--s-5);font-size:var(--t-sm);color:var(--text-muted)} .ld .tr{display:flex;gap:var(--s-3);align-items:center} .ld-g{display:grid;grid-template-columns:2fr 1fr;gap:var(--s-8);margin-top:var(--s-7)}
.pk li{border-bottom:1px solid var(--border);border-radius:0;padding-inline:var(--s-2)} .pk .n{width:16px;color:var(--text-muted);font-size:var(--t-xs);text-align:center} .fact{margin-top:var(--s-4);padding:0 var(--s-4);font-size:var(--t-sm);color:var(--text-muted)}
.often{margin-top:var(--s-7)} .chips{display:flex;flex-wrap:wrap;gap:var(--s-3)} .chip{display:flex;align-items:center;gap:var(--s-3);height:40px;padding:0 var(--s-4) 0 var(--s-3);border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--border);font-size:var(--t-sm)} .chip .lt{width:24px;height:24px;border-radius:var(--r-sm);font-size:var(--t-xs)}
/* Workbench */
.wb{padding:14vh var(--s-6) var(--s-6);display:flex;justify-content:center} .pal{width:min(680px,100%);background:var(--surface);border:1px solid var(--border);border-radius:var(--r-xl);box-shadow:var(--shadow-2);overflow:hidden;align-self:flex-start} .pal .in{display:flex;align-items:center;gap:var(--s-4);height:60px;padding:0 var(--s-5);border-bottom:1px solid var(--border);color:var(--text-muted)} .pal .ph{font-size:var(--t-lg)}
.grp{padding:var(--s-3) var(--s-3) 0} .grp h2{padding:var(--s-3) var(--s-4) var(--s-2);margin:0} .grp li{display:flex;align-items:center;gap:var(--s-4);height:44px;padding:0 var(--s-4);border-radius:var(--r-sm)} .grp li.sel{background:var(--surface-2)} .grp li.mute{color:var(--text-muted);font-size:var(--t-sm)} .grp .lt{width:24px;height:24px;border-radius:var(--r-sm);font-size:var(--t-xs)} .grp .tt{display:flex;align-items:baseline;gap:var(--s-4)} .grp .tt i{flex:1}
code{font:var(--t-xs) var(--font-mono);background:var(--surface-2);padding:2px 6px;border-radius:var(--r-sm);color:var(--text)} .grp li code{width:64px;text-align:center}
.pal footer{display:flex;gap:var(--s-6);padding:var(--s-4) var(--s-5);margin-top:var(--s-3);border-top:1px solid var(--border);font-size:var(--t-xs);color:var(--text-muted)} kbd{font:var(--t-xs) var(--font-mono);padding:1px 6px;margin-right:var(--s-2);border-radius:var(--r-sm);box-shadow:inset 0 0 0 1px var(--border-strong);color:var(--text)}
/* empty vs full: the page carries both, the query picks one */
body.empty .f,body:not(.empty) .e{display:none} .f,.e{height:100%}
/* phone */
@media (max-width:640px){
 .wm{margin-bottom:var(--s-6)} .q{padding-top:12vh} .q .qt{grid-template-columns:repeat(4,1fr);gap:var(--s-2)} .lt{width:48px;height:48px}
 .lp,.ld{padding:var(--s-6) var(--s-5)} .lp-g,.ld-g{grid-template-columns:1fr;gap:var(--s-7)} .lp-t{grid-template-columns:repeat(3,1fr)} .lp .tile{padding:var(--s-5) var(--s-2) var(--s-4)}
 .cl{padding:var(--s-5);overflow:auto} .cols{grid-template-columns:1fr;flex:none} .col{padding:var(--s-2)}
 .ld-h .tr{display:none} .wb{padding-top:var(--s-7)} .pal footer{display:none} .grp li{height:48px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

const page = (id, label) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Start page: ${label} (sample content)</title>
<link rel="stylesheet" href="../../tokens.css"><style>${CSS}</style></head>
<body><script>const q=new URLSearchParams(location.search);document.documentElement.dataset.theme=q.get("theme")||"light";if(q.has("empty"))document.body.classList.add("empty")</script>
<div class="f">${THEMES[id](false)}</div><div class="e">${THEMES[id](true)}</div></body></html>`;

const NAMES = { quiet: "Quiet", launchpad: "Launchpad", columns: "Columns", ledger: "Ledger", workbench: "Workbench" };
for (const id of Object.keys(THEMES)) fs.writeFileSync(path.join(out, id + ".html"), page(id, NAMES[id]));
console.log("start themes written:", Object.keys(THEMES).join(", "));
