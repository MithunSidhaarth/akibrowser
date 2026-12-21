// v2.0 signature pages: v2-rail.html, v2-moments.html, v2-customize.html. Tokens only, live CSS demos, no eval, no innerHTML.
import { ic, SPACES, write, decided, table, list, honesty, needs } from "./fx.mjs";
import fs from "node:fs";

const SPC = ["#b87063", "#9f7d4b", "#5a8a9b"]; // sample space colours for wireframes (same as v2-layouts)
const T = ["light", "dark"];
const REPLAY = `<script>
document.querySelectorAll("[data-replay]").forEach(function(b){b.addEventListener("click",function(){var s=document.getElementById(b.dataset.replay);s.classList.remove("go");void s.offsetWidth;s.classList.add("go");});});
</script>`;
const BASE = `
.rxh{display:flex;align-items:center;gap:var(--s-3);margin:var(--s-5) 0 var(--s-3)} .rxh h3{margin:0;font:var(--w-medium) var(--t-lg)/var(--lh-ui) var(--font-ui)}
.rxbtn{min-height:32px;padding:0 var(--s-4);border-radius:var(--r-md);border:1px solid var(--border);background:var(--surface);color:var(--text);font:var(--w-medium) var(--t-sm)/1 var(--font-ui);cursor:pointer} .rxbtn:hover{background:var(--surface-2)}
.rxpair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--s-4)} .rxcap{font-size:var(--t-xs);color:var(--text-faint);margin:var(--s-2) 0 0}
.rxbox{border:1px solid var(--border);border-radius:var(--r-lg);padding:var(--s-5);background:var(--surface);margin:var(--s-4) 0} .rxbox b{font-weight:var(--w-medium)}
.rxsig{border-left:3px solid var(--text);padding:var(--s-2) var(--s-4);margin:var(--s-4) 0;font-size:var(--t-md);color:var(--text)}
`;

// ---------- 1. THE RAIL ----------
// The plate is the real sidebar tab list for the active space (one list per space here, sample names).
const PLATE = [["Applications", "Offer letter", "Calendar"], ["Sprint board", "Pull request 14", "Build log", "Inbox"], ["Recipes", "Electricity bill", "Trip plan"]];
const railWin = (t, id) => `<div class="rxw" id="${id}" data-theme="${t}" data-sp="1">
 <div class="rxwash">${SPC.map((c, i) => `<i style="--c:${c}" class="${i === 1 ? "on" : ""}"></i>`).join("")}</div>
 <div class="rxplate"><div class="rxph"><b>${SPACES[1][0]}</b></div>${PLATE.map((tabs, s) => `<div class="rxtl${s === 1 ? " on" : ""}" data-list="${s}">${tabs.map((x, k) => `<div class="rxtr${k === 0 ? " on" : ""}">${ic("globe", 14)}${x}</div>`).join("")}</div>`).join("")}</div>
 <div class="rxrail"><div class="rxdots"><i></i><i></i><i></i></div>
  <button class="rxb" data-fold aria-label="Open sidebar" aria-expanded="false">${ic("sidebar", 18)}</button><span class="rxgap"></span>
  <div class="rxsps"><span class="rxhl">${SPC.map((c, i) => `<i style="--c:${c}" class="${i === 1 ? "on" : ""}"></i>`).join("")}</span>
  ${SPACES.map(([n, i], k) => `<button class="rxb" data-sp="${k}" aria-label="${n}">${ic(i, 18)}</button>`).join("")}</div>
  <span class="rxgap"></span><button class="rxb" aria-label="New tab">${ic("plus", 18)}</button></div>
 <div class="rxmain"><div class="rxbar">${ic("search", 14)}<span>Pull request 14 · github.com</span><b>Ctrl+L</b></div>
  <div class="rxcv"><span class="rxline"></span><div class="rxsk"><i class="h"></i><i></i><i style="width:64%"></i><i class="blk"></i></div></div></div></div>`;

