// Feature page: Android home screen and tab switcher. Phone mockups at 1 dp = 1 px, 280 x 560.
import { ic, SPACES, write, col, grid, reco, cost, honesty, needs, decided, hand } from "./fx.mjs";

const idea = (sig, ref, states) => `<h2>Signature idea and craft notes</h2><div class="reco"><p><b>Signature:</b> ${sig}</p><p><b>Craft reference:</b> ${ref}</p><p><b>States:</b> ${states}</p></div>`;
const C = Object.fromEntries(SPACES.map(([n, , c]) => [n, c]));
const dot = (c) => `<i class="sd" style="--c:${c}"></i>`;
const phone = (t, inner, tint = "") => `<div class="phone" data-theme="${t}" style="${tint}"><div class="sbar"><span>9:41</span><span></span></div>${inner}<div class="gest"></div></div>`;
const both = (fn, tint) => ["light", "dark"].map(t => phone(t, fn(t), tint ? `background:color-mix(in srgb,var(--bg) ${t === "light" ? 93 : 94}%,${tint} ${t === "light" ? 7 : 6}%)` : "")).join("");
const bar = (n = 3) => `<div class="abar"><span class="pill">${ic("lock", 14)}<b>Search or enter address</b></span><span class="tb" aria-label="${n} open tabs">${n}</span><span class="mn" aria-label="Menu">${ic("menu", 20)}</span></div>`;
const search = `<div class="srch">${ic("search", 16)}<span>Search or enter address</span></div>`;
const tile = (l, n) => `<div class="tl"><span class="lt">${l}</span><span>${n}</span></div>`;
const shorts = (items) => `<div class="tg">${items.map(([l, n]) => tile(l, n)).join("")}</div>`;
const SITES = [["G", "GitHub"], ["M", "MDN"], ["P", "Python"], ["W", "Wikipedia"], ["O", "OSM"], ["H", "Hacker News"], ["a", "arXiv"], ["S", "Stack"]];
const shield = `<div class="tp">${ic("shield", 14)}<span>Tracking protection is on</span></div>`;
const resume = (off = false) => `<div class="res"><span class="rt">Continue where you left off</span><b>Sprint board</b><span>github.com/aki/board${off ? " · offline" : ""}</span>${off ? `<div class="rn">${ic("shield-alert", 14)}<span>No connection. This page may not load.</span></div>` : ""}</div>`;
const chips = `<div class="sps">${SPACES.map(([n, , c]) => `<span>${dot(c)}${n}</span>`).join("")}</div>`;
const horizon = `<div class="hz"></div>`;

const hToday = () => `<div class="body"><div class="fill"></div>${shorts(SITES)}${search.replace('class="srch"', 'class="srch dock"')}</div>${bar()}`;
const hSafe = () => `<div class="body c">${search}<p class="mt">Sites you visit appear here.</p></div>${bar()}`;
const hDist = () => `<div class="body">${horizon}${search}${resume()}${chips}${shorts(SITES.slice(0, 4))}${shield}</div>${bar()}`;
const hBold = () => `<div class="body"><div class="hd">Spaces</div>${SPACES.map(([n, i, c], k) => `<div class="sc" style="--c:${c}"><span class="si">${ic(i, 20)}</span><span><b>${n}</b><i>${[3, 5, 2][k]} tabs</i></span><span class="ar">${ic("chevron", 14)}</span></div>`).join("")}</div>${bar()}`;
const hEmpty = () => `<div class="body">${horizon}${search}<p class="mt">Sites you visit appear here. Open a few and they stay one tap away.</p>${chips}${shield}</div>${bar(0)}`;
const hErr = () => `<div class="body">${horizon}${search}${resume(true)}${chips}${shield}</div>${bar()}`;

