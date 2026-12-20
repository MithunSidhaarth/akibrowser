// Generates design/desktop/*.html (static, no script) from lib.mjs. node build-desktop.mjs
import fs from "node:fs"; import path from "node:path";
import { ic, page } from "./lib.mjs";
const out = path.resolve(import.meta.dirname, "../desktop"); fs.mkdirSync(out, { recursive: true });
const write = (f, s) => fs.writeFileSync(path.join(out, f), s);

/* ---------- caption controls ---------- */
const G = { min: `<path d="M0 5h10" stroke="currentColor"/>`, max: `<rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/>`, x: `<path d="M0 0l10 10M10 0 0 10" stroke="currentColor"/>` };
// st: {min,max,x} -> "hov" | "prs" | "foc"; cls "hc" simulates forced colours
const nativeCaps = (st = {}, cls = "") => `<div class="caps ${cls}"><button class="cb ${st.min || ""}" aria-label="Minimise"><svg width="10" height="10" viewBox="0 0 10 10">${G.min}</svg></button><button class="cb ${st.max || ""}" aria-label="Maximise"><svg width="10" height="10" viewBox="0 0 10 10">${G.max}</svg></button><button class="cb x ${st.x || ""}" aria-label="Close"><svg width="10" height="10" viewBox="0 0 10 10">${G.x}</svg></button></div>`;
// glyph set for the dots: Windows semantics (minus, square, cross), 6 px, 1.2 stroke
const DG = { close: `<path d="m1.2 1.2 3.6 3.6M4.8 1.2 1.2 4.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`, min: `<path d="M1 3h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`, max: `<rect x="1.2" y="1.2" width="3.6" height="3.6" rx=".6" fill="none" stroke="currentColor" stroke-width="1.2"/>` };
const dot = (k, state = "") => `<span class="d ${state}" role="button" aria-label="${{ close: "Close", min: "Minimise", max: "Maximise" }[k]}"><i class="k-${k}"><svg width="6" height="6" viewBox="0 0 6 6">${DG[k]}</svg></i></span>`;
const dots = (cls = "", states = {}) => `<div class="dots ${cls}">${dot("close", states.close)}${dot("min", states.min)}${dot("max", states.max)}</div>`;
const todayChip = () => `<div class="today"><span class="t-min"></span><span class="t-max"></span><span class="t-close"></span></div>`;

export const DOTS_CSS = `
/* ---- B, "Dawn dots": coral close, sun minimise, sky maximise. 10 px dot (12 on hover), cells 32 wide (--hit) and the full 44 px row tall,
   close cell runs flush into the window's top-left corner. Muted at rest, colour and glyph on hover or keyboard focus. Flat on the sidebar. ---- */
.dots{display:flex;align-self:stretch;margin-left:calc(-1 * (var(--s-3) + var(--s-1)));--ring:rgba(23,19,31,.24);--r-close:#b87063;--r-min:#9f7d4b;--r-max:#5a8a9b;--h-close:#ef6a55;--h-min:#eeb24f;--h-max:#45b4d6;--glyph:rgba(23,19,31,.82)}
[data-theme=dark] .dots,[data-theme=private] .dots{--ring:rgba(255,255,255,.16);--r-close:#a86a60;--r-min:#a38a5c;--r-max:#5f8d9c}
.dots .d{width:var(--hit);display:grid;place-items:center} .dots .d:first-child{width:calc(var(--hit) + var(--s-3) + var(--s-1));padding-left:calc(var(--s-3) + var(--s-1))}
.dots .d i{display:grid;place-items:center;width:10px;height:10px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--ring);color:var(--glyph);transition:scale var(--dur-fast) var(--ease-out),background-color var(--dur-fast) var(--ease-out)}
.dots .d i svg{opacity:0;transition:opacity var(--dur-fast) var(--ease-out)}
.dots .k-close{background:var(--r-close)} .dots .k-min{background:var(--r-min)} .dots .k-max{background:var(--r-max)}
.dots.hot .k-close,.dots:hover .k-close{background:var(--h-close)} .dots.hot .k-min,.dots:hover .k-min{background:var(--h-min)} .dots.hot .k-max,.dots:hover .k-max{background:var(--h-max)}
.dots.hot .d i,.dots:hover .d i{scale:1.2} .dots.hot .d i svg,.dots:hover .d i svg{opacity:1}
.dots .d.press i{scale:1.08;box-shadow:inset 0 0 0 1px var(--ring),inset 0 0 0 6px rgba(23,19,31,.14)}
.dots .d.focus i{outline:2px solid var(--focus);outline-offset:2px;scale:1.2} .dots .d.focus i svg{opacity:1}
.dots.off i{background:var(--border-strong)} .dots.off i svg{opacity:0}
@media (hover:none){.dots .d i svg{opacity:1}}
.dots.hc i{background:Canvas;box-shadow:inset 0 0 0 1px CanvasText;color:CanvasText} .dots.hc i svg{opacity:1}
.zin .dots{margin-left:0;height:44px} .zin .dots .d:first-child{width:var(--hit);padding-left:0}
/* ---- today's chip, reproduced from aki-window-controls.css: 12 px dots in 20 x 28 cells, macOS colours, dark glass notch pinned top right ---- */
.today{position:absolute;top:0;right:0;z-index:5;display:flex;align-items:center;height:28px;padding:0 8px 0 10px;background:rgba(18,16,22,.55);backdrop-filter:blur(12px) saturate(140%);border-bottom-left-radius:12px}
.today span{display:grid;place-items:center;width:20px;height:28px}
.today span::before{content:"";display:block;width:12px;height:12px;border-radius:50%;border:.5px solid rgba(0,0,0,.18)}
.today .t-min::before{background:#febc2e} .today .t-max::before{background:#28c840} .today .t-close::before{background:#ff5f57}
.canvas.dk{background:#0f0f12;border-color:rgba(255,255,255,.06)} .canvas.dk .skel i,.canvas.dk .skel .blk{background:#25242b}
.pv{display:inline-flex;align-items:center;gap:var(--s-2);height:24px;padding:0 var(--s-3) 0 var(--s-2);margin-left:var(--s-3);border-radius:var(--r-pill);background:var(--surface-2);color:var(--accent-text-violet);font-size:var(--t-xs);font-weight:var(--w-medium)}
`;