const RAIL_CSS = `
.rxw{position:relative;display:flex;height:320px;border-radius:var(--r-lg);overflow:hidden;background:var(--bg);color:var(--text);border:1px solid var(--border);font-size:var(--t-xs);isolation:isolate}
.rxwash{position:absolute;inset:0;z-index:0;pointer-events:none} .rxwash i{position:absolute;inset:0;opacity:0;transition:opacity var(--dur-slow) var(--ease-out);background:radial-gradient(90% 70% at 0% 50%,color-mix(in srgb,var(--c) 7%,transparent),transparent 70%)} .rxwash i.on{opacity:1}
[data-theme=dark] .rxwash i{background:radial-gradient(90% 70% at 0% 50%,color-mix(in srgb,var(--c) 6%,transparent),transparent 70%)}
.rxrail{position:relative;z-index:3;flex:none;width:56px;display:flex;flex-direction:column;align-items:center;gap:var(--s-2);padding-bottom:var(--s-4);background:var(--surface);border-right:1px solid var(--border)}
.rxgap{flex:1} .rxdots{display:flex;flex-direction:column;align-items:center;gap:var(--s-3);padding:var(--s-4) 0 var(--s-3)} .rxdots i{width:12px;height:12px;border-radius:50%;opacity:.9} .rxdots i:nth-child(1){background:#b87063}.rxdots i:nth-child(2){background:#9f7d4b}.rxdots i:nth-child(3){background:#5a8a9b}
.rxb{all:unset;box-sizing:border-box;display:grid;place-items:center;width:32px;height:32px;border-radius:var(--r-md);color:var(--text-muted);cursor:pointer;position:relative;z-index:1;transition:background var(--dur-fast) var(--ease-out),color var(--dur-fast) var(--ease-out)} .rxb:hover{background:var(--surface-2);color:var(--text)} .rxb:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.rxsps{position:relative;display:flex;flex-direction:column;gap:var(--s-2)} .rxsps .rxb[aria-current=true]{color:var(--text)}
.rxhl{position:absolute;left:0;top:0;width:32px;height:32px;border-radius:var(--r-md);background:var(--surface-2);transform:translateY(calc(var(--k,1)*36px));transition:transform var(--dur-slow) var(--ease-out);z-index:0} .rxhl i{position:absolute;left:0;top:0;bottom:0;width:3px;border-radius:2px;background:var(--c);opacity:0;transition:opacity var(--dur-slow) var(--ease-out)} .rxhl i.on{opacity:1}
.rxplate{position:absolute;z-index:2;left:56px;top:0;bottom:0;width:184px;padding:var(--s-4) var(--s-3);background:var(--surface);border-right:1px solid var(--border);transform:translateX(-100%);visibility:hidden;transition:transform var(--dur-base) var(--ease-in),visibility 0s linear var(--dur-base);display:grid;align-content:start;gap:var(--s-2)}
.rxw.open .rxplate{transform:none;visibility:visible;transition:transform var(--dur-slow) var(--ease-out)} .rxw.open:not(.pin) .rxplate{box-shadow:0 12px 32px rgba(0,0,0,.14)}
.rxph{display:flex;align-items:center;height:32px;padding:0 var(--s-3);margin-bottom:var(--s-2);color:var(--text)} .rxph b{font-weight:var(--w-medium);font-size:var(--t-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rxtl{display:none;gap:var(--s-2)} .rxtl.on{display:grid}
.rxw.pin .rxmain{margin-left:184px}
.hand code{white-space:nowrap}
.rxtr{display:flex;align-items:center;gap:var(--s-3);height:32px;padding:0 var(--s-3);border-radius:var(--r-sm);color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .rxtr.on{background:var(--bg);color:var(--text);box-shadow:inset 2px 0 0 var(--text)}
.rxmain{position:relative;z-index:1;flex:1;min-width:0;display:flex;flex-direction:column;gap:var(--s-3);padding:var(--s-3)}
.rxbar{align-self:center;display:flex;align-items:center;gap:var(--s-3);height:32px;padding:0 var(--s-4);width:min(420px,100%);border-radius:var(--r-pill);background:var(--surface-2);color:var(--text-muted)} .rxbar span{flex:1;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .rxbar b{font-weight:var(--w-regular);font-size:var(--t-2xs);color:var(--text-faint)}
.rxcv{position:relative;flex:1;overflow:hidden;border-radius:var(--r-md);background:var(--surface);border:1px solid var(--border);padding:var(--s-5)} .rxsk{display:grid;gap:var(--s-3)} .rxsk i{display:block;height:8px;border-radius:4px;background:var(--surface-2);width:80%} .rxsk .h{height:16px;width:36%} .rxsk .blk{height:80px;width:60%;border-radius:var(--r-md)}
.rxline{position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,var(--dawn-coral),var(--dawn-pink) 52%,var(--dawn-violet));transform-origin:0 50%;transform:scaleX(0);opacity:0}
.rxw.load .rxline{animation:rxl 1100ms var(--ease-out) both}
@keyframes rxl{0%{transform:scaleX(0);opacity:1}55%{transform:scaleX(.72);opacity:1}80%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.rxw.open .rxmain{filter:none}
.tip{position:relative;display:inline-grid;place-items:center}
.rxmini{display:flex;gap:var(--s-5);align-items:flex-start;flex-wrap:wrap}
.rxcell{display:grid;gap:var(--s-2);justify-items:center;font-size:var(--t-xs);color:var(--text-muted);text-align:center}
.rxstrip{display:flex;flex-direction:column;align-items:center;gap:var(--s-2);padding:var(--s-4) var(--s-3);border-radius:var(--r-lg);background:var(--surface);border:1px solid var(--border)}
.rxstrip .rxb{position:relative}
.rxbadge{position:absolute;right:-2px;top:-2px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--text);color:var(--bg);font-size:var(--t-2xs);line-height:16px;text-align:center}
.rxtip{position:absolute;left:calc(100% + 8px);top:50%;transform:translateY(-50%);white-space:nowrap;padding:var(--s-2) var(--s-3);border-radius:var(--r-sm);background:var(--text);color:var(--bg);font-size:var(--t-xs)}
.rxdt{display:flex;flex-direction:column;align-items:center;gap:var(--s-3)} .rxdt .d{position:relative;width:32px;height:32px;display:grid;place-items:center;border-radius:var(--r-md)} .rxdt .d i{width:12px;height:12px;border-radius:50%} .rxdt .d.h{background:var(--surface-2)} .rxdt .d.h::after{content:"";position:absolute;width:6px;height:1.5px;background:var(--ink);opacity:.7;border-radius:1px}
.rxnl{height:2px;width:100%;border-radius:2px;background:linear-gradient(90deg,var(--dawn-violet),var(--dawn-cyan))}
@media (prefers-reduced-motion:reduce){.rxhl,.rxhl i,.rxwash i,.rxplate{transition:none!important}.rxw.load .rxline{animation:rxlr 220ms linear both}@keyframes rxlr{0%{opacity:0;transform:none}40%{opacity:1;transform:none}100%{opacity:0;transform:none}}}
`;
const RAIL_JS = `<script>
(function(){
 var NAMES=${JSON.stringify(SPACES.map(s => s[0]))};
 document.querySelectorAll(".rxw").forEach(function(w){
  function setSp(k){w.dataset.sp=k;w.style.setProperty("--k",k);w.querySelectorAll(".rxhl i").forEach(function(e,i){e.classList.toggle("on",i==k);});w.querySelectorAll(".rxwash i").forEach(function(e,i){e.classList.toggle("on",i==k);});w.querySelectorAll("[data-sp]").forEach(function(b){if(b.tagName=="BUTTON"){b.setAttribute("aria-current",String(b.dataset.sp==k));}});
   var h=w.querySelector(".rxph b");if(h){h.textContent=NAMES[k];}w.querySelectorAll(".rxtl").forEach(function(e){e.classList.toggle("on",e.dataset.list==k);});}
  setSp(1);
  w.querySelectorAll("button[data-sp]").forEach(function(b){b.addEventListener("click",function(){setSp(+b.dataset.sp);});});
  // Fold choreography. "pin" is the one layout commit: the page narrows once, after the plate lands.
  // Folding reverses it: the page widens first, under the plate, then the plate slides away.
  var plate=w.querySelector(".rxplate"),tg=w.querySelector("[data-fold]"),seq=0;
  var rm=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function unfold(){var s=++seq;w.classList.add("open");tg.setAttribute("aria-expanded","true");tg.setAttribute("aria-label","Fold sidebar");
   function land(){if(s===seq&&w.classList.contains("open")){w.classList.add("pin");}}
   if(rm){land();return;}
   plate.addEventListener("transitionend",function(e){if(e.propertyName==="transform"){land();}},{once:true});setTimeout(land,420);}
  function fold(){var s=++seq;w.classList.remove("pin");tg.setAttribute("aria-expanded","false");tg.setAttribute("aria-label","Open sidebar");
   requestAnimationFrame(function(){if(s===seq){w.classList.remove("open");}});}
  tg.addEventListener("click",function(){if(w.classList.contains("open")){fold();}else{unfold();}});
  w.addEventListener("keydown",function(e){if(e.altKey&&/^[1-3]$/.test(e.key)){setSp(+e.key-1);}});
 });
 document.querySelectorAll("[data-load]").forEach(function(b){b.addEventListener("click",function(){var w=document.getElementById(b.dataset.load);w.classList.remove("load");void w.offsetWidth;w.classList.add("load");});});
 document.querySelectorAll("[data-foldall]").forEach(function(b){b.addEventListener("click",function(){document.getElementById(b.dataset.foldall).querySelector("[data-fold]").click();});});
})();
</script>`;
const strip = (t) => `<div class="rxstrip" data-theme="${t}">${[["sidebar", 0], ["briefcase", 0], ["code", 1], ["house", 0]].map(([i, on], k) => `<span class="tip"><span class="rxb" ${on ? 'style="background:var(--surface-2);color:var(--text);box-shadow:inset 3px 0 0 ' + SPC[1] + '"' : ""}>${ic(i, 18)}</span>${k === 2 ? '<span class="rxbadge">7</span>' : ""}</span>`).join("")}</div>`;
const tipStrip = (t) => `<div class="rxstrip" data-theme="${t}" style="padding-right:var(--s-8)"><span class="tip"><span class="rxb" style="background:var(--surface-2);color:var(--text)">${ic("house", 18)}</span><span class="rxtip">Home · Alt+3</span></span></div>`;
const dotsState = (t) => `<div class="rxdt" data-theme="${t}" style="padding:var(--s-4);background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg)"><span class="d"><i style="background:#b87063"></i></span><span class="d h"><i style="background:#9f7d4b"></i></span><span class="d"><i style="background:#5a8a9b"></i></span></div>`;
const privStrip = `<div class="rxstrip" data-theme="private" style="width:72px"><div class="rxnl" style="margin:-4px 0 var(--s-2)"></div><span class="rxb" style="background:var(--surface-2);color:var(--text)">${ic("private", 18)}</span><span class="rxb">${ic("plus", 18)}</span></div>`;