const th = (title, site, space, prev = true, on = false) => `<div class="th${on ? " on" : ""}"><div class="tv">${prev ? `<i></i><i style="width:60%"></i><i class="blk"></i>` : `<span class="np">Preview unavailable</span>`}</div><div class="tt"><span class="fv">${ic("globe", 12)}</span><b>${title}</b><span class="x" aria-label="Close ${title}">${ic("close", 14)}</span></div></div>`;
const tabsHead = (mode) => `<div class="tsh"><span class="seg2"><b class="${mode === "n" ? "on" : ""}">Tabs</b><b class="${mode === "p" ? "on" : ""}">Private</b></span><span class="nt">${ic("plus", 20)}</span></div>`;
const group = (name, n, items) => `<div class="gh">${dot(C[name])}<b>${name}</b><span>${n} ${n === 1 ? "tab" : "tabs"}</span></div><div class="gg">${items}</div>`;
const sToday = () => `${tabsHead("n")}<div class="gg flat">${th("Sprint board", "", "", true, true)}${th("Pull request 14", "", "")}${th("Build log", "", "")}${th("Inbox", "", "")}</div>`;
const sDist = () => `${tabsHead("n")}<div class="scr">${group("Work", 3, th("Sprint board", "", "", true, true) + th("Pull request 14", "", "") + th("Build log", "", ""))}${group("Home", 2, th("Recipes", "", "") + th("Train timetable", "", ""))}</div>`;
const sList = () => `${tabsHead("n")}<div class="lst">${["Sprint board", "Pull request 14", "Build log", "Inbox", "Recipes"].map((n, i) => `<div class="li${i === 0 ? " on" : ""}"><span class="fv">${ic("globe", 14)}</span><span class="lt2"><b>${n}</b><i>example.org</i></span><span class="x">${ic("close", 14)}</span></div>`).join("")}</div>`;
const sEmpty = () => `${tabsHead("n")}<div class="emp"><b>No open tabs</b><span>Tabs you open appear here, grouped by space.</span><span class="btnp">New tab</span></div>`;
const sErr = () => `${tabsHead("n")}<div class="scr">${group("Work", 2, th("Sprint board", "", "", true, true) + th("Build log", "", "", false))}</div><div class="rn pad">${ic("shield-alert", 14)}<span>Could not draw a preview of Build log. The tab is still open.</span></div>`;
const sBold = () => `<div class="tsh"><span class="seg2"><b class="on">Work</b><b>Job</b><b>Home</b></span><span class="nt">${ic("plus", 20)}</span></div><div class="scr"><div class="gg">${th("Sprint board", "", "", true, true) + th("Pull request 14", "", "") + th("Build log", "", "") + th("Inbox", "", "")}</div></div>`;
const sPriv = () => `${tabsHead("p")}<div class="scr"><div class="gh"><i class="sd" style="--c:var(--dawn-violet)"></i><b>Private</b><span>1 tab</span></div><div class="gg">${th("Recipe notes", "", "", true, true)}</div><p class="mt c2">Private tabs are forgotten when you close them.</p></div>`;