/* ---------- signature details ---------- */
// Dawn line: a 2 px line on the canvas top edge. Its hue is the time of day (a wide strip moved by translateX, set once per phase);
// during a page load it sweeps with scaleX. Static when idle.
const DAY = "linear-gradient(90deg,#59d0ff 0%,#8d7bff 18%,#ff9e7a 34%,#ff7eb0 52%,#ff9e7a 66%,#8d7bff 82%,#59d0ff 100%)";
export const dawnLine = (phase = .3, progress = 1, rest = true) => `<div class="dawnline${rest && progress >= 1 ? " rest" : ""}" style="transform:scaleX(${progress})"><i style="transform:translateX(${(-phase * 80).toFixed(1)}%)"></i></div>`;
export const cleanShield = (size = 14, id = "sg") => `<svg class="ic clean-shield" width="${size}" height="${size}" viewBox="0 0 18 18" aria-hidden="true"><defs><linearGradient id="${id}" x1="4" y1="2.6" x2="14" y2="15.4" gradientUnits="userSpaceOnUse"><stop stop-color="#ff9e7a"/><stop offset=".55" stop-color="#ff7eb0"/><stop offset="1" stop-color="#8d7bff"/></linearGradient></defs><path d="M9 2.6 14 4.5v4c0 3.2-2.1 5.4-5 6.9-2.9-1.5-5-3.7-5-6.9v-4z" fill="url(#${id})"/><path d="m6.7 8.8 1.7 1.7 3.1-3.5" fill="none" stroke="#17131f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const SIG_CSS = `
.dawnline{position:absolute;left:0;right:0;top:0;height:2px;overflow:hidden;transform-origin:left;z-index:3;transition:transform var(--dur-base) var(--ease-out),opacity var(--dur-slow) var(--ease-out)}
.dawnline i{position:absolute;top:0;bottom:0;left:0;width:500%;background:${DAY}}
.dawnline.rest{opacity:1}
.win.wash{background:color-mix(in srgb,var(--bg) 93%,var(--space) 7%)}
[data-theme=dark].win.wash,[data-theme=private].win.wash{background:color-mix(in srgb,var(--bg) 94%,var(--space) 6%)}
.urlbar .shield.clean .n{color:var(--text)}
/* the Dawn fill is 1.65:1 on the light field, so light themes keep a 1.25 px ink edge; dark needs none */
.clean-shield path:first-of-type{stroke:var(--text);stroke-width:1.25;stroke-linejoin:round}
[data-theme=dark] .clean-shield path:first-of-type,[data-theme=private] .clean-shield path:first-of-type{stroke:none}
`;

/* ---------- the window ---------- */
export const TABS = {
  Job: [["Applications tracker", "globe"], ["Shortlist, careers page", "globe"], ["Résumé draft", "book"]],
  Work: [["Sprint board", "globe", "on"], ["Pull request 14", "globe"], ["Design review notes", "book", "rest"], ["Build log", "globe", "play"], ["Inbox", "mail"]],
  Home: [["Recipes", "globe"], ["Train timetable", "globe"]],
};
export const SPACES = [["Job", "briefcase", "var(--dawn-violet)"], ["Work", "code", "var(--dawn-coral)"], ["Home", "house", "var(--dawn-cyan)"]];
// Accessible name of the urlbar shield, one place. The count is uBlock Origin's own; when there is none the sentence stops at the state.
const shieldLabel = (shield, count) => ({ shield: count ? `Ad blocking is on. uBlock Origin blocked ${count} requests on this page.` : "Ad blocking is on.", "shield-off": "Ad blocking is paused on this site.", "shield-alert": "Ad blocking needs attention.", "shield-x": "Ad blocking is not running." }[shield] || "Ad blocking");
export const tabRow = ([t, icon, st = ""]) => `<div class="tab ${st}"><span class="fav">${ic(icon, 12)}</span><span class="t">${t}</span>${st === "play" ? `<button class="play" aria-label="Mute tab" title="Mute tab (Ctrl+M)"><i style="transform:scaleY(.45)"></i><i style="transform:scaleY(1)"></i><i style="transform:scaleY(.7)"></i></button>` : ""}${st === "rest" ? `<span class="rest-i" title="Resting">${ic("resting", 14)}</span>` : `<span class="x" aria-label="Close tab">${ic("close", 12)}</span>`}</div>`;
export function windowHTML({ theme = "light", controls = "dots", activeSpace = "Work", hotUrl = true, count = 18, panel = "", w = 1280, h = 760, extraTop = "", capState = {}, shield = "shield", dotsCls = "", pageDark = false, sig = false, phase = .3, progress = 1 } = {}) {
  const idx = SPACES.findIndex(s => s[0] === activeSpace), spaceC = SPACES[idx][2];
  const sideTop = `<div class="side-top">${controls === "dots" ? dots(dotsCls) + `<span style="width:var(--s-3)"></span>` : ""}${extraTop}<button class="ib" aria-label="Back">${ic("back")}</button><button class="ib dis" aria-label="Forward">${ic("forward")}</button><button class="ib" aria-label="Reload">${ic("reload")}</button><span class="grow"></span><button class="ib" aria-label="Collapse sidebar">${ic("sidebar")}</button></div>`;
  const strip = controls === "today" ? `<div class="strip" style="height:var(--s-3)"></div>` : `<div class="strip"><span class="grow"></span>${controls === "native" ? nativeCaps(capState) : ""}</div>`;
  return `<div class="win${sig ? " wash" : ""}" data-theme="${theme}" style="--space:${spaceC};width:${w}px;height:${h}px;grid-template-columns:${w < 900 ? 240 : 264}px 1fr">
  ${controls === "today" ? todayChip() : ""}
  <div class="side">${sideTop}
    <div class="urlbar ${hotUrl ? "hot" : ""}"><button class="ib" aria-label="Site information">${ic("site", 14)}</button><span class="host"><b>github.com</b>/MithunSidhaarth/akibrowser</span><button class="ib reveal" aria-label="Ask about this page">${ic("ask", 14)}</button><button class="shield${sig ? " clean" : ""}" aria-haspopup="dialog" aria-label="${shieldLabel(shield, count)}">${sig && shield === "shield" ? cleanShield(14, "sg-" + theme + idx) : ic(shield, 14)}${count ? `<span class="n">${count}</span>` : ""}</button></div>
    <div class="spaces" role="tablist" aria-label="Spaces"><span class="hl" style="--at:${idx * 100}%"></span>${SPACES.map(([n, i, c]) => `<div class="sp ${n === activeSpace ? "on" : ""}" role="tab" aria-selected="${n === activeSpace}" style="--c:${c}">${ic(i, 16)}<span class="dot"></span>${n}</div>`).join("")}</div>
    <div class="sec"><span>${activeSpace} · ${TABS[activeSpace].length} tabs</span></div>
    <div class="tabs">${TABS[activeSpace].map(tabRow).join("")}</div>
    <div class="foot"><button class="ib" aria-label="Library">${ic("library")}</button><button class="ib" aria-label="New tab">${ic("plus")}</button><span class="grow"></span><button class="ib" aria-label="Settings">${ic("settings")}</button></div>
  </div>
  <div class="main">${strip}<div class="canvas${pageDark ? " dk" : ""}">${sig ? dawnLine(phase, progress) : ""}<div class="skel"><i class="h"></i><i style="width:64%"></i><i style="width:58%"></i><i style="width:61%"></i><div class="blk"></div></div>${panel}</div></div>