write("v2-rail.html", decided("v2.0 The Rail", `<h1>The Rail</h1>
<p class="lede">Concept A as a finished experience. The CEO approved the layout; this page is how it moves, how it looks in every state, and what it will cost to build.</p>
<div class="rxsig"><b>Signature idea: still at rest, alive on events.</b> Nothing on the rail ever moves on its own. It answers you: a fold, a switch, a page load. Each answer is one compositor-only motion with one job, so it feels calm instead of busy.</div>

<div class="rxh"><h3>Try it</h3></div>
<p class="rxcap" style="margin:0 0 var(--s-3)">Live CSS, not a recording. Click a space, open the sidebar, or run a page load. When the plate lands, the page narrows once: that single reflow is the only layout change in the whole rail. Alt+1 to Alt+3 also switches when the window has focus.</p>
<div class="rxpair">${T.map((t, i) => `<div><div style="display:flex;gap:var(--s-3);margin-bottom:var(--s-3)"><button class="rxbtn" data-foldall="rw${i}">Fold / unfold</button><button class="rxbtn" data-load="rw${i}">Page load</button></div>${railWin(t, "rw" + i)}</div>`).join("")}</div>

<h2>The five things that move</h2>
${table(["Moment", "What moves", "Duration, easing", "Property"], [
  ["Fold", "Unfold: the 184 px plate (the real tab list, not a copy) slides out from behind the rail and over the page; when it lands, the page narrows once. Fold: the page widens first, under the plate, then the plate slides away.", "In: 360 ms, ease-out. Out: 220 ms, ease-in", "transform on the plate; one layout commit per fold, at the edge of the motion"],
  ["Space switch", "Highlight and its 3 px edge glide to the new space; the wash behind the window cross-fades to its colour.", "360 ms, ease-out", "transform, opacity"],
  ["Space light", "A soft radial wash of the space colour rises from the rail edge into the canvas surround. 7% in light, 6% in dark; the page itself is never tinted.", "360 ms, ease-out", "opacity of three stacked layers"],
  ["Dawn line", "A 2 px line draws across the top of the page while it loads, then fades. It is the load indicator. At rest it is gone.", "Draws to 72% over 600 ms, completes in 140 ms on load, fades over 220 ms", "transform: scaleX, opacity"],
  ["Hover, press", "Cell background and icon colour change. No scale, no bounce.", "140 ms hover, 80 ms press", "background-colour only, on a 32 px cell"],
], ["14%", "42%", "24%", "20%"])}

<h2>Every state, light and dark</h2>
<div class="rxmini">
 <div class="rxcell"><div class="rxpair" style="gap:var(--s-3)">${T.map(strip).join("")}</div>Rail at rest. The active space has a 3 px edge; the badge shows the open tabs in that space.</div>
 <div class="rxcell" style="padding-right:96px"><div style="display:flex;flex-direction:column;gap:var(--s-5)">${T.map(tipStrip).join("")}</div>Hover or keyboard focus: a label after 400 ms, with the shortcut.</div>
 <div class="rxcell"><div class="rxpair" style="gap:var(--s-3)">${T.map(dotsState).join("")}</div>Window dots. The middle cell is hovered: the real maximise glyph appears.</div>
 <div class="rxcell">${privStrip}<span>Private. The night line sits at the very top, violet to cyan. Accent is violet, not coral.</span></div>
</div>
${list([
  "<b>Focus:</b> a 2 px <code>--focus</code> ring with 2 px offset on every cell, in the DOM order dots, toggle, spaces, new tab.",
  "<b>Reduced motion:</b> the glide, the wash and the fold become instant; the Dawn line becomes a 220 ms fade with no sweep.",
  "<b>Forced colours:</b> the 3 px edge becomes Highlight; the wash and the gradient are dropped.",
  "<b>Space with no tabs:</b> the badge is hidden; never a zero.",
])}

<h2>How the plate is built</h2>
${table(["Part", "Spec"], [
  ["Source", "The real Zen sidebar tab list for the active space, shown as an overlay layer. Never a cloned list: one tablist in the accessibility tree, one source of truth."],
  ["Spaces", "Only in the rail. The rail's space cells are Zen's workspace buttons laid out vertically, not new buttons. The plate's header is the active space's name; the horizontal space row is not shown in v2, so there is one switcher on screen."],
  ["Motion", "Transform on the plate layer only. Zen's own sidebar width and margin transition is switched off in this mode: no animated width, margin or left, anywhere."],
  ["Unfold", "Slide in over the page, 360 ms ease-out, with a soft shadow while it floats. On <code>transitionend</code>, set Zen's expanded state (<code>zen.view.sidebar-expanded</code>) and drop the shadow. One reflow."],
  ["Fold", "Clear the expanded state first, so the reflow happens under the plate. Then slide out, 220 ms ease-in."],
  ["If the commit drops a frame", "If frame capture shows the commit frame over 16 ms on a heavy page, hide it with a snapshot cross-fade (140 ms)."],
  ["Reduced motion", "No slide. The mode switches in one frame."],
  ["Keyboard", "The toggle reports <code>aria-expanded</code>. Focus stays on the toggle; Tab moves into the plate."],
], ["22%", "78%"]).replace("<table>", '<table class="hand">')}

<h2>Craft notes</h2>
${list([
  "<b>Dawn is an accent, never a fill.</b> The rail, cells and bar stay paper and graphite. Dawn appears in exactly three places: the edge, the wash and the load line.",
  "<b>One easing for everything entering</b>, <code>cubic-bezier(.16, 1, .3, 1)</code>; exits use the ease-in token at 63% of the enter time. Two curves, not seven.",
  "<b>The wash is clamped.</b> If a custom space colour pushes text on the canvas surround below AA, the wash drops to 3% and then 0%. Contrast wins.",
  "<b>The page is never moved by a space switch.</b> Only chrome moves. Moving the page content reads as a reload.",
  "<b>Wash is three layers cross-fading</b>, not a colour transition, so it stays on the compositor.",
  "<b>Tooltips are labels, not menus.</b> They show the name and the shortcut and nothing else.",
])}
${needs([
  "The vertical dot stack and the Windows drag region around it. If it fails, the rail starts below a 28 px drag strip.",
  "The fold commit: the one reflow when the plate lands must not drop a frame on a heavy page (frame capture). If it does, use the snapshot cross-fade.",
  "Showing Zen's real tab list as an overlay layer without breaking tab drag-and-drop, tab context menus or Zen's own sidebar code paths.",
  "The Dawn line as a real load indicator: it needs the tab progress listener; the CSS here only shows the look.",
  "Everything at 125% and 150% text size on a 1366 px screen.",
])}
${honesty(["Tab counts in the badge are real counts; the demo uses one sample number.", "The page skeleton is a placeholder, not a screenshot of any site."])}
${REPLAY}${RAIL_JS}`, BASE + RAIL_CSS));