const AND_CSS = `.vg .vc{min-width:0} .phones{display:grid;gap:var(--s-3);justify-items:center;margin-top:var(--s-3)} .ph3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-4);margin-top:var(--s-3)} .ph3 .phones{margin-top:var(--s-2)} .ph3 .vt{margin-bottom:var(--s-1)}
.phone{width:280px;height:560px;border-radius:30px;border:1px solid var(--border-strong);background:var(--bg);color:var(--text);position:relative;overflow:hidden;display:flex;flex-direction:column;font:var(--w-regular) var(--t-sm)/var(--lh-ui) var(--font-ui);box-shadow:var(--shadow-1)}
.sbar{display:flex;justify-content:space-between;padding:10px 22px 4px;font-size:12px;color:var(--text-muted)} .gest{position:absolute;bottom:6px;left:50%;width:96px;height:4px;margin-left:-48px;border-radius:4px;background:var(--text);opacity:.35}
.body{flex:1;padding:var(--s-4) var(--s-4) 0;display:flex;flex-direction:column;gap:var(--s-4);position:relative;overflow:hidden} .body.c{justify-content:center} .fill{flex:1;order:5} .hz{position:absolute;left:0;right:0;top:0;height:200px;pointer-events:none;background:radial-gradient(ellipse 70% 100% at 50% 0,color-mix(in srgb,var(--dawn-coral) 14%,transparent),color-mix(in srgb,var(--dawn-pink) 6%,transparent) 48%,transparent 74%)} .hz::after{content:"";position:absolute;left:25%;right:25%;top:0;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--dawn-coral),var(--dawn-pink),var(--dawn-violet),transparent)} .body>*{position:relative}
.srch{display:flex;align-items:center;gap:var(--s-3);height:48px;padding:0 var(--s-4);border-radius:var(--r-pill);background:var(--surface-2);color:var(--text-muted);font-size:var(--t-sm)} .srch.dock{order:6;margin-bottom:var(--s-3)}
.tg{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s-3) var(--s-2)} .tl{display:grid;justify-items:center;gap:6px;font-size:12px;color:var(--text-muted);min-height:48px} .tl .lt{display:grid;place-items:center;width:48px;height:48px;border-radius:var(--r-md);background:var(--surface-2);color:var(--text-muted);font-size:var(--t-lg);font-weight:var(--w-medium)}
.res{display:grid;gap:2px;padding:var(--s-4);border-radius:var(--r-lg);background:var(--surface);box-shadow:var(--shadow-1)} .res .rt{font-size:12px;color:var(--text-muted)} .res b{font-weight:var(--w-medium);font-size:var(--t-md)} .res span:last-of-type{font-size:12px;color:var(--text-muted)}
.sps{display:flex;gap:var(--s-2)} .sps span{display:inline-flex;align-items:center;gap:var(--s-2);height:36px;padding:0 var(--s-3);border-radius:var(--r-pill);border:1px solid var(--border);font-size:var(--t-sm)} .sd{width:6px;height:6px;border-radius:50%;background:var(--c);display:inline-block;flex:none}
.tp{display:flex;align-items:center;gap:var(--s-2);font-size:12px;color:var(--text-muted);margin-top:auto;padding-bottom:var(--s-4)} .mt{font-size:var(--t-sm);color:var(--text-muted);text-align:center;margin:0} .mt.c2{margin-top:var(--s-4);font-size:12px}
.rn{display:flex;gap:var(--s-2);align-items:center;margin-top:var(--s-2);padding:var(--s-3);border-radius:var(--r-md);border:1px solid var(--border-strong);font-size:12px;color:var(--text)} .rn.pad{margin:var(--s-3) var(--s-4)}
.abar{display:flex;align-items:center;gap:var(--s-2);height:64px;padding:0 var(--s-3);border-top:1px solid var(--border);background:var(--surface);margin-bottom:18px} .abar .pill{flex:1;display:flex;align-items:center;gap:var(--s-2);height:44px;padding:0 var(--s-4);border-radius:var(--r-pill);background:var(--surface-2);font-size:var(--t-sm);color:var(--text-muted)} .abar .pill b{font-weight:var(--w-regular);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0} .abar .tb,.abar .mn{display:grid;place-items:center;width:48px;height:48px;color:var(--text)} .abar .tb{font-size:var(--t-sm);font-weight:var(--w-medium)} .abar .tb::before{content:"";position:absolute;width:24px;height:24px;border-radius:6px;border:1.5px solid var(--text)} .abar .tb{position:relative}
.hd{font:var(--w-medium) var(--t-xl)/1.2 var(--font-ui);margin-top:var(--s-3)} .sc{display:flex;align-items:center;gap:var(--s-4);height:88px;padding:0 var(--s-4);border-radius:var(--r-lg);background:var(--surface);box-shadow:var(--shadow-1);position:relative} .sc::before{content:"";position:absolute;left:0;top:18px;bottom:18px;width:3px;border-radius:3px;background:var(--c)} .sc .si{display:grid;place-items:center;width:40px;height:40px;border-radius:var(--r-md);background:var(--surface-2)} .sc span:nth-child(2){display:grid;flex:1} .sc b{font-weight:var(--w-medium);font-size:var(--t-md)} .sc i{font-style:normal;font-size:12px;color:var(--text-muted)} .sc .ar{color:var(--text-muted)}
.tsh{display:flex;align-items:center;justify-content:space-between;padding:var(--s-3) var(--s-4)} .seg2{display:inline-flex;padding:3px;border-radius:var(--r-pill);background:var(--surface-2)} .seg2 b{display:grid;place-items:center;height:36px;padding:0 var(--s-4);border-radius:var(--r-pill);font-size:var(--t-sm);font-weight:var(--w-regular);color:var(--text-muted)} .seg2 b.on{background:var(--bg);color:var(--text);box-shadow:var(--shadow-1)} .nt{display:grid;place-items:center;width:48px;height:48px}
.scr{flex:1;overflow:hidden;padding:0 var(--s-4)} .gh{display:flex;align-items:center;gap:var(--s-2);height:36px;font-size:var(--t-sm)} .gh b{font-weight:var(--w-medium)} .gh span{margin-left:auto;font-size:12px;color:var(--text-muted)} .gg{display:grid;grid-template-columns:1fr 1fr;gap:var(--s-3);margin-bottom:var(--s-3)} .gg.flat{padding:0 var(--s-4)}
.th{border-radius:var(--r-md);background:var(--surface);overflow:hidden;box-shadow:var(--shadow-1)} .th.on{outline:2px solid var(--text);outline-offset:-2px} .tv{height:104px;padding:var(--s-3);display:grid;gap:6px;align-content:start;background:var(--surface-2)} .tv i{display:block;height:6px;border-radius:3px;background:var(--border-strong);width:80%} .tv i.blk{height:36px;width:100%;margin-top:6px;border-radius:var(--r-sm);background:var(--border)} .np{align-self:center;justify-self:center;font-size:12px;color:var(--text-muted)} .tv:has(.np){place-items:center;display:grid} .tt{display:flex;align-items:center;gap:var(--s-2);height:40px;padding-left:var(--s-3);font-size:12px} .tt b{font-weight:var(--w-regular);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .x{display:grid;place-items:center;width:40px;height:40px;color:var(--text-muted)} .fv{color:var(--text-muted);display:grid}
.lst{padding:0 var(--s-3)} .li{display:flex;align-items:center;gap:var(--s-3);height:56px;padding:0 var(--s-2) 0 var(--s-3);border-radius:var(--r-md)} .li.on{background:var(--surface-2)} .lt2{display:grid;flex:1;min-width:0} .lt2 b{font-weight:var(--w-regular);font-size:var(--t-sm)} .lt2 i{font-style:normal;font-size:12px;color:var(--text-muted)}
.emp{flex:1;display:grid;place-content:center;justify-items:center;gap:var(--s-2);text-align:center;padding:0 var(--s-6);font-size:var(--t-sm);color:var(--text-muted)} .emp b{color:var(--text);font-weight:var(--w-medium);font-size:var(--t-md)} .btnp{margin-top:var(--s-3);display:grid;place-items:center;height:48px;padding:0 var(--s-6);border-radius:var(--r-pill);background:var(--accent-fill);color:var(--on-accent-fill);font-weight:var(--w-medium)}
.sw{display:grid;gap:var(--s-3);justify-items:center}`;