</div>`; }

/* ---------- ad-block panel (shared with panels.html) ---------- */
export const adPanel = (state = "on") => {
  const S = {
    on: { icon: "shield", tone: "ok", head: "Ad blocking is on", big: "18", bigl: "requests blocked on this page by uBlock Origin", rows: [["Trackers stopped, last 7 days", "1,204"], ["Filter lists", "Updated today, 08:14"], ["Private windows", "Included"]], act: ["Pause on this site", ""] },
    off: { icon: "shield-off", tone: "", head: "Paused on github.com", big: "", bigl: "Ads and trackers can load on this site until you resume.", rows: [["Other sites", "Still protected"], ["Filter lists", "Updated today, 08:14"]], act: ["Resume on this site", "primary"] },
    user: { icon: "shield-off", tone: "", head: "Ad blocking is off", big: "", bigl: "You turned it off. Ads and trackers can load on every site. Tracking protection is still on.", rows: [["Tracking protection", "Still on"]], act: ["Turn on", "primary"] },
    warn: { icon: "shield-alert", tone: "warn", head: "Filter lists are out of date", big: "18", bigl: "requests blocked on this page by uBlock Origin", rows: [["Last update", "6 days ago"], ["Blocking", "Still on, using the last good lists"]], act: ["Update now", "primary"] },
    broken: { icon: "shield-x", tone: "danger", head: "uBlock Origin is not running", big: "", bigl: "Ads may load on this page. Tracking protection is still on.", rows: [["Cause", "The blocker did not start"], ["Tracking protection", "Still on"]], act: ["Repair", "primary"] },
  }[state];
  return `<aside class="adp" aria-label="Ad blocking"><div class="adp-h"><span class="ico ${S.tone}">${state === "on" ? cleanShield(20, "sgp") : ic(S.icon, 20)}</span><b>${S.head}</b></div>
    <div class="adp-b">${S.big ? `<div class="big">${S.big}</div>` : ""}<div class="lbl">${S.bigl}</div></div>
    <dl>${S.rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
    <div class="adp-f"><span class="btn ${S.act[1]}">${S.act[0]}</span><span class="lnk">${state === "user" || state === "broken" ? "Settings" : "Blocker settings"}</span></div></aside>`; };
export const ADP_CSS = `
.adp{position:absolute;left:var(--s-4);top:var(--s-4);width:312px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);box-shadow:var(--shadow-2);overflow:hidden;z-index:4;color:var(--text);font-size:var(--t-sm)}
.adp-h{display:flex;align-items:center;gap:var(--s-3);padding:var(--s-4) var(--s-5)} .adp-h b{font-weight:var(--w-medium);font-size:var(--t-md)}
.adp-h .ico{display:grid;place-items:center;width:32px;height:32px;border-radius:var(--r-md);background:var(--surface-2);color:var(--text-muted)}
.adp-h .ico.ok{color:var(--ok)} .adp-h .ico.warn{color:var(--warn)} .adp-h .ico.danger{color:var(--danger)}
.adp-b{padding:0 var(--s-5) var(--s-4)} .adp-b .big{font:var(--w-medium) var(--t-3xl)/1 var(--font-ui);letter-spacing:var(--track-display)} .adp-b .lbl{color:var(--text-muted);margin-top:var(--s-2)}
.adp dl{margin:0;padding:var(--s-3) var(--s-5);border-top:1px solid var(--border);display:grid;gap:var(--s-2)}
.adp dl div{display:flex;justify-content:space-between;gap:var(--s-4)} .adp dt{color:var(--text-muted)} .adp dd{margin:0;text-align:right}
.adp-f{display:flex;align-items:center;justify-content:space-between;padding:var(--s-3) var(--s-5) var(--s-4)}
.adp .btn{display:inline-grid;place-items:center;height:32px;padding:0 var(--s-4);border-radius:var(--r-md);font-weight:var(--w-medium);border:1px solid var(--border-strong);color:var(--text)} .adp .btn.primary{background:var(--accent-fill);color:var(--on-accent-fill);border-color:transparent}
.adp .lnk{color:var(--accent-text-violet)}
`;

/* ---------- index.html: the window in light, dark, private ---------- */
const notes = [
  ["Sidebar, not toolbar", "Back, forward and reload sit in the sidebar's top row; the page gets the full height. One toolbar, nothing duplicated."],
  ["One resting icon in the address field", "Site information on the left. Ask reveals on hover or focus. Copy link moves into the site panel."],
  ["Shield with a count", "The shield is the status; the number is uBlock Origin's own count for this page, in muted text. If Aki cannot read that count on a build, the number is hidden, never estimated. A warning replaces the glyph; healthy stays quiet."],
  ["Spaces as a row of three", "One highlight slides between Job, Work and Home with transform only. Names stay visible; the dot is the space's own colour."],
  ["Tabs", "36 px rows, 16 px favicon slot, close appears on hover. Resting tabs show a moon and muted text. Playing tabs show three bars scaled with transform."],
  ["Floating canvas", "The page sits on a white card with a 14 px radius and a 1 px edge. Chrome is paper, content is white."],
  ["Dawn dots", "Close, minimise and maximise in coral, sun and sky, top-left in the nav row. Muted until you reach for them. Windows-style buttons are one setting away. See window-controls.html."],
  ["The Dawn line", "A 2 px line on the page's top edge. Its colour follows the local clock: violet into coral at dawn, pink by day, coral into violet at dusk, violet into sky at night. While a page loads it also draws as progress, on top of the Stop button and the tab loading indicator, which stay. See signature.html."],
  ["Space light", "The chrome takes a 7% wash of the active space's colour (6% in dark), so Job, Work and Home feel like different rooms. Text stays AA on every wash."],
  ["A clean page", "When uBlock Origin has blocked something, the shield fills with Dawn and the count settles in. The one bright thing in the address field is the proof that it worked."],
  ["Foot", "Library, New tab, Settings. Settings is the sliders glyph, drawn on the same grid as the rest."],
];
write("index.html", page({
  title: "Aki desktop chrome", bg: "var(--surface-2)", css: `${DOTS_CSS}${ADP_CSS}${SIG_CSS}.stack{display:grid;gap:var(--s-8);justify-items:center} .tag{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-3);text-align:center}
 .legend{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--s-5) var(--s-8);margin-top:var(--s-6)} .legend h3{display:flex;gap:var(--s-3)} .legend h3 span{color:var(--text-faint);font-weight:var(--w-regular)} .legend p{margin:0}`,
  body: `<div class="sheet"><h1>Desktop chrome</h1>
  <p class="lede">Paper chrome, a white canvas, and five details that make it Aki in one look: Dawn dots, the Dawn line, space light, the clean-page shield and resting tabs that breathe out. The window is the real layout at 1280 by 760.</p>
  <p>Light first, then dark, then a private window. Tab titles and counts are sample content for layout only; on a build they come from the browser.</p>
  <div class="stack">
   <div>${windowHTML({ theme: "light", sig: true, phase: .3 })}<div class="tag">Light, mid-morning. Address field hovered, so Ask is revealed.</div></div>
   <div>${windowHTML({ theme: "dark", sig: true, phase: .78, activeSpace: "Job", panel: adPanel("on") })}<div class="tag">Dark, evening, in the Job space, with the ad-block surface open from the shield.</div></div>
   <div>${windowHTML({ theme: "private", count: 31, sig: true, phase: .9, progress: .46 }).replace('<div class="strip"><span class="grow"></span>', `<div class="strip"><span class="pv">${ic("private", 14)}Private</span><span class="grow"></span>`)}<div class="tag">Private, at night, while a page loads: the Dawn line is the progress bar. Violet replaces coral, and one pill says so.</div></div>
  </div>
  <h2>What is on this screen</h2>
  <div class="legend">${notes.map(([h, p], i) => `<div><h3><span>${String(i + 1).padStart(2, "0")}</span>${h}</h3><p>${p}</p></div>`).join("")}</div></div>`,
}));

/* ---------- window-controls.html: the owner's decision page ---------- */
const mini = (theme, controls, extra = {}) => windowHTML({ theme, controls, w: 660, h: 220, hotUrl: false, ...extra });
const zoomed = (theme, inner, label, bg = "") => `<div class="z" data-theme="${theme}" ${bg ? `style="background:${bg}"` : ""}><div class="zin">${inner}</div><div class="zl">${label}</div></div>`;
const quad = (controls, extra = {}) => `<div class="quad">
  <figure>${mini("light", controls, extra)}<figcaption>Light chrome, light page</figcaption></figure>
  <figure>${mini("light", controls, { pageDark: true, ...extra })}<figcaption>Light chrome, dark page</figcaption></figure>
  <figure>${mini("dark", controls, extra)}<figcaption>Dark chrome, light page</figcaption></figure>
  <figure>${mini("dark", controls, { pageDark: true, ...extra })}<figcaption>Dark chrome, dark page</figcaption></figure></div>`;
const opt = (id, title, verdict, desc, body) => `<section class="opt"><div class="oh"><span class="id">${id}</span><div><h3>${title} <span class="verdict">${verdict}</span></h3><p>${desc}</p></div></div>${body}</section>`;
const statesB = (t) => [
  [dots(), "Rest"], [dots("hot"), "Hover"], [dots("hot", { close: "press" }), "Pressed, close"], [dots("", { min: "focus" }), "Keyboard focus"],
  [dots("off"), "Window inactive"], [dots("hc"), "High contrast"]].map(([d, l]) => zoomed(t, d, l)).join("");
const statesC = (t) => [
  [nativeCaps(), "Rest"], [nativeCaps({ max: "hov" }), "Hover"], [nativeCaps({ x: "hov" }), "Close hover"], [nativeCaps({ x: "prs" }), "Close pressed"],
  [nativeCaps({ min: "foc" }), "Keyboard focus"], [nativeCaps({ x: "hov" }, "hc"), "High contrast"]].map(([d, l]) => zoomed(t, d, l)).join("");
write("window-controls.html", page({
  title: "Window controls: today, C and B", bg: "var(--surface-2)", css: `${DOTS_CSS}
 .quad{display:grid;grid-template-columns:660px 660px;gap:var(--s-5) var(--s-5)} .quad figure{margin:0} .quad figcaption{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-2)}
 .opt{margin-top:var(--s-9)} .oh{display:flex;gap:var(--s-5);align-items:flex-start;margin-bottom:var(--s-5)} .oh p{margin:0}
 .oh .id{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:var(--r-md);background:var(--surface);border:1px solid var(--border);font-weight:var(--w-medium)}
 .verdict{font-weight:var(--w-regular);color:var(--text-muted);font-size:var(--t-sm);margin-left:var(--s-3)}
 .zs{display:grid;grid-template-columns:repeat(6,1fr);gap:var(--s-3);margin-top:var(--s-4)} .z{background:var(--bg);color:var(--text);border-radius:var(--r-lg);border:1px solid var(--border);padding:var(--s-4);display:grid;gap:var(--s-3);justify-items:center;overflow:hidden}
 .zin{zoom:2.5;height:44px;display:flex;align-items:center} .zc{grid-template-columns:repeat(3,1fr)} .zc .zin{zoom:2} .zl{font-size:var(--t-xs);color:var(--text-muted)}
 .spec{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s-5);margin-top:var(--s-5)} .spec div{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:var(--s-5)} .spec ul{margin:0;padding-left:var(--s-5);color:var(--text-muted);font-size:var(--t-sm);line-height:var(--lh-body)}
 .sw{display:inline-block;width:10px;height:10px;border-radius:50%;vertical-align:-1px;margin-right:6px;box-shadow:inset 0 0 0 1px rgba(23,19,31,.24)}`,
  body: `<div class="sheet"><h1>Window controls</h1>
  <p class="lede">Decided: Dawn dots (B) ship as the default; Windows-style controls in Dawn styling (C) are the alternative in Settings. Today's chip is shown for comparison. Each is on light and dark chrome, over a light and a dark page.</p>
  <p>Based on Researcher 1's report (<code>research/G-window-controls.md</code>). Everything here is a static mockup; behaviour is marked where it needs a build to verify.</p>

  ${opt("1", "Today", "replace", "A dark glass chip pinned over the page's top-right corner. 12 px macOS red, yellow and green in 20 px cells; an 8 px dead strip at the corner; glyphs only on hover; no focus ring; hidden until hover by default; reduced motion ignored.", quad("today"))}

  ${opt("C", "Windows controls, Dawn styling", "alternative in Settings", "Windows geometry, flush in the top-right corner: three 46 by 32 cells, 10 px glyphs. Calm at rest (muted glyphs on the chrome colour, no plate). Hover is the neutral hover tone. Close hover is the one Dawn cue: coral-red <code>#c8402b</code> with a white cross, 4.97:1. Keeps Snap Layouts, the corner slam and Windows high contrast.", quad("native") + `<div class="zs zc">${statesC("light")}</div><div class="zs zc">${statesC("dark")}</div>`)}

  ${opt("B", "Dawn dots", "default, CEO decision", "The Mac idea, done properly. Top-left, in the sidebar's top row, centred on the back, forward and reload buttons, so they never sit over a page. Order close, minimise, maximise. The close cell runs flush into the window's top-left corner, so slamming the corner works. Colours come from Dawn: coral close, sun minimise, sky maximise. Muted at rest; on hover or keyboard focus they brighten, grow from 10 to 12 px and show their glyph. With touch or a pen there is no hover, so the glyphs are always shown there (<code>@media (hover: none)</code>). At rest with a mouse, the position (close, minimise, maximise), the accessible names and the hover glyph carry the meaning; the colours are a cue, not the message.", quad("dots") + `<div class="zs">${statesB("light")}</div><div class="zs">${statesB("dark")}</div>`)}

  <h2>Spec</h2>
  <div class="spec">
   <div><h3>C, Windows in Dawn</h3><ul><li>Cells 46 x 32, flush top-right, close outermost.</li><li>Glyph <code>--text-muted</code> at rest, <code>--text</code> on hover.</li><li>Hover <code>--hover</code>, pressed <code>--pressed</code>.</li><li>Close hover <code>--danger-fill</code> with <code>--on-danger-fill</code>.</li><li>Focus: 2 px <code>--focus</code>, inset.</li><li>Keep <code>-moz-default-appearance</code>; restyle with <code>appearance: none</code> only, as Firefox does, so Snap Layouts stays.</li><li><code>forced-colors</code>: hand back to the system look.</li></ul></div>
   <div><h3>B, Dawn dots</h3><ul><li>Dot 10 px, 12 px on hover (<code>scale</code>, <code>--dur-fast</code>, <code>--ease-out</code>).</li><li>Cells 32 px wide (<code>--hit</code>), full 44 px row tall; close cell extends to the window edge.</li><li>Rest <span class="sw" style="background:#b87063"></span><span class="sw" style="background:#9f7d4b"></span><span class="sw" style="background:#5a8a9b"></span> light, <span class="sw" style="background:#a86a60"></span><span class="sw" style="background:#a38a5c"></span><span class="sw" style="background:#5f8d9c"></span> dark. Hover <span class="sw" style="background:#ef6a55"></span><span class="sw" style="background:#eeb24f"></span><span class="sw" style="background:#45b4d6"></span>.</li><li>Glyphs: cross, minus, square (Windows meanings), ink at 82%, 6.0 to 9.7:1 on the hover colours.</li><li>1 px inset ring on every dot so it holds on paper.</li><li>Inactive window: solid <code>--border-strong</code> fill plus the ring, no glyph (3:1 or better on the chrome). Never hidden: autohide goes.</li><li>Keyboard: the three dots are tab stops in order close, minimise, maximise, right after the sidebar toggle and before back; Left and Right move between them, Enter or Space activates, and the system menu stays on Alt+Space. Hover and focus look the same.</li><li>Touch and pen (<code>hover: none</code>): glyphs always shown.</li><li>Reduced motion: no scale, instant colour. <code>forced-colors</code>: outlined circles, glyphs always on.</li></ul></div>
   <div><h3>Needs a build to verify</h3><ul><li>Snap Layouts on the restyled maximise cell, especially on the left (no Microsoft statement found).</li><li>Window drag and double-click to maximise in the top strip.</li><li>Accessible names in the accessibility tree.</li><li>Mica, if Aki turns it on.</li><li>Forced-colors rendering in Gecko.</li></ul></div>
  </div>

  <h2>Decision</h2>
  <p class="lede">Dawn dots by default. Settings, Appearance, Window buttons offers "Dawn dots" and "Windows". No prompt, no nagging.</p>
  <h2>If Snap Layouts fails on the dots</h2>
  <p>The dots are Gecko's own caption buttons restyled, so the maximise dot should keep the Snap Layouts flyout. If a build shows it does not on the left, in this order:</p>
  <table><tr><th style="width:4%">#</th><th style="width:30%">Fallback</th><th>Detail</th></tr>
   <tr><td>1</td><td>Keep the native button box under the dot</td><td>Make sure the maximise dot is the <code>.titlebar-max</code> element itself with <code>-moz-default-appearance</code> untouched, never a look-alike drawn on top, and never <code>display:none</code> or <code>visibility:hidden</code> on any caption button. Gecko answers <code>HTMAXBUTTON</code> for that box, which is what Windows asks before it opens the flyout.</td></tr>
   <tr><td>2</td><td>Say where Snap lives</td><td>The maximise dot's tooltip reads "Maximise. Win+Z for layouts". Win+Z opens Snap Layouts for any focused window, whatever the buttons look like.</td></tr>
   <tr><td>3</td><td>Let users switch</td><td>"Windows" in Settings restores the native corner and the flyout at once.</td></tr>
   <tr><td></td><td>Not done</td><td>No invisible native button in the top-right corner. An unseen target that maximises the window is a surprise, and a surprise is a bug.</td></tr>
  </table>
  <p>Also verify in the first build: window drag from the strip right of the nav row (<code>-moz-window-dragging: drag</code>), double-click to maximise, and the inactive-window look.</p>
  <p class="cap">Today's chip is reproduced from <code>src/aki/window-controls/aki-window-controls.css</code> (sizes, colours, glass, collapsed strip).</p>
  </div>`,
}));
/* ---------- icons.html ---------- */
import { ICONS } from "./lib.mjs";
const AKI = [["ask", "Ask about this page", "Replaces the gradient sparkle. A speech bubble with one line: a question, not magic."], ["shield", "Ad blocking on", "The urlbar status and the settings header."], ["shield-off", "Paused on this site", "Same shield, one stroke through it."], ["shield-alert", "Needs attention", "Filter lists are out of date. Exclamation mark."], ["shield-x", "Not running", "The blocker did not start. A cross, so it never reads as the out-of-date warning."], ["resting", "Resting tab", "Resting tabs. A moon, not a battery."], ["private", "Private window", "An eye with a stroke through it: nothing is kept."], ["shelf", "Shelf", "An open tray. Labs only."], ["tidy", "Tidy tabs", "Three lines getting shorter, then a tick."]];
const BASE = ["back", "forward", "reload", "plus", "close", "search", "site", "sidebar", "library", "settings", "download", "copy", "more", "link", "save", "printer", "camera", "code"];
const SPACEI = ["briefcase", "code", "house", "book", "globe", "heart", "mail", "flag"];
const big = (n) => `<svg width="144" height="144" viewBox="0 0 18 18" class="cons"><rect x="0" y="0" width="18" height="18" fill="url(#grid)"/><rect x="2" y="2" width="14" height="14" fill="none" stroke="var(--accent-text-pink)" stroke-width=".06" stroke-dasharray=".3 .3"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</g></svg>`;
const ladder = (n) => `<div class="lad">${[20, 16, 14, 12].map(z => `<span>${ic(n, z)}</span>`).join("")}</div>`;
write("icons.html", page({
  title: "Aki Line icons", bg: "var(--bg)", css: `.cons{color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md)}
 .g8{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s-5)} .card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:var(--s-5);display:grid;gap:var(--s-3)}
 .lad{display:flex;align-items:flex-end;gap:var(--s-5);color:var(--text)} .card h3{margin:var(--s-2) 0 0} .card p{margin:0;font-size:var(--t-sm)}
 .base{display:grid;grid-template-columns:repeat(9,1fr);gap:var(--s-3)} .base div{display:grid;justify-items:center;gap:var(--s-2);padding:var(--s-4) 0;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);font-size:var(--t-xs);color:var(--text-muted)} .base .ic{color:var(--text)}
 .dk{background:#100f14;border-radius:var(--r-xl);padding:var(--s-6);margin-top:var(--s-5)} .spec{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s-5)} .spec div{font-size:var(--t-sm);color:var(--text-muted)} .spec b{display:block;color:var(--text);font-weight:var(--w-medium);font-size:var(--t-lg);margin-bottom:var(--s-1)}
 .states{display:flex;gap:var(--s-5);align-items:center} .states figure{margin:0;display:grid;justify-items:center;gap:var(--s-2);font-size:var(--t-xs);color:var(--text-muted)}`,
  body: `<svg width="0" height="0" style="position:absolute"><defs><pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width=".04"/></pattern></defs></svg>
  <div class="sheet"><h1>Aki Line</h1>
  <p class="lede">One icon system. Zen's Nucleo set stays as the base; eight glyphs are drawn for Aki to the same rules, and everything that broke the rules is deleted.</p>
  <div class="spec" style="margin-top:var(--s-7)"><div><b>18 px grid</b>14 px live area, 2 px margin.</div><div><b>1.5 px stroke</b>Round caps, round joins, 2 px corners on rectangles.</div><div><b>12 · 14 · 16 · 20</b>Tab close, urlbar, toolbar and sidebar, panel headers. No other sizes.</div><div><b>70 · 100 · 35%</b>Rest, hover, disabled. Filled only for an active state.</div></div>
  <h2>Construction</h2><p>Each glyph on the 18 grid. The dashed square is the live area; nothing crosses it except a round cap.</p>
  <div style="display:flex;gap:var(--s-5);flex-wrap:wrap">${["ask", "shield", "resting", "private", "tidy", "shelf"].map(big).join("")}</div>
  <h2>The eight Aki glyphs</h2><p>Each maps to a feature that stays in the build. Shown at 20, 16, 14 and 12 px.</p>
  <div class="g8">${AKI.map(([n, t, d]) => `<div class="card">${ladder(n)}<h3>${t}</h3><p>${d}</p></div>`).join("")}</div>
  <div class="dk" data-theme="dark"><div class="g8">${AKI.map(([n, t]) => `<div class="card" style="background:var(--surface)">${ladder(n)}<p style="color:var(--text-muted)">${t}</p></div>`).join("")}</div></div>
  <h2>States</h2>
  <div class="states">${[["Rest, 70%", ""], ["Hover, 100%", "on"], ["Pressed", "on"], ["Disabled, 35%", "dis"], ["Keyboard focus", "focus"]].map(([l, c], i) => `<figure><button class="ib ${c}" style="${i === 1 ? "background:var(--hover)" : i === 2 ? "background:var(--pressed)" : ""}">${ic("reload")}</button>${l}</figure>`).join("")}
   <figure><span style="color:var(--ok)">${ic("shield", 16)}</span>Status uses a role colour</figure></div>
  <h2>Base set, unchanged</h2><p>Zen's Nucleo glyphs, drawn here only so these pages need no build. In the product they stay as the files in <code>zen-icons/nucleo/</code>.</p>
  <div class="base">${BASE.map(n => `<div>${ic(n, 16)}${n}</div>`).join("")}</div>
  <h2>Space icons</h2><p>The picker drops from 88 Ionicons (pizza, paw, skull, party popper) to about 24 neutral glyphs on this grid. The first eight:</p>
  <div class="base" style="grid-template-columns:repeat(8,1fr)">${SPACEI.map(n => `<div>${ic(n, 16)}${n}</div>`).join("")}</div>
  <h2>Deleted</h2>
  <table><tr><th style="width:34%">What</th><th>Why</th></tr>
   <tr><td>The X1 line-icon set (<code>aki-looks.css</code>, 11 rules)</td><td>16 px grid and 1.3 stroke next to Nucleo's 18 and 1.5; four rules style hidden buttons.</td></tr>
   <tr><td>The gradient AI sparkle (<code>aki-ai.css</code>)</td><td>The most generic AI cue there is. Replaced by <i>Ask</i> in the ordinary text colour.</td></tr>
   <tr><td>Firefox's Photon <code>settings.svg</code> in the sidebar foot</td><td>Different family. Replaced by the sliders glyph.</td></tr>
   <tr><td>64 of 88 space icons</td><td>Food, animals and party glyphs make spaces look like a toy.</td></tr></table>
  </div>`,
}));

/* ---------- panels.html: ad-block states, context menu, settings ---------- */
const ctxMenu = () => `<div class="ctx" role="menu"><div class="nav3"><button class="ib" aria-label="Back">${ic("back")}</button><button class="ib dis" aria-label="Forward">${ic("forward")}</button><button class="ib" aria-label="Reload">${ic("reload")}</button></div>
 ${[["save", "Save page as…", "Ctrl+S"], ["camera", "Take screenshot", ""], ["printer", "Print…", "Ctrl+P"], "-", ["shield-off", "Pause blocking on this site", ""], "-", ["code", "View page source", "Ctrl+U"], ["", "Inspect", "Ctrl+Shift+I"]].map(it => it === "-" ? `<hr>` : `<div class="mi ${it[1].startsWith("Pause") ? "hl" : ""}">${it[0] ? ic(it[0], 16) : `<i style="width:16px;flex:none"></i>`}<span>${it[1]}</span><kbd>${it[2]}</kbd></div>`).join("")}</div>`;
const toggle = (on, name = "Block ads and trackers") => `<span class="tg ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${name}" tabindex="0"><i></i></span>`;
const settings = (theme, sect, adOn = true) => `<div class="set" data-theme="${theme}"><nav>${[["settings", "General"], ["globe", "Appearance"], ["shield", "Ad blocking and privacy"], ["briefcase", "Spaces"], ["search", "Search"], ["flag", "Labs"]].map(([i, n]) => `<a class="${n === sect ? "on" : ""}">${ic(i, 16)}${n}</a>`).join("")}</nav><main>${sect === "Appearance" ? `
   <h4>Appearance</h4>
   <section><div class="row"><div><b>Theme</b><p>Follows Windows unless you pick one.</p></div><div class="seg" role="radiogroup" aria-label="Theme"><span class="on" role="radio" aria-checked="true">System</span><span role="radio" aria-checked="false">Light</span><span role="radio" aria-checked="false">Dark</span></div></div></section>
   <section><div class="row"><div><b>Window buttons</b><p>Where minimise, maximise and close sit.</p></div></div>
     <div class="pick" role="radiogroup" aria-label="Window buttons"><label class="on" role="radio" aria-checked="true"><div class="pv pv-b"><i></i><i></i><i></i></div><span>Dawn dots</span></label><label><div class="pv pv-c">${["min", "max", "x"].map(k => `<span><svg width="7" height="7" viewBox="0 0 10 10">${G[k]}</svg></span>`).join("")}</div><span>Windows</span></label></div></section>
   <section><div class="row"><div><b>Start page</b><p>What a new tab shows. Every option uses your own tabs and spaces, nothing else.</p></div></div>
     <div class="list" role="radiogroup" aria-label="Start page">${[["Quiet", "A search field and your quick tabs."], ["Launchpad", "Search, quick tabs and your spaces."], ["Columns", "Each space as a column of its tabs."], ["Ledger", "Pick up where you left off, newest first."], ["Workbench", "A command palette. Every shortcut shown works."]].map(([n, d], i) => `<label class="${i === 0 ? "on" : ""}"><span class="rd"></span><span><b>${n}</b><br><span class="mut">${d}</span></span></label>`).join("")}</div></section>` : `
   <h4>Ad blocking and privacy</h4>
   <section class="hero${adOn ? "" : " off"}"><span class="badge">${ic(adOn ? "shield" : "shield-off", 20)}</span><div><b>${adOn ? "Ads and trackers are blocked" : "Ad blocking is off"}</b><p>${adOn ? "uBlock Origin is running in every window, including private windows." : "You turned it off. You can turn it on again whenever you like."}</p></div></section>
   <section><div class="row"><div><b>Block ads and trackers</b><p>${adOn ? "Ads and trackers are blocked before they load, in every window, including private windows." : "Ads and trackers can load on every site, in every window. Tracking protection still blocks known trackers."}</p></div>${toggle(adOn)}</div>
     ${adOn ? `<div class="row"><div><b>Filter lists</b><p>Updated today, 08:14. Aki checks once a day.</p></div><span class="btn">Check now</span></div>
     <div class="row"><div><b>Paused sites</b><p>2 sites. Ads can load there.</p></div><span class="btn">Manage</span></div>` : ""}</section>
   <section><div class="row"><div><b>Tracking protection</b><p>Strict. Blocks known trackers, fingerprinters and cryptominers, and keeps each site's cookies to itself. If a site breaks, pause it from the shield.</p></div></div>
     <div class="row"><div><b>Secure DNS</b><p>Your DNS lookups go to Quad9 over HTTPS, so your network cannot read them. Quad9 can. You can choose another provider.</p></div><span class="btn">Change</span></div></section>`}
  </main></div>`;
write("panels.html", page({
  title: "Panels, menus, settings", bg: "var(--surface-2)", css: `${ADP_CSS}
 .adp{position:relative;left:0;top:0;width:312px} .grid4{display:grid;grid-template-columns:repeat(3,312px);justify-content:start;gap:var(--s-4);padding:var(--s-5);background:var(--bg);border-radius:var(--r-xl);align-items:start} .tile .cap2{font-size:var(--t-xs);color:var(--text-muted);margin-bottom:var(--s-3)}
 .ctx{width:280px;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--r-md);box-shadow:var(--shadow-2);padding:var(--s-1);font-size:var(--t-sm)}
 .ctx .nav3{display:flex;justify-content:space-around;padding:var(--s-1) 0} .ctx hr{border:0;border-top:1px solid var(--border);margin:var(--s-1) var(--s-2)}
 .ctx .mi{display:flex;align-items:center;gap:var(--s-3);height:32px;padding:0 var(--s-3);border-radius:var(--r-sm)} .ctx .mi .ic{opacity:.7} .ctx .mi span{flex:1} .ctx kbd{font:var(--t-xs) var(--font-ui);color:var(--text-faint)}
 .ctx .mi.hl{background:var(--hover);outline:2px solid var(--focus);outline-offset:-2px} .ctx .mi.hl .ic{opacity:1}
 .set{display:grid;grid-template-columns:240px 1fr;width:1000px;min-height:600px;background:var(--bg);color:var(--text);border:1px solid var(--border-strong);border-radius:8px;overflow:hidden;font-size:var(--t-sm)}
 .set nav{padding:var(--s-6) var(--s-3);display:grid;align-content:start;gap:var(--s-1)} .set nav a{display:flex;align-items:center;gap:var(--s-3);height:36px;padding:0 var(--s-3);border-radius:var(--r-sm);color:var(--text-muted)} .set nav a .ic{opacity:.7}
 .set nav a.on{background:var(--surface);color:var(--text);font-weight:var(--w-medium);box-shadow:var(--shadow-1)} .set nav a.on .ic{opacity:1}
 .set main{padding:var(--s-7) var(--s-8) var(--s-8);display:grid;align-content:start;gap:var(--s-5);background:var(--surface)} .set h4{font:var(--w-medium) var(--t-2xl)/var(--lh-tight) var(--font-ui);letter-spacing:var(--track-display);margin:0 0 var(--s-2)}
 .set section{border:1px solid var(--border);border-radius:var(--r-lg);background:var(--surface)} .set .row{display:flex;align-items:center;gap:var(--s-6);justify-content:space-between;padding:var(--s-4) var(--s-5)} .set .row + .row{border-top:1px solid var(--border)}
 .set b{font-weight:var(--w-medium);font-size:var(--t-md)} .set p{margin:var(--s-1) 0 0;color:var(--text-muted);max-width:60ch} .set .mut{color:var(--text-muted)}
 .set .hero{display:flex;gap:var(--s-4);align-items:center;padding:var(--s-5);background:var(--surface-2);border-color:transparent} .set .badge{display:grid;place-items:center;width:40px;height:40px;border-radius:var(--r-md);background:var(--surface);color:var(--ok)} .set .hero.off .badge{color:var(--text-muted)}
 .set .btn{display:inline-grid;place-items:center;height:32px;padding:0 var(--s-4);border-radius:var(--r-md);border:1px solid var(--border-strong);font-weight:var(--w-medium);white-space:nowrap}
 .tg{position:relative;flex:none;width:40px;height:24px;border-radius:var(--r-pill);background:var(--border-strong)} .tg i{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:var(--surface);transition:transform var(--dur-fast) var(--ease-out)} .tg.on{background:var(--accent-fill)} .tg.on i{transform:translateX(16px);background:var(--on-accent-fill)}
 .seg{display:flex;padding:2px;border-radius:var(--r-md);background:var(--surface-2)} .seg span{padding:var(--s-2) var(--s-4);border-radius:8px;color:var(--text-muted)} .seg .on{background:var(--surface);color:var(--text);box-shadow:var(--shadow-1);font-weight:var(--w-medium)}
 .pick{display:flex;gap:var(--s-4);padding:0 var(--s-5) var(--s-5)} .pick label{display:grid;gap:var(--s-2);justify-items:center;padding:var(--s-3);border:1px solid var(--border);border-radius:var(--r-md);width:160px} .pick label.on{outline:2px solid var(--accent-text-violet);outline-offset:-1px}
 .pv{width:136px;height:56px;border-radius:var(--r-sm);background:var(--surface-2);position:relative} .pv-c{display:flex;justify-content:flex-end;color:var(--text-muted)} .pv-c span{width:22px;height:16px;display:grid;place-items:center}
 .pv-b{display:flex;gap:6px;padding:6px 8px} .pv-b i{width:8px;height:8px;border-radius:50%;background:#b87063} .pv-b i:nth-child(2){background:#9f7d4b} .pv-b i:nth-child(3){background:#5a8a9b}
 .list{display:grid;padding:0 var(--s-5) var(--s-5);gap:var(--s-1)} .list label{display:flex;gap:var(--s-3);align-items:flex-start;padding:var(--s-3);border-radius:var(--r-md)} .list label.on{background:var(--surface-2)}
 .rd{flex:none;width:16px;height:16px;border-radius:50%;border:1.5px solid var(--border-strong);margin-top:2px} .on>.rd{border:5px solid var(--accent-fill)}
 /* forced-colors: controls told apart by fill alone get a border or a mark. Tokens already map to system colours (tokens.css). */
 @media (forced-colors:active){.tg{background:Canvas;border:2px solid CanvasText} .tg i{background:CanvasText} .tg.on{background:Highlight;border-color:Highlight} .tg.on i{background:HighlightText}
  .seg{border:1px solid CanvasText} .seg .on{background:Highlight;color:HighlightText;forced-color-adjust:none} .pick label.on{outline:3px solid Highlight} .on>.rd{border:5px solid Highlight} .rd{border-color:CanvasText} .adp .btn.primary{background:ButtonText;color:ButtonFace} .tab.on{outline:2px solid Highlight}}`,
  body: `<div class="sheet"><h1>Panels, menus, settings</h1>
  <p class="lede">The ad-block surface in its four states, the page context menu, and two settings pages. Numbers are sample values for layout; each one names where it comes from on a build.</p>
  <h2>Ad-block surface</h2><p>Opens from the shield in the address field, and is the only ad-block surface: uBlock Origin's own toolbar button lives in the menu panel, so nothing is duplicated. While the blocker runs, the panel's link reads &ldquo;Blocker settings&rdquo; and opens uBlock Origin's dashboard. When it is off or not running there is no dashboard to open, so the link reads &ldquo;Settings&rdquo; and opens Aki's own Settings page. &ldquo;Turned off by you&rdquo; is a choice, shown neutral with one button; &ldquo;Not running&rdquo; is a fault, shown in the danger colour. The big number is uBlock Origin's count for this page; the week figure is Enhanced Tracking Protection's own log. If either cannot be read, its line is hidden.</p>
  <div class="grid4" data-theme="light">${["on", "off", "user", "warn", "broken"].map(st => `<div class="tile"><div class="cap2">${{ on: "On", off: "Paused on one site", user: "Turned off by you", warn: "Lists out of date, still blocking", broken: "Not running (a fault); Repair restarts it" }[st]}</div>${adPanel(st)}</div>`).join("")}</div>
  <div class="grid4" data-theme="dark" style="margin-top:var(--s-5)">${["on", "user", "broken"].map(st => `<div class="tile">${adPanel(st)}</div>`).join("")}</div>
  <h2>Context menu</h2><p>Navigation as a row of icons, then the page actions. Shortcut hints appear only where the shortcut exists in Firefox. The one Aki item, pausing the blocker, is hovered here.</p>
  <div style="display:flex;gap:var(--s-7)"><div data-theme="light" style="padding:var(--s-6);background:var(--bg);border-radius:var(--r-xl)">${ctxMenu()}</div><div data-theme="dark" style="padding:var(--s-6);background:var(--bg);border-radius:var(--r-xl)">${ctxMenu()}</div></div>
  <h2>Settings</h2>
  <div style="display:grid;gap:var(--s-6)">${settings("light", "Ad blocking and privacy")}${settings("dark", "Ad blocking and privacy", false)}${settings("dark", "Appearance")}</div>
  </div>`,
}));

/* ---------- motion.html: storyboards computed from the real curves ---------- */
const bez = (x1, y1, x2, y2) => (t) => { if (t <= 0) return 0; if (t >= 1) return 1; let lo = 0, hi = 1, u = t; for (let i = 0; i < 40; i++) { u = (lo + hi) / 2; const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u ** 2 * x2 + u ** 3; if (x < t) lo = u; else hi = u; } return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u ** 2 * y2 + u ** 3; };
const OUT = bez(.16, 1, .3, 1), IN = bez(.7, 0, .84, 0);
const seg = (t, start, dur, ease) => ease(Math.min(1, Math.max(0, (t - start) / dur)));
const lerp = (a, b, p) => a + (b - a) * p;
const row = (t, st = "", style = "") => `<div class="tab ${st}" style="${style}"><span class="fav">${ic("globe", 12)}</span><span class="t">${t}</span></div>`;
const FR = { "new": [0, 40, 80, 120, 160, 220], close: [0, 60, 120, 180, 260, 360], space: [0, 50, 100, 160, 240, 360] };
const frameNew = (t) => { const p = seg(t, 0, 220, OUT); return `${row("Sprint board", "on")}${row("Pull request 14")}<div class="tab" style="opacity:${p.toFixed(2)};transform:translateY(${lerp(-4, 0, p).toFixed(1)}px)"><span class="fav">${ic("globe", 12)}</span><span class="t">New tab</span></div><div style="transform:translateY(${lerp(-40, 0, p).toFixed(1)}px)">${row("Build log")}${row("Inbox")}</div>`; };
const frameClose = (t) => { const p = seg(t, 0, 140, IN), q = seg(t, 140, 220, OUT); return `${row("Sprint board", "on")}${t < 140 ? `<div class="tab" style="opacity:${(1 - p).toFixed(2)};transform:scale(${lerp(1, .98, p).toFixed(3)})"><span class="fav">${ic("globe", 12)}</span><span class="t">Pull request 14</span><span class="x" style="opacity:.7">${ic("close", 12)}</span></div>` : ""}<div style="transform:translateY(${(t < 140 ? 0 : lerp(40, 0, q)).toFixed(1)}px)">${row("Build log")}${row("Inbox")}</div>`; };
const frameSpace = (t) => { const hp = seg(t, 0, 360, OUT), o = seg(t, 0, 100, IN), n = seg(t, 60, 260, OUT);
  return `<div class="spaces" style="margin-bottom:var(--s-3)"><span class="hl" style="--at:${lerp(100, 200, hp).toFixed(1)}%"></span>${SPACES.map(([nm, i, c], k) => `<div class="sp ${k === (hp > .5 ? 2 : 1) ? "on" : ""}" style="--c:${c}">${ic(i, 16)}<span class="dot"></span>${nm}</div>`).join("")}</div>
  <div class="stackf"><div style="opacity:${(1 - o).toFixed(2)};transform:translateX(${lerp(0, -12, o).toFixed(1)}px)">${row("Sprint board", "on")}${row("Pull request 14")}${row("Build log")}</div>
  <div style="opacity:${n.toFixed(2)};transform:translateX(${lerp(12, 0, n).toFixed(1)}px)">${row("Recipes", "on")}${row("Train timetable")}</div></div>`; };
const board = (title, desc, key, fn, bars) => `<section class="sb"><h2>${title}</h2><p>${desc}</p><div class="frames">${FR[key].map(t => `<figure><div class="fr" data-theme="light">${fn(t)}</div><figcaption>${t} ms</figcaption></figure>`).join("")}</div>
  <div class="tl"><div class="ax">${[0, 100, 200, 300].map(v => `<span style="left:${v / 3.6}%">${v}</span>`).join("")}</div>${bars.map(([l, a, d, e]) => `<div class="bar"><span class="bl">${l}</span><div class="track"><i style="left:${a / 3.6}%;width:${d / 3.6}%" class="${e}"></i></div><span class="be">${d} ms, ${e === "in" ? "--ease-in" : "--ease-out"}</span></div>`).join("")}</div></section>`;
write("motion.html", page({
  title: "Motion storyboards", bg: "var(--bg)", css: `.frames{display:grid;grid-template-columns:repeat(6,1fr);gap:var(--s-3)} .frames figure{margin:0} .frames figcaption{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-2);font-variant-numeric:tabular-nums}
 .fr{height:232px;overflow:hidden;background:var(--bg);border:1px solid var(--border);border-radius:var(--r-md);padding:var(--s-3);display:flex;flex-direction:column;gap:var(--s-1)} .fr .tab{flex:none}
 .stackf{display:grid} .stackf>div{grid-area:1/1;display:flex;flex-direction:column;gap:var(--s-1)}
 .tl{margin-top:var(--s-5);display:grid;gap:var(--s-2);max-width:900px} .ax{position:relative;height:16px;margin-left:200px;margin-right:180px;font-size:var(--t-2xs);color:var(--text-faint)} .ax span{position:absolute;transform:translateX(-50%)}
 .bar{display:grid;grid-template-columns:200px 1fr 180px;align-items:center;font-size:var(--t-xs);color:var(--text-muted)} .track{position:relative;height:8px;background:var(--surface-2);border-radius:var(--r-pill)} .track i{position:absolute;top:0;height:8px;border-radius:var(--r-pill);background:var(--accent-text-violet)} .track i.in{background:var(--accent-text-coral)} .be{padding-left:var(--s-4)}
 .sb{margin-top:var(--s-8)} .sb h2{margin-top:0}`,
  body: `<div class="sheet"><h1>Motion</h1>
  <p class="lede">Three moments, frame by frame. Every frame is computed from the real curves in <code>tokens.css</code>, so the positions are what the browser will draw at that time.</p>
  <p>Only <code>transform</code> and <code>opacity</code> move. Rows that make room use a FLIP: the layout jumps once, and a transform hides the jump. Under reduced motion every row shows its last frame at 0 ms.</p>
  ${board("New tab", "The new row fades in and drops 4 px into place; the rows below slide down from where they were.", "new", frameNew, [["New row: opacity, 4 px rise", 0, 220, "out"], ["Rows below: FLIP translateY", 0, 220, "out"]])}
  ${board("Close tab", "The row fades and shrinks to 98% on the exit curve. When it is gone, the rows below close the gap from where they were, so nothing jumps.", "close", frameClose, [["Closed row: opacity, scale .98", 0, 140, "in"], ["Rows below: FLIP translateY", 140, 220, "out"]])}
  ${board("Switch space, Work to Home", "One highlight slides to the new space. The old tab list leaves to the left on the exit curve; the new one starts arriving from the right before the old one has gone, so the list is never empty. The space name changes at the midpoint.", "space", frameSpace, [["Highlight: translateX", 0, 360, "out"], ["Old list: opacity, -12 px", 0, 100, "in"], ["New list: opacity, +12 px", 60, 260, "out"]])}
  <h2>Interruptions</h2><p>A second click mid-flight starts the next transition from the current computed value, never from the start. Switching to a third space at 200 ms moves the highlight on from where it is; the incoming list becomes the outgoing one.</p>
  </div>`,
}));
/* ---------- signature.html: the five details that make Aki recognisable ---------- */
const WASH = { Work: "var(--dawn-coral)", Home: "var(--dawn-cyan)", Job: "var(--dawn-violet)" };
// a small scene: sidebar crop + canvas, for space-switch frames
const scene = ({ from = "Work", to = "Home", p = 0, oldO = 1, oldX = 0, newO = 0, newX = 0, hl = 100, canX = 0, canO = 1, theme = "light" }) => `<div class="scn" data-theme="${theme}">
  <div class="wl" style="background:color-mix(in srgb,var(--bg) 93%,${WASH[from]} 7%)"></div><div class="wl" style="background:color-mix(in srgb,var(--bg) 93%,${WASH[to]} 7%);opacity:${p.toFixed(2)}"></div>
  <div class="sbar"><div class="spaces"><span class="hl" style="--at:${hl.toFixed(1)}%"></span>${SPACES.map(([nm, i, c], k) => `<div class="sp ${k === (p > .5 ? 2 : 1) ? "on" : ""}" style="--c:${c}">${ic(i, 16)}<span class="dot"></span>${nm}</div>`).join("")}</div>
   <div class="stackf"><div style="opacity:${oldO.toFixed(2)};transform:translateX(${oldX.toFixed(1)}px)">${row("Sprint board", "on")}${row("Pull request 14")}</div><div style="opacity:${newO.toFixed(2)};transform:translateX(${newX.toFixed(1)}px)">${row("Recipes", "on")}${row("Train timetable")}</div></div></div>
  <div class="cv"><div class="cvin" style="opacity:${canO.toFixed(2)};transform:translateX(${canX.toFixed(1)}px)"><i class="h"></i><i></i><i style="width:70%"></i></div>${dawnLine(.3)}</div></div>`;
const spaceFrames = [0, 60, 120, 180, 260, 360].map(t => { const p = seg(t, 0, 360, OUT), o = seg(t, 0, 100, IN), n = seg(t, 60, 260, OUT), c1 = seg(t, 0, 100, IN), c2 = seg(t, 60, 260, OUT);
  const canX = t < 100 ? lerp(0, -16, c1) : lerp(16, 0, c2), canO = t < 100 ? 1 - c1 : c2;
  return [t, scene({ p, oldO: 1 - o, oldX: lerp(0, -12, o), newO: n, newX: lerp(12, 0, n), hl: lerp(100, 200, p), canX, canO })]; });
// clean-page shield: outline crossfades to the Dawn fill with a small scale settle; the count rises 3 px into place
const shieldF = (t) => { const f = seg(t, 0, 240, OUT), c = seg(t, 80, 220, OUT);
  return `<div class="ub"><span class="shw"><span style="position:absolute;inset:0;opacity:${(1 - f).toFixed(2)}">${ic("shield", 14)}</span><span style="position:absolute;inset:0;opacity:${f.toFixed(2)};transform:scale(${lerp(.82, 1, f).toFixed(3)})">${cleanShield(14, "sgf" + t)}</span></span><span class="n" style="opacity:${c.toFixed(2)};transform:translateY(${lerp(3, 0, c).toFixed(1)}px)">18</span></div>`; };
// resting tab: favicon shrinks and dims, title dims, the moon arrives from 3 px above
const restF = (t) => { const r = seg(t, 0, 360, OUT);
  return `<div class="tab" style="width:220px;background:var(--bg)"><span class="fav" style="transform:scale(${lerp(1, .86, r).toFixed(3)});opacity:${lerp(1, .6, r).toFixed(2)}">${ic("book", 12)}</span><span class="t" style="opacity:${lerp(1, .62, r).toFixed(2)}">Design review notes</span><span class="rest-i" style="opacity:${r.toFixed(2)};transform:translateY(${lerp(-3, 0, r).toFixed(1)}px)">${ic("resting", 14)}</span></div>`; };
// Dawn dots waking when the window gains focus: grey layer fades out, colour fades in, 30 ms apart
const wakeF = (t) => `<div class="dots" style="margin-left:0;height:28px">${["close", "min", "max"].map((k, i) => { const w = seg(t, i * 30, i * 30 + 140, OUT); return `<span class="d" style="width:var(--hit);padding:0"><i class="k-${k}" style="position:relative"><b style="position:absolute;inset:0;border-radius:50%;background:color-mix(in srgb,var(--border-strong) 45%,var(--surface));opacity:${(1 - w).toFixed(2)}"></b></i></span>`; }).join("")}</div>`;
const strip = (times, fn, z = 3, cols = 6) => `<div class="fs" style="grid-template-columns:repeat(${cols},1fr)">${times.map(t => `<figure><div class="fz" style="zoom:${z}">${fn(t)}</div><figcaption>${t} ms</figcaption></figure>`).join("")}</div>`;
const sigSec = (n, title, why, body, cost) => `<section class="sig"><div class="sh"><span class="num">${n}</span><div><h2>${title}</h2><p>${why}</p></div></div>${body}<dl class="cost">${cost.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></section>`;
// phase = hour / 24, the same mapping the build uses
const PHASES = [["06:40", 6.67 / 24, "Dawn"], ["13:00", 13 / 24, "Day"], ["18:30", 18.5 / 24, "Dusk"], ["23:10", 23.17 / 24, "Night"]];
write("signature.html", page({
  title: "Aki signature details", bg: "var(--bg)", css: `${DOTS_CSS}${SIG_CSS}
 .sig{margin-top:var(--s-9)} .sh{display:flex;gap:var(--s-5);align-items:flex-start;margin-bottom:var(--s-5)} .sh h2{margin:0 0 var(--s-2)} .sh p{margin:0}
 .num{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--surface);border:1px solid var(--border);font-weight:var(--w-medium);font-variant-numeric:tabular-nums}
 .fs{display:grid;grid-template-columns:repeat(6,1fr);gap:var(--s-3)} .fs figure{margin:0;overflow:hidden;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:var(--s-4);display:grid;justify-items:center;align-content:center;min-height:120px} .fs figcaption{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-3);font-variant-numeric:tabular-nums}
 .fz{display:flex;align-items:center}
 .ub{display:flex;align-items:center;gap:var(--s-1);height:28px;padding:0 var(--s-2);background:var(--surface-2);border-radius:var(--r-sm)} .ub .shw{position:relative;width:14px;height:14px} .ub .shw .ic{display:block} .ub .n{font-size:var(--t-xs);color:var(--text);display:inline-block}
 .cost{display:grid;grid-template-columns:repeat(5,1fr);gap:var(--s-4);margin:var(--s-5) 0 0;padding:var(--s-4) var(--s-5);background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg)} .cost dt{font-size:var(--t-xs);color:var(--text-faint)} .cost dd{margin:var(--s-1) 0 0;font-size:var(--t-sm)}
 .phases{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s-4)} .ph{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden} .ph .bar{position:relative;height:56px;background:var(--surface)} .ph .dawnline,.load .dawnline{height:8px} .ph .lab{padding:var(--s-3) var(--s-4);font-size:var(--t-sm);border-top:1px solid var(--border)} .ph .lab span{color:var(--text-faint);margin-left:var(--s-2)}
 .stackf{display:grid} .stackf>div{grid-area:1/1;display:flex;flex-direction:column;gap:var(--s-1)}
 .load{display:grid;grid-template-columns:repeat(6,1fr);gap:var(--s-3);margin-top:var(--s-4)} .load figure{margin:0} .load .bar{position:relative;height:40px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);overflow:hidden} .load figcaption{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-2)}
 .scn{position:relative;display:grid;grid-template-columns:170px 1fr;height:200px;border-radius:var(--r-md);overflow:hidden;border:1px solid var(--border)} .scn .wl{position:absolute;inset:0} .scn .sbar{position:relative;padding:var(--s-2)} .scn .spaces{margin-bottom:var(--s-2)} .scn .sp{font-size:var(--t-2xs)} .scn .tab{height:30px;font-size:12px}
 .scn .cv{position:relative;margin:var(--s-2) var(--s-2) var(--s-2) 0;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);overflow:hidden} .scn .cvin{padding:var(--s-5) var(--s-4);display:grid;gap:var(--s-2)} .scn .cvin i{display:block;height:8px;border-radius:4px;background:var(--surface-2)} .scn .cvin i.h{height:16px;width:55%}
 .sfs{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s-4)} .sfs figure{margin:0} .sfs figcaption{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-2)}
 .rules{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--s-5);margin-top:var(--s-5)} .rules div{font-size:var(--t-sm);color:var(--text-muted)} .rules b{display:block;color:var(--text);font-weight:var(--w-medium);margin-bottom:var(--s-1)}`,
  body: `<div class="sheet"><h1>What makes it Aki</h1>
  <p class="lede">Five details. Together they make Aki recognisable in one screenshot and pleasant in the first minute, and none of them costs anything while you read.</p>
  <div class="rules"><div><b>Under 400 ms</b>Every movement finishes inside the slow token (360 ms) and can be interrupted from where it is.</div><div><b>Compositor only</b>Transform and opacity. Nothing repaints a large area, nothing runs when the window is still.</div><div><b>Off under reduced motion</b>Every detail keeps its end state and drops the travel.</div></div>

  ${sigSec(1, "Dawn dots", "The corner is the first thing your hand finds. Coral, sun and sky instead of macOS red, yellow and green, muted until you reach for them. When the window gains focus they wake one after another, 30 ms apart.",
    strip([0, 30, 60, 100, 140, 200], wakeF, 2.2),
    [["Trigger", "Window focus"], ["Moves", "Opacity of a grey layer per dot"], ["Time", "140 ms each, 30 ms stagger, 200 ms total"], ["Idle cost", "None"], ["Reduced motion", "Colour switches at once"]])}

  ${sigSec(2, "The Dawn line", "A 2 px line on the page's top edge, the one place the brand gradient lives in the chrome. Its colour follows the local clock: violet into coral at dawn, pink by day, coral into violet at dusk, violet into sky at night. While a page loads it also draws from the left as progress. It is a brand cue on top of the loading signals Firefox already has (the Stop button and the tab's loading indicator, both kept), never the only one.",
    `<div class="phases">${PHASES.map(([tm, ph, nm]) => `<div class="ph"><div class="bar">${dawnLine(ph)}</div><div class="lab">${nm}<span>${tm}</span></div></div>`).join("")}</div>
     <div class="load">${[[0, "Link clicked"], [.08, "Request sent"], [.3, "First bytes"], [.58, "Parsing"], [.84, "Images"], [1, "Loaded"]].map(([pr, l]) => `<figure><div class="bar">${dawnLine(13 / 24, pr)}</div><figcaption>${l}</figcaption></figure>`).join("")}</div><p class="cap">Lines on this page are drawn 4 times taller than in the window so the colours can be compared. Loading row shown at 13:00.</p>`,
    [["Trigger", "Clock (checked every 15 minutes), page load progress"], ["Moves", "translateX of the colour strip; scaleX while loading"], ["Time", "220 ms per progress step"], ["Idle cost", "None: a static 2 px layer"], ["Reduced motion", "Line jumps to each progress value"]])}

  ${sigSec(3, "Space light", "Each space has a light of its own: the chrome takes a 7% wash of its colour (6% in dark). Switching spaces is a page turn: the wash crossfades, the highlight glides, the tab list and the page slide 12 to 16 px in the direction you moved.",
    `<div class="sfs">${spaceFrames.map(([t, h]) => `<figure>${h}<figcaption>${t} ms</figcaption></figure>`).join("")}</div>`,
    [["Trigger", "Space switch (click, Alt+1 to 0, Ctrl+Alt+Left or Right, swipe)"], ["Moves", "Opacity of the wash layer; translateX of highlight, list and page"], ["Time", "360 ms; old content out in 100 ms"], ["Idle cost", "None"], ["Reduced motion", "Wash and content swap at once"]])}

  ${sigSec(4, "A clean page", "When the page has loaded and uBlock Origin blocked something, the outline shield turns into the Dawn shield and the count rises 3 px into place. It happens once per load, and then it is still. The one bright thing in the address field is the proof that the promise held.",
    strip([0, 40, 80, 140, 220, 320], shieldF, 2.8),
    [["Trigger", "Load complete with a count above 0"], ["Moves", "Opacity and scale of the shield; opacity and translateY of the number"], ["Time", "220 ms"], ["Idle cost", "None"], ["Reduced motion", "Final state, no settle"]])}

  ${sigSec(5, "Resting tabs breathe out", "When a tab rests to free memory, it does not just go grey. The favicon shrinks a little, the title dims, and a moon arrives from just above. You can see at a glance which tabs are asleep, and waking one reverses it.",
    strip([0, 60, 120, 180, 260, 360], restF, 1.5, 3),
    [["Trigger", "Tab discarded (Gecko TabBrowserDiscarded)"], ["Moves", "Scale and opacity of favicon, opacity of title, moon"], ["Time", "360 ms"], ["Idle cost", "None"], ["Reduced motion", "Resting look at once"]])}

  <h2>Not chosen</h2>
  <table><tr><th style="width:30%">Idea</th><th>Why not</th></tr>
   <tr><td>The Dawn line carrying the space colour too</td><td>One element, one meaning. Time of day and progress already share it; the space has the wash.</td></tr>
   <tr><td>An ambient gradient behind the window</td><td>Idle compositor work in a browser sold as light, and the exact look we ban.</td></tr>
   <tr><td>A counting-up number in the shield</td><td>Twenty frames of motion for one fact. The count lands once.</td></tr>
   <tr><td>Sounds</td><td>Cut in the plan. Nobody wants their browser to make noise in a lecture hall.</td></tr></table>
  <p class="cap">First run (about 6 seconds) is designed on its own page with the feature set. Frames on this page are computed from the curves in <code>tokens.css</code>.</p>
  </div>`,
}));
console.log("desktop pages written");