// ---------- 2. MOMENTS ----------
const M_CSS = `
.mst{position:relative;border:1px solid var(--border);border-radius:var(--r-lg);background:var(--bg);color:var(--text);padding:var(--s-5);min-height:200px;overflow:hidden;font-size:var(--t-sm);isolation:isolate}
.mrows{display:grid;gap:var(--s-2);align-content:start}
.mr{display:flex;align-items:center;gap:var(--s-3);height:32px;padding:0 var(--s-3);border-radius:var(--r-sm);color:var(--text-muted);white-space:nowrap}
.mr.on{background:var(--surface);color:var(--text);box-shadow:inset 2px 0 0 var(--text)}
.mgrp{position:absolute;left:var(--s-5);right:var(--s-5);top:calc(var(--s-5) + 44px);display:grid;gap:var(--s-2)}
.msw{display:flex;gap:var(--s-2);margin-bottom:var(--s-3);position:relative;width:max-content;padding:0}
.msw span{position:relative;z-index:1;display:inline-flex;align-items:center;gap:var(--s-2);height:32px;padding:0 var(--s-4);border-radius:var(--r-md);color:var(--text-muted)} .msw span.on{color:var(--text)}
.msw .mhl{position:absolute;left:0;top:0;height:32px;width:var(--w);padding:0;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 -2px 0 var(--c);z-index:0}
.mwash{position:absolute;inset:0;z-index:-1;pointer-events:none} .mwash i{position:absolute;inset:0;background:radial-gradient(80% 90% at 20% 0%,color-mix(in srgb,var(--c) 7%,transparent),transparent 70%)}
[data-theme=dark] .mwash i{background:radial-gradient(80% 90% at 20% 0%,color-mix(in srgb,var(--c) 6%,transparent),transparent 70%)}
.go .m1o{animation:m1o 140ms var(--ease-in) both} .go .m1n{animation:m1n 220ms var(--ease-out) both;animation-delay:calc(100ms + var(--i)*24ms)}
@keyframes m1o{to{transform:translateX(-12px);opacity:0}} @keyframes m1n{from{transform:translateX(12px);opacity:0}to{transform:none;opacity:1}}
.m1n{opacity:0} .m1o{opacity:1}
.go .mhl{animation:m1h 360ms var(--ease-out) both} @keyframes m1h{from{transform:translateX(var(--x0))}to{transform:translateX(var(--x1))}}
.mhl{transform:translateX(var(--x0))}
.mwash .a{opacity:1}.mwash .b{opacity:0} .go .mwash .a{animation:m1wa 360ms var(--ease-out) both}.go .mwash .b{animation:m1wb 360ms var(--ease-out) both}
@keyframes m1wa{to{opacity:0}}@keyframes m1wb{to{opacity:1}}
/* 2 new tab */
.m2 .mrows>.mr{position:relative}
.go .m2 .shift{animation:m2s 220ms var(--ease-out) both} @keyframes m2s{from{transform:translateY(-34px)}to{transform:none}}
.m2 .born{position:absolute;left:var(--s-5);right:var(--s-5);top:var(--s-5)} .go .m2 .born{animation:m2b 220ms var(--ease-out) 60ms both;transform-origin:0 50%} @keyframes m2b{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
.m2 .ring{position:absolute;inset:0;border-radius:var(--r-pill);box-shadow:0 0 0 2px var(--focus);opacity:0} .go .m2 .ring{animation:m2r 140ms var(--ease-out) 120ms both} @keyframes m2r{to{opacity:1}}
.go .m2 .start{animation:m2t 220ms var(--ease-out) 140ms both} @keyframes m2t{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.m2bar{position:relative;display:flex;align-items:center;gap:var(--s-3);height:32px;padding:0 var(--s-4);border-radius:var(--r-pill);background:var(--surface-2);color:var(--text-faint);width:min(320px,100%)}
/* 3 resting */
.m3 .ico{display:grid;place-items:center;width:20px;height:20px} .go .m3 .rest .ico{animation:m3i 360ms var(--ease-out) both} .go .m3 .rest{animation:m3t 360ms var(--ease-out) both}
@keyframes m3i{to{transform:scale(.86);opacity:.6}} @keyframes m3t{to{color:var(--text-faint)}}
.m3 .note{position:absolute;left:var(--s-5);bottom:var(--s-5);display:flex;align-items:center;gap:var(--s-4);height:36px;padding:0 var(--s-4);border-radius:var(--r-md);background:var(--text);color:var(--bg);opacity:0} .go .m3 .note{animation:m3n 220ms var(--ease-out) 240ms both} @keyframes m3n{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}} .m3 .note u{text-underline-offset:3px;font-weight:var(--w-medium)}
/* 4 shield */
.m4 .fld{display:flex;align-items:center;gap:var(--s-3);height:32px;padding:0 var(--s-4);border-radius:var(--r-pill);background:var(--surface-2);width:min(340px,100%)} .m4 .sh{position:relative;display:flex;align-items:center;gap:var(--s-2);color:var(--text)} .m4 .sh::before{content:"";position:absolute;left:-3px;top:50%;width:20px;height:20px;margin-top:-10px;border-radius:50%;box-shadow:0 0 0 1.5px var(--ok);opacity:0}
.go .m4 .sh::before{animation:m4p 360ms var(--ease-out) both} @keyframes m4p{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(1.7)}}
.m4 .cnt{position:relative;display:inline-block;width:2ch;height:1.4em;overflow:hidden;font-variant-numeric:tabular-nums;font-size:var(--t-xs)} .m4 .cnt i{position:absolute;left:0;top:0;font-style:normal}
.go .m4 .c0{animation:m4o 140ms var(--ease-in) both}.go .m4 .c1{animation:m4n 220ms var(--ease-out) 100ms both} .m4 .c1{opacity:0}
@keyframes m4o{to{transform:translateY(-8px);opacity:0}}@keyframes m4n{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}
/* 5 command bar */
.m5 .scrim{position:absolute;inset:0;background:var(--ink);opacity:.08;z-index:0} [data-theme=dark] .m5 .scrim{background:#000} .go .m5 .scrim{animation:m5s 140ms var(--ease-out) both} @keyframes m5s{from{opacity:0}to{opacity:.08}}
.m5 .pan{position:relative;z-index:1;margin:0 auto;width:min(380px,100%);border-radius:var(--r-lg);background:var(--surface);border:1px solid var(--border);box-shadow:0 16px 40px rgba(0,0,0,.16);padding:var(--s-3)} .go .m5 .pan{animation:m5p 220ms var(--ease-out) both} @keyframes m5p{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}
.go .m5 .pan .mr{animation:m5r 140ms var(--ease-out) both;animation-delay:calc(80ms + var(--i)*20ms)} @keyframes m5r{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.m5 .in{display:flex;align-items:center;gap:var(--s-3);height:36px;padding:0 var(--s-3);color:var(--text)} .m5 .chips{display:flex;gap:var(--s-2);padding:var(--s-2) var(--s-3) var(--s-3)} .m5 .chips span{display:inline-flex;align-items:center;padding:0 var(--s-4);min-height:32px;border-radius:var(--r-pill);background:var(--surface-2);color:var(--text-muted);font-size:var(--t-xs)} .m5 .chips .on{background:var(--text);color:var(--bg)}
@media (prefers-reduced-motion:reduce){.go *,.go *::before{animation-duration:1ms!important;animation-delay:0s!important}}
`;
const rows = (cls, names, extra = "") => names.map((n, i) => `<div class="mr ${cls}" style="--i:${i}">${ic("globe", 14)}${n}</div>`).join("");
const m1 = (t, id) => `<div class="mst" id="${id}" data-theme="${t}"><div class="mwash"><i class="a" style="--c:${SPC[0]}"></i><i class="b" style="--c:${SPC[1]}"></i></div>
 <div class="msw"><span class="mhl" style="--c:${SPC[0]};--w:76px;--x0:0px;--x1:84px"></span><span class="on">Job</span><span>Work</span><span>Home</span></div>
 <div class="mgrp">${rows("m1o", ["Applications", "Offer letter", "Calendar", "Mock interview"])}</div>
 <div class="mgrp">${rows("m1n", ["Sprint board", "Pull request 14", "Build log", "Inbox", "Design review"])}</div></div>`;