const P = (fn, tint) => `<div class="phones">${both(fn, tint)}</div>`;
write("android.html", decided("Android home and tab switcher", `<h1>Android: home screen and tab switcher</h1>
  <p class="lede">On a phone, the home screen is a launchpad and the tab switcher is a map of everything open. Both are used with one thumb, so every target is 48 dp and nothing important sits at the top.</p>
  <p>Drawn at 1 dp = 1 px, 280 x 560, light and dark. Sites, tabs and counts are sample content. Today's Home has five styles; this proposes one.</p>
  <h2>Home screen</h2>
  ${grid([
    col("Today", "Dock, fixed shortcuts", "Search at the bottom and a grid of shortcuts that are hard-coded third-party sites, not the user's. Five home styles exist; most people never see four of them.", P(hToday)),
    col("Safe", "Lite", "Just a search field and the user's own most visited sites. Nothing until they have visited something.", P(hSafe)),
    col("Distinctive", "Today, with Resume", "One home. The Dawn horizon at the top, search, a Resume card for the last tab, your spaces as chips, and your sites. Recommended.", P(hDist), true),
    col("Bold", "Spaces first", "Home is a list of your spaces with tab counts. Strong for people who live in spaces, empty for everyone else.", P(hBold)),
  ])}
  ${idea("the Dawn horizon and Resume. The same horizon as the desktop new tab lights the top of Home, and one card puts the last tab one tap away. Home answers &ldquo;where was I?&rdquo; before &ldquo;where to?&rdquo;. No other mobile browser leads with where you were.",
    "Things for one calm list with no chrome; Apple Safari's start page for restraint. Changed: no suggestions feed, no news, no sponsored tiles, and no counts of anything blocked, because Android can only read tracking-protection events and Home should not claim more.",
    "full (Distinctive above), empty (a fresh install) and error (offline), below.")}
  <h3 class="sub">Home: three states</h3>
  <div class="ph3">
   <div><div class="vt"><b>Full</b></div>${P(hDist)}</div>
   <div><div class="vt"><b>Empty: fresh install</b></div>${P(hEmpty)}</div>
   <div><div class="vt"><b>Error: offline</b></div>${P(hErr)}</div>
  </div>
  <h2>Tab switcher</h2>
  ${grid([
    col("Today", "A flat grid", "Two columns of tiles in one list. Previews are placeholders today. A private tab is just another tile.", P(sToday)),
    col("Safe", "A list", "Rows with favicon, title and site. Fast to scan, loses the thumbnail that helps people recognise a page.", P(sList)),
    col("Distinctive", "Grouped by space", "Tiles are grouped under their space, with its dot. Private is one switch away, in its own view, never mixed in. Recommended.", P(sDist), true),
    col("Bold", "Spaces as pages", "Swipe sideways between spaces, one grid per page. Elegant with three spaces, slow with six.", P(sBold)),
  ])}
  <h3 class="sub">Tab switcher: three states</h3>
  <div class="ph3">
   <div><div class="vt"><b>Full</b></div>${P(sDist)}</div>
   <div><div class="vt"><b>Empty: no tabs</b></div>${P(sEmpty)}</div>
   <div><div class="vt"><b>Error: preview failed</b></div>${P(sErr)}</div>
  </div>
  ${reco(`<p><b>Distinctive for both: Home with Resume, and a switcher grouped by space.</b> They replace five home styles with one, and they use spaces, which are Aki's idea, instead of generic tiles.</p>
   <p><b>Remove the fixed third-party shortcuts.</b> Home shows only the user's own sites. That is both more honest and less work than keeping a default list current.</p>`, "approve Distinctive for Home and for the switcher, and the removal of the fixed shortcuts.")}
  ${honesty(["Home shows no &ldquo;N blocked&rdquo; figure. On Android the only readable count is Gecko's tracking protection, and Home does not need a number to say it is on.", "Resume shows a real tab. If there is none, the card is absent, never a placeholder.", "Previews are real page captures, or the words &ldquo;Preview unavailable&rdquo;. The grey blocks drawn here stand in for captures.", "Private tabs are separate and say what they do: &ldquo;Private tabs are forgotten when you close them.&rdquo;"])}
  ${cost([["Paint", "Home: one gradient glow (static), one card, a handful of tiles. Switcher: thumbnails are captured once and cached, as today."], ["Motion", "Home to switcher: tiles scale from the page, 220 ms, transform and opacity. None when the user has turned animations off."], ["Idle", "None. The Dawn horizon is static."]])}
  ${hand([
    ["Targets", "Every tappable element is at least 48 x 48 dp: search 48 dp tall, shortcut tile 48 dp glyph with a 72 dp-wide target, bar buttons 48 dp, close button 40 dp inside a 48 dp row end."],
    ["Home layout", "Top to bottom: horizon, search, Resume (if a tab exists), spaces chips (if more than one space), shortcuts (up to 8, the user's most visited; none until any exist), tracking-protection line. Bottom bar as in the browser."],
    ["Horizon", "A 200 dp radial gradient from the top edge (coral 14%, pink 6%, to transparent at 74%) and a 2 dp Dawn line over the middle 50% of the width. Static. Light and dark use the same values."],
    ["Resume", "The most recently active non-private tab: title, host, and an offline note when the device is offline. Tap opens it. Not shown in a private session."],
    ["Spaces chips", "36 dp tall, space dot, name. Tap opens the switcher scrolled to that space."],
    ["Switcher", "Segmented control Tabs and Private (36 dp). Tabs groups tiles by space under a 36 dp header with the dot, name and count. A 2-column grid, tile 104 dp preview plus a 40 dp title row. Selected tile has a 2 dp ink outline."],
    ["Strings", "&ldquo;Continue where you left off&rdquo;, &ldquo;Sites you visit appear here.&rdquo;, &ldquo;No open tabs&rdquo;, &ldquo;Tabs you open appear here, grouped by space.&rdquo;, &ldquo;Preview unavailable&rdquo;, &ldquo;Tracking protection is on&rdquo;, &ldquo;No connection. This page may not load.&rdquo;. Final text goes into the Android strings file."],
    ["Accessibility", "Tiles are buttons with the page title; close buttons are named &ldquo;Close {title}&rdquo;; the tab count button reads &ldquo;{n} open tabs&rdquo;. Groups are headings. TalkBack order follows the layout."],
    ["Code", "Replace the five home styles in <code>Home.kt</code> with one; the switcher grouping lives in <code>Tabs.kt</code>. Remove the hard-coded default shortcut list."],
  ])}
  ${needs(["Reading the last active tab for Resume without a delay on cold start.", "Thumbnail capture for every tab, including background ones.", "Grouping by space where tabs have no space (older sessions go to the first space).", "48 dp targets and TalkBack order on a real device."])}`, AND_CSS));
console.log("f4 page written");
export { hToday, hDist, sToday, sDist, phone, AND_CSS };