const m2 = (t, id) => `<div class="mst m2" id="${id}" data-theme="${t}"><div class="born"><div class="m2bar"><span class="ring"></span>${ic("search", 14)}Search or enter address</div></div>
 <div class="mrows" style="margin-top:var(--s-8)">${rows("shift", ["Sprint board", "Pull request 14", "Build log"])}</div>
 <div class="start" style="position:absolute;right:var(--s-5);bottom:var(--s-5);color:var(--text-muted)">Start page appears</div></div>`;
const m3 = (t, id) => `<div class="mst m3" id="${id}" data-theme="${t}"><div class="mrows"><div class="mr on"><span class="ico">${ic("globe", 16)}</span>Sprint board</div>
 ${["Old docs", "Newsletter", "Archive"].map(n => `<div class="mr rest"><span class="ico">${ic("globe", 16)}</span>${n}</div>`).join("")}<div class="mr"><span class="ico">${ic("globe", 16)}</span>Inbox</div></div>
 <div class="note">3 tabs resting <u>Undo</u></div></div>`;
const m4 = (t, id) => `<div class="mst m4" id="${id}" data-theme="${t}"><div class="fld"><span class="sh">${ic("shield", 16)}<span class="cnt"><i class="c0">3</i><i class="c1">4</i></span></span><span style="color:var(--text-muted);flex:1;text-align:center">news.example</span></div><p class="rxcap" style="margin-top:var(--s-5)">Count rolls up once, a ring answers once. No ring when the count is unreadable.</p></div>`;
const m5 = (t, id) => `<div class="mst m5" id="${id}" data-theme="${t}" style="min-height:260px"><span class="scrim"></span><div class="pan"><div class="in">${ic("search", 16)}pull</div>
 ${["Pull request 14 · Switch to tab", "Pull request guide · History", "Pulse report · Work"].map((n, i) => `<div class="mr ${i === 0 ? "on" : ""}" style="--i:${i}">${ic("globe", 14)}${n}</div>`).join("")}<div class="chips"><span class="on">Work</span><span>All spaces</span><span>History</span></div></div></div>`;
const moment = (n, name, idea, fn, rows_, extra = "") => `<h2>${n}. ${name}</h2><p class="rxcap" style="font-size:var(--t-sm);color:var(--text-muted);margin:0 0 var(--s-3)">${idea}</p>
<div class="rxpair">${T.map((t, i) => `<div>${fn(t, "m" + n + i)}${i === 0 ? `<div style="margin-top:var(--s-3)"><button class="rxbtn" data-replay="m${n}0">Replay</button> <button class="rxbtn" data-replay="m${n}1">Replay dark</button></div>` : ""}</div>`).join("")}</div>
${table(["Part", "Motion", "Duration, easing", "Property"], rows_, ["16%", "40%", "26%", "18%"])}${extra}`;

write("v2-moments.html", decided("v2.0 Signature moments", `<h1>Signature moments</h1>
<p class="lede">Five moments, each answering one thing the user just did. Bold means a clear idea carried out precisely, not extra movement. Every value is a token; every moment has a reduced-motion fallback.</p>
<div class="rxsig"><b>Signature idea: the room turns.</b> Switching space is the headline. The old room lets go sideways, the new one settles in a beat later, and the colour of the room reaches the edge of the window. The page you are reading never moves.</div>
<p class="rxcap" style="font-size:var(--t-sm)">The rule for all five: <b>one answer per action</b>, never both. Never on page content. Never longer than 360 ms. Input is never blocked: you can press the next key during the motion.</p>
${moment(1, "The room turns (space switch)", "Press Alt+2. Highlight and edge glide, the old tabs step out, the new ones step in with a 24 ms stagger, the colour washes behind the window.", m1, [
  ["Old tabs leave", "Slide 12 px left and fade out", "140 ms, ease-in", "transform, opacity"],
  ["New tabs arrive", "Slide in from 12 px right, 24 ms stagger per row, first row at 100 ms, cap 6 rows", "220 ms, ease-out", "transform, opacity"],
  ["Highlight + edge", "Glide to the new space", "360 ms, ease-out", "transform"],
  ["Space light", "Old wash fades out, new one fades in", "360 ms, ease-out", "opacity, two layers"],
  ["Reduced motion", "Everything lands instantly; only the wash cross-fades, 140 ms", "", ""],
])}
${moment(2, "A tab is born (new tab)", "Ctrl+T. The rows below make room by sliding down, the new field appears, the ring marks where you type, the start page rises.", m2, [
  ["Rows below", "Slide down one row (34 px FLIP)", "220 ms, ease-out", "transform"],
  ["New field", "Scale from 96% and fade in, 60 ms after", "220 ms, ease-out", "transform, opacity"],
  ["Focus ring", "Fades in, 120 ms after", "140 ms, ease-out", "opacity"],
  ["Start page", "Rises 8 px and fades in, 140 ms after", "220 ms, ease-out", "transform, opacity"],
  ["Reduced motion", "Fade only", "140 ms", "opacity"],
])}
${moment(3, "The exhale (tab resting)", "Resting is calm, not a warning. The row settles: icon smaller and quieter, label fades. A batch note says what happened and offers Undo. It never states memory.", m3, [
  ["Icon", "Scale to 86% and fade to 60%", "360 ms, ease-out", "transform, opacity"],
  ["Label", "To faint text colour", "360 ms, ease-out", "colour (text only)"],
  ["Batch note", "Rises 8 px and fades in, 240 ms after", "220 ms, ease-out", "transform, opacity"],
  ["Copy", "“3 tabs resting” and “Undo”. No MB, no “saved”.", "", ""],
])}
${moment(4, "The shield answers (ad blocked)", "When the count goes up, a ring leaves the shield and the number rolls. It is one gesture, once per page change, and silent when nothing was blocked.", m4, [
  ["Ring", "Scales from 100% to 170%, opacity 55% to 0", "360 ms, ease-out", "transform, opacity"],
  ["Count", "Old digit up 8 px and out; new digit in from 8 px below, 100 ms after", "140 ms ease-in; 220 ms ease-out", "transform, opacity"],
  ["Limit", "At most one ring per 2 seconds per page", "", ""],
  ["Honesty", "The count is uBlock Origin's own per-page count. If it cannot be read, no count and no ring. Never “ad-free”.", "", ""],
])}
${moment(5, "The bar opens (command bar)", "Ctrl+L. A calm scrim, the panel drops 6 px into place, results step in. Close is faster than open.", m5, [
  ["Scrim", "Ink at 8%, behind the panel only", "140 ms, ease-out", "opacity"],
  ["Panel", "From 6 px up and 98% scale to place", "220 ms, ease-out", "transform, opacity"],
  ["Rows", "Step in 4 px, 20 ms stagger, cap 5", "140 ms, ease-out", "transform, opacity"],
  ["Close", "Panel and scrim fade together, no stagger", "140 ms, ease-in", "opacity"],
  ["Reduced motion", "Panel fades in, no movement", "140 ms", "opacity"],
])}
<h2>Craft notes</h2>
${list([
  "Stagger is capped. A long list never takes longer to appear than a short one, so speed never depends on how many tabs you have.",
  "Enter is ease-out and 220 ms; exit is ease-in and about 63% of that. The pairing is what makes it feel responsive instead of floaty.",
  "Every motion is transform or opacity. Where colour changes, it is text colour on a few pixels, never a layout or box-shadow animation.",
  "One moment per action. The space switch does not also bounce the rail; the shield does not also shake.",
  "No sound, no haptics, no confetti. The restraint is the identity.",
])}
${needs([
  "The 24 ms stagger on real tab lists with favicons loading; if it janks, drop the stagger and keep the slide.",
  "The shield ring depends on reading uBlock Origin's count on every navigation; how often it changes is unknown until a build.",
  "FLIP for new-tab rows in the real sidebar (it needs the tab strip to expose row positions).",
  "Everything here on a 60 Hz low-end laptop with 20 tabs open.",
])}
${honesty(["The demos are CSS recreations with sample data. They show timing and structure, not the final pixels.", "No count or memory figure here is a measurement."])}
${REPLAY}`, BASE + M_CSS));

// ---------- 3. CUSTOMISE ----------
const lum = (h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, p) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, "0")).join("");
const BG = { light: "#ffffff", dark: "#17131f" };
const SURF = { light: "#ffffff", dark: "#17151c" };
SURF.dark = "#17151c";
const textFor = (c, t) => { let x = c, p = 0; const to = t === "light" ? "#000000" : "#ffffff"; while (cr(x, SURF[t]) < 4.5 && p < 1) { p += .02; x = mix(c, to, p); } return { x, r: cr(x, SURF[t]), moved: p > 0 }; };
const ACC = [["Coral", "#ff9e7a"], ["Pink", "#ff7eb0"], ["Violet", "#8d7bff"], ["Cyan", "#59d0ff"], ["Moss", "#6aa07a"], ["Graphite", "#4a4553"]];
const accRows = ACC.map(([n, c]) => { const l = textFor(c, "light"), d = textFor(c, "dark"); const fillInk = cr(c, "#17131f"), fillWhite = cr(c, "#ffffff"); const lab = fillInk >= fillWhite ? "ink" : "white"; return { n, c, l, d, lab, fr: Math.max(fillInk, fillWhite) }; });
const swatch = (t) => accRows.map((a, i) => `<span class="cs${i === 0 ? " on" : ""}" title="${a[t === "light" ? "l" : "d"].r.toFixed(1)}:1"><i style="background:${a.c}"></i><b>${a.n}</b></span>`).join("");
const seg = (items, on) => `<div class="cg" role="radiogroup">${items.map((x, i) => `<span role="radio" aria-checked="${i === on}" class="${i === on ? "on" : ""}">${x}</span>`).join("")}</div>`;
const dial = (name, desc, ctl, changed = false) => `<div class="cd"><div class="cdt"><b>${name}</b><span>${desc}</span></div><div class="cdc">${ctl}<button class="cr" style="visibility:${changed ? "visible" : "hidden"}" ${changed ? "" : 'tabindex="-1" aria-hidden="true"'}>Reset</button></div></div>`;
const thumb = (k) => `<span class="th th${k}"><i></i><b></b></span>`;
const preset = (n, d, k, on) => `<div class="cp${on ? " on" : ""}">${thumb(k)}<b>${n}</b><span>${d}</span></div>`;
const screen = (t) => `<div class="cw" data-theme="${t}"><div class="cn"><span>General</span><span class="on">Appearance</span><span>Spaces</span><span>Privacy</span><span>Shortcuts</span></div>
<div class="cm"><div class="ch"><h4>Appearance</h4><button class="cr vis">Reset all</button></div><p class="cl">Presets set every dial below. Change one and the preset reads “edited”; nothing is lost.</p>
<div class="cps">${preset("Quiet", "Default. Follows your system.", 1, false)}${preset("Focus", "Rail, compact, no blur.", 2, true)}${preset("Roomy", "Expanded, larger rows and text.", 3, false)}${preset("High contrast", "Sharp corners, ink accent.", 4, false)}</div>
<p class="cl" style="margin-top:var(--s-2)"><b>Focus</b>, edited: 1 change</p>
<div class="cgrp"><h5>Look</h5>${dial("Theme", "Light, dark, or follow the system.", seg(["System", "Light", "Dark"], 0))}${dial("Accent", "Used for the focus ring and links. Contrast is checked for you.", `<div class="cacc">${swatch(t)}</div>`, true)}</div>
<div class="cgrp"><h5>Layout</h5>${dial("Sidebar", "Auto folds to the rail below 1440 px.", seg(["Auto", "Rail", "Expanded"], 1), true)}${dial("Density", "Row height: 32, 40 or 48 px.", seg(["Compact", "Comfortable", "Roomy"], 0), true)}${dial("Compact mode", "Hide the sidebar until you reach the edge.", `<span class="sw on"></span>`)}</div>
<div class="cgrp"><h5>Window</h5>${dial("Window dots", "Right, left, or hidden.", seg(["Right", "Left", "Hidden"], 0))}${dial("Corners", "6, 10 or 14 px.", seg(["Sharp", "Soft", "Round"], 1))}${dial("Blur", "Frosted sidebar. Off saves battery.", `<span class="sw"></span>`)}</div>
<div class="cgrp"><h5>Text</h5>${dial("Interface text size", "Browser chrome only. Pages keep their own zoom.", seg(["100%", "110%", "125%"], 0))}</div></div></div>`;
const CUS_CSS = `
.cw{display:grid;grid-template-columns:152px minmax(0,1fr);border:1px solid var(--border);border-radius:var(--r-lg);background:var(--bg);color:var(--text);overflow:hidden;font-size:var(--t-sm);margin-top:var(--s-3)}
.cn{display:grid;align-content:start;gap:var(--s-2);padding:var(--s-4) var(--s-3);background:var(--surface);border-right:1px solid var(--border)} .cn span{height:32px;display:flex;align-items:center;padding:0 var(--s-3);border-radius:var(--r-sm);color:var(--text-muted)} .cn .on{background:var(--bg);color:var(--text);box-shadow:inset 2px 0 0 var(--text)}
.cm{padding:var(--s-5);min-width:0} .ch{display:flex;align-items:center;justify-content:space-between} .ch h4{margin:0;font:var(--w-medium) var(--t-xl)/var(--lh-tight) var(--font-ui)} .cl{color:var(--text-muted);margin:var(--s-2) 0 var(--s-4);font-size:var(--t-sm)}
.cr{all:unset;box-sizing:border-box;min-height:32px;padding:0 var(--s-3);display:inline-flex;align-items:center;border-radius:var(--r-sm);color:var(--accent-text-violet);font-size:var(--t-xs);cursor:pointer} .cr:hover{background:var(--surface-2)} .cr:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.cps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--s-3)} .cp{display:grid;gap:var(--s-2);padding:var(--s-3);border:1px solid var(--border);border-radius:var(--r-lg);background:var(--surface);align-content:start} .cp.on{box-shadow:0 0 0 2px var(--text)} .cp b{font-weight:var(--w-medium)} .cp span{color:var(--text-muted);font-size:var(--t-xs)}
.th{position:relative;display:block;height:56px;border-radius:var(--r-md);background:var(--bg);border:1px solid var(--border);overflow:hidden} .th i{position:absolute;left:0;top:0;bottom:0;width:10px;background:var(--surface-2)} .th b{position:absolute;left:16px;right:6px;top:8px;bottom:6px;border-radius:5px;background:var(--surface);border:1px solid var(--border)}
.th2 i{width:6px}.th3 i{width:22px}.th4{background:var(--surface)}.th4 i{width:10px;background:var(--text)}.th4 b{border-radius:2px;border-color:var(--text)}
.cgrp{margin-top:var(--s-5)} .cgrp h5{margin:0 0 var(--s-2);font:var(--w-medium) var(--t-xs)/var(--lh-ui) var(--font-ui);color:var(--text-muted);letter-spacing:.02em;text-transform:uppercase}
.cd{display:flex;align-items:center;justify-content:space-between;gap:var(--s-4);min-height:56px;padding:var(--s-3) 0;border-top:1px solid var(--border)} .cdt{display:grid;gap:2px;min-width:0} .cdt b{font-weight:var(--w-medium)} .cdt span{color:var(--text-muted);font-size:var(--t-xs)} .cdc{display:flex;align-items:center;gap:var(--s-3);flex:none}
.cg{display:inline-flex;padding:2px;border-radius:var(--r-md);background:var(--surface-2)} .cg span{display:grid;place-items:center;min-height:32px;padding:0 var(--s-3);border-radius:8px;color:var(--text-muted);font-size:var(--t-xs);white-space:nowrap} .cg .on{background:var(--surface);color:var(--text);box-shadow:0 0 0 1px var(--border)}
.cacc{display:flex;gap:var(--s-2);flex-wrap:wrap;justify-content:flex-end;max-width:260px} .cs{display:grid;justify-items:center;gap:2px;padding:var(--s-2);border-radius:var(--r-md);border:1px solid var(--border);background:var(--surface);min-width:44px} .cs.on{box-shadow:0 0 0 2px var(--text)} .cs i{width:16px;height:16px;border-radius:50%} .cs b{font-weight:var(--w-regular);font-size:var(--t-2xs)}
.sw{position:relative;width:36px;height:20px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border-strong,var(--border))} .sw::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:var(--text-muted)} .sw.on{background:var(--accent-fill)} .sw.on::after{left:18px;background:var(--on-accent-fill)}
.vis{visibility:visible}
`;
write("v2-customize.html", decided("v2.0 Customisation", `<h1>Customisation</h1>
<p class="lede">The CEO's scope: curated presets, about a dozen dials, every one with a reset, all contrast-safe. No free sliders, no custom CSS. The promise on the page is: <i>The default needs no adjusting, but everything you'd want is one tap away.</i></p>
<div class="rxsig"><b>Signature idea: presets are whole looks, and every dial wears its own way back.</b> Pick a preset and the page changes at once. Edit a dial and the preset says “edited”, with a Reset beside only the dials that moved. Nobody gets lost, because there is always one tap back to Quiet.</div>
<div class="rxpair">${T.map(screen).join("")}</div>
<p class="rxcap">Settings, Appearance. Shown with the Focus preset edited: Accent, Sidebar and Density differ from it, so each shows Reset. The Reset slot is always reserved, so rows never jump when a dial changes.</p>

<h2>What each preset sets</h2>
${table(["", "Quiet (default)", "Focus", "Roomy", "High contrast"], [
  ["Theme", "System", "System", "System", "System, forced-colours aware"],
  ["Sidebar", "Auto (rail under 1440 px)", "Rail", "Expanded", "Expanded"],
  ["Density", "Comfortable (40)", "Compact (32)", "Roomy (48)", "Comfortable (40)"],
  ["Compact mode", "Off", "On", "Off", "Off"],
  ["Corners", "Soft (10)", "Soft (10)", "Round (14)", "Sharp (6)"],
  ["Blur", "Off", "Off", "Off", "Off"],
  ["Accent", "Coral", "Graphite", "Coral", "Graphite (ink)"],
  ["Text size", "100%", "100%", "110%", "125%"],
], ["16%", "22%", "20%", "20%", "22%"])}

<h2>Accents, checked</h2>
<p class="rxcap" style="font-size:var(--t-sm);color:var(--text-muted)">Accent colours are used as <b>text</b> (links, focus) and as a <b>fill</b> (primary button). Each accent is darkened in light mode, or lightened in dark mode, until text on the surface reaches 4.5:1. The ratios below are computed, not estimated, against the token surfaces (#ffffff light, #17151c dark).</p>
${table(["Accent", "Swatch", "Text on light", "Text on dark", "Fill + label"], accRows.map(a => [a.n, `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${a.c};vertical-align:-2px"></span> ${a.c}`, `${a.l.x} · ${a.l.r.toFixed(2)}:1${a.l.moved ? " (adjusted)" : ""}`, `${a.d.x} · ${a.d.r.toFixed(2)}:1${a.d.moved ? " (adjusted)" : ""}`, `${a.lab} label · ${a.fr.toFixed(2)}:1`]), ["14%", "20%", "26%", "26%", "14%"])}
<p class="rxcap">“Adjusted” means the chosen hue was moved to the nearest passing value. The picker shows the passing ratio so the number on the swatch is what the user gets.</p>

<h2>Rules</h2>
${list([
  "<b>Dial count:</b> nine dials in four groups. A tenth needs one removed.",
  "<b>Every dial has a Reset</b> to its preset value; <b>Reset all</b> returns to Quiet. Reset is text, 32 px tall, in the violet accent text token.",
  "<b>Presets are not locks.</b> Edit freely; the heading shows “Focus, edited” and how many changes.",
  "<b>Contrast cannot be broken.</b> Accent is clamped; High contrast ignores accent and follows forced colours. Corner and density options only use token values.",
  "<b>No colour picker, no hex field, no custom CSS.</b> A custom accent is the one planned exception for later, passing through the same clamp.",
  "<b>Import and export</b> as one JSON file is a later, separate row in General, not here.",
])}
<h2>Craft notes</h2>
${list([
  "Preset thumbnails are drawn from tokens, so they change with the theme and never go stale.",
  "The segmented controls are 32 px tall; the whole segment is the hit target (≥ 32 px floor).",
  "Changing a dial applies live. There is no Apply button and no dialog.",
  "Every dial's description fits one line at 100% and wraps at 150%; nothing truncates.",
])}
${needs([
  "Every pref named in <code>research/v2/customization.md</code> behaves as stated on Aki's tree; several are Zen-flagged experimental.",
  "Density and corner dials driving the rail and sidebar tokens at all three text sizes.",
  "Live apply without a restart for each dial.",
])}
${honesty(["The accent ratios are calculated from the token values on this page; they have not been checked on a rendered browser.", "Preset contents are proposals; the Researcher's dial list is the source for which prefs exist."])}`, BASE + CUS_CSS));
console.log("written v2-rail, v2-moments, v2-customize");
