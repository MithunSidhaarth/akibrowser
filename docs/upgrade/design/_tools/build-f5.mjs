// Release-wide pages: before/after hero, user-flow review, micro-interactions (live CSS demos).
import { ic, write, decided, table, list, SPACES, tabRow } from "./fx.mjs";
import { windowHTML, DOTS_CSS, SIG_CSS, ADP_CSS } from "./build-desktop.mjs";
import { hToday, hDist, sToday, sDist, phone, AND_CSS } from "./build-f4.mjs";

/* ====================== HERO: before and after ====================== */
const W = 640, H = 400;
const win = (o) => windowHTML({ w: W, h: H, ...o });
const pair = (a, b, la, lb, na, nb) => `<div class="ba"><div><div class="lb"><b>${la}</b><span>${na}</span></div>${a}</div><div><div class="lb new"><b>${lb}</b><span>${nb}</span></div>${b}</div></div>`;
const ph = (t, f) => phone(t, f());
const HERO_CSS = DOTS_CSS + ADP_CSS + SIG_CSS + AND_CSS + `.ba{display:grid;grid-template-columns:repeat(2,${W}px);gap:var(--s-6);justify-content:center;margin:var(--s-5) 0} .ba>div{min-width:0} .ba.m{grid-template-columns:repeat(2,280px);gap:var(--s-7)} .ba.m2{grid-template-columns:repeat(4,280px);gap:var(--s-5)}
.lb{display:flex;align-items:baseline;gap:var(--s-3);margin-bottom:var(--s-3)} .lb b{font-weight:var(--w-medium)} .lb span{font-size:var(--t-xs);color:var(--text-muted)} .lb.new b{background:var(--accent-fill);color:var(--on-accent-fill);padding:2px var(--s-3);border-radius:var(--r-pill);font-size:var(--t-xs)}
.wide{overflow-x:auto} .gains{margin-top:var(--s-4)} .chg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-5);margin:var(--s-4) 0}`;

write("hero.html", decided("Today and after", `<h1>Aki today and Aki after</h1>
  <p class="lede">The same screens at the same sizes: what the main branch draws now, and what the design release draws.</p>
  <p class="note"><b>How to read this.</b> There is no build of the current browser to photograph, so the Today side is drawn from the main branch's CSS and Android code (Zen layout, Mac-style dots, icon-only space switcher, 50% resting tabs with a memory estimate, five home styles). It is a redrawing, not a screenshot, and on desktop it is only partly faithful: the Today window redraws the old window controls and the missing tint, but its switcher, shield and tab rows reuse the new components, so those differences are in the table below, not in the picture. The Android Today phones are closer to the code. Everything on the After side is a mockup that nothing has built yet.</p>
  <h2>Desktop, light</h2>
  <div class="wide">${pair(win({ controls: "today", hotUrl: false }), win({ sig: true, phase: .3, activeSpace: "Work" }), "Today", "After", "Mac dots, flat chrome (switcher, shield and tabs not redrawn)", "Dawn dots, space light, Dawn line, clean-page shield")}</div>
  <h2>Desktop, dark</h2>
  <div class="wide">${pair(win({ controls: "today", hotUrl: false, theme: "dark" }), win({ sig: true, phase: .78, activeSpace: "Home", theme: "dark" }), "Today", "After", "Flat dark, no space identity", "Home space light, evening Dawn line")}</div>
  <h2>Android, home</h2>
  <div class="wide"><div class="ba m2"><div><div class="lb"><b>Today</b><span>Dock, fixed shortcuts</span></div>${ph("light", hToday)}</div><div><div class="lb new"><b>After</b><span>Resume, spaces, Dawn horizon</span></div>${ph("light", hDist)}</div><div><div class="lb"><b>Today</b><span>Dark</span></div>${ph("dark", hToday)}</div><div><div class="lb new"><b>After</b><span>Dark</span></div>${ph("dark", hDist)}</div></div></div>
  <h2>Android, tab switcher</h2>
  <div class="wide"><div class="ba m2"><div><div class="lb"><b>Today</b><span>Flat grid</span></div>${ph("light", sToday)}</div><div><div class="lb new"><b>After</b><span>Grouped by space</span></div>${ph("light", sDist)}</div><div><div class="lb"><b>Today</b><span>Dark</span></div>${ph("dark", sToday)}</div><div><div class="lb new"><b>After</b><span>Dark</span></div>${ph("dark", sDist)}</div></div></div>
  <h2>What changed, at a glance</h2>
  ${table(["Area", "Today", "After", "Why it matters"], [
    ["Window controls", "Mac-style dots in grey, Windows layout unchanged", "Dawn dots, real maximise control, Snap Layouts kept", "The first thing every screenshot shows."],
    ["Spaces", "Three icons at the foot, nothing changes on switch", "A row of three with names, and the window takes a 7% tint of the space", "Job, Work and Home feel like different rooms."],
    ["Ad blocking", "uBlock Origin's own button and badge", "A shield in the address field, five honest states, a first-block hint", "The headline promise gets a home, and a fault never looks like a choice."],
    ["Resting tabs", "50% dim and a made-up megabyte figure", "Moon, breathe-out, no numbers", "Honest, calmer and reversible."],
    ["Command bar", "One flat list", "Open tabs first, scoped to the space", "Finding a tab beats finding a website."],
    ["Private", "Small mask icon", "Ink chrome and the night line", "Unmistakable, and still Aki."],
    ["Start page", "Single new-tab page", "Four themes, the Dawn horizon on Quiet", "A new tab feels lit, not blank."],
    ["Android home", "Five styles, hard-coded third-party shortcuts", "One home with Resume and spaces", "Answers where you were before where to go."],
    ["Android switcher", "Flat grid, placeholder previews", "Grouped by space, private kept apart", "Uses Aki's own idea."],
  ], ["16%", "26%", "30%", "28%"])}`, HERO_CSS));

/* ====================== FLOW REVIEW ====================== */
const J = (n, name, rows) => `<h2>${n}. ${name}</h2>${table(["Step", "Friction or gap found", "Change in the mockups", "Still open"], rows, ["20%", "30%", "30%", "20%"])}`;
write("flow.html", decided("User flow review", `<h1>User flow review</h1>
  <p class="lede">One person, one afternoon: install, first run, first tab, first search, first block, first space, first private window. Each step was walked through the mockups looking for friction, dead ends, missing states and moments that feel like any other browser.</p>
  <p class="note">This is a walkthrough of the designs, not user testing. Nothing here has been seen by a real new user.</p>
  ${J(1, "Install", [
    ["Run the installer", "The installer is Mozilla's prebuilt stub. Its first screen and icon are not Aki's yet.", "Installer artwork is in the icon package (watermark, tile logos).", "Wrapper icon swap is unverified on CI. Needs a build."],
    ["First launch", "Between double-click and first page there is a blank window while the profile is created.", "The launch mark (1.1 s, skippable) fills that moment with the brand.", "Needs a build to time it on a cold start."],
  ])}
  ${J(2, "First run", [
    ["Welcome, ad blocking", "Four questions before any page. A person in a hurry has no way out.", "<b>Skip setup</b> link on every step, applying defaults. Yes is preselected. Back from step 2.", "None."],
    ["Import", "Failed or empty import could look like a dead end.", "Empty (&ldquo;No other browser was found&rdquo;) and error (&ldquo;Nothing was changed&rdquo;) states drawn, each with a way forward.", "<b>Not in v1.2, follow-up:</b> the import error state and the &ldquo;Open Settings&rdquo; button. Firefox&rsquo;s migration wizard gives no result hook. In v1.2 the empty state shows its sentence and Continue only."],
    ["Android", "Android has no designed first run.", "Decided: stays out. Android has its own system setup, and Home's empty state does the rest.", "None."],
  ])}
  ${J(3, "First tab", [
    ["New tab on a fresh profile", "A start page with no sites could look empty.", "The empty state says what will happen (&ldquo;Sites you visit appear here.&rdquo;) and the Dawn horizon lights the top. No fake counts: the tracker figure is absent until there is one.", "None."],
    ["Pick a theme", "Four themes is a choice nobody asked for at this moment.", "Quiet is the default; themes live in Settings only.", "None."],
  ])}
  ${J(4, "First search", [
    ["Type in the address field", "Scope chips on a new profile would narrow to nothing.", "With fewer than 5 history entries and no other tabs the chips are hidden; the search row and history always show.", "Needs a build."],
    ["No connection", "Search would just fail.", "Error state: &ldquo;No connection. Showing open tabs and history only.&rdquo;", "None."],
  ])}
  ${J(5, "First block", [
    ["The shield fills", "Nothing tells a new user what the shield or its number means.", "<b>First-block hint</b>: one line under the shield, once per profile, dismisses on any click, key or after 8 s.", "Needs a build to read uBlock Origin's count."],
    ["Count unreadable", "A wrong or zero count would break trust.", "The number is hidden, never estimated; the panel still says what is known.", "None."],
  ])}
  ${J(6, "First space", [
    ["Job, Work, Home appear", "They look preset, and there is no visible way to rename or add.", "<b>Manage</b> spec: right-click a space for Rename, Colour and glyph, Delete; New space in a More menu from four spaces. Empty space state says what belongs there.", "Needs a build to confirm the context menu on the new switcher."],
    ["Switch space", "Nothing marks the move.", "Highlight glides 360 ms and the window tint crossfades with it; Alt+1 to 0 documented.", "None."],
  ])}
  ${J(7, "First private window", [
    ["Open it", "A private window looked like a normal one with a small mask.", "Ink chrome, Private pill, night line. Entry paths (Ctrl+Shift+P, menu) are in the spec.", "None."],
    ["Read what it does", "A banner on every tab gets ignored.", "Banner once per profile, in plain words that say what private does not hide.", "None."],
    ["uBlock Origin in private", "It may be off in private tabs and the user would not know.", "Error state with an Allow link, shown only when true.", "Needs a build to detect."],
  ])}
  <h2>Moments that felt like any other browser</h2>
  ${list(["The first-run questions: fixed by one idea per card and the Dawn line as progress.", "The empty new tab: fixed by the horizon, but only on Quiet. The other three themes stay flat on purpose.", "The tab switcher on Android: a flat grid is every browser's. Grouping by space is Aki's.", "The download, permission and error dialogs are still Firefox's. They are not in this release; they are the next place to look."])}`, ""));

/* ====================== MICRO-INTERACTIONS ====================== */
const MI_CSS = `.demo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-5);margin:var(--s-4) 0} .dm{padding:var(--s-5);border-radius:var(--r-lg);background:var(--bg);border:1px solid var(--border);display:grid;gap:var(--s-3);align-content:start} .dm h3{font:var(--w-medium) var(--t-md)/var(--lh-ui) var(--font-ui);margin:0} .dm p{font-size:var(--t-xs);margin:0;color:var(--text-muted)}
.vh{position:absolute;opacity:0;pointer-events:none}
.mb{position:relative;display:inline-grid;place-items:center;height:36px;padding:0 var(--s-5);border-radius:var(--r-md);border:1px solid var(--border-strong);font-size:var(--t-sm);color:var(--text);background:var(--surface);cursor:default;transition:transform var(--dur-instant) var(--ease-out);justify-self:start} .mb::after{content:"";position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;transition:opacity var(--dur-fast) var(--ease-out)} .mb:hover::after{opacity:.07} .mb:active{transform:scale(.97)} .mb:focus-visible,.vh:focus-visible+label{outline:2px solid var(--text);outline-offset:2px}
.mr{position:relative;display:flex;align-items:center;gap:var(--s-3);height:36px;padding:0 var(--s-3);border-radius:var(--r-md);font-size:var(--t-sm);transition:transform var(--dur-fast) var(--ease-out),opacity var(--dur-fast) var(--ease-in)} .mr::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--text);opacity:0;transition:opacity var(--dur-fast) var(--ease-out)} .mr:hover::before{opacity:.06} .mr span,.mr .ic{position:relative} .mr .x{margin-left:auto;display:grid;place-items:center;width:24px;height:24px;opacity:0;transition:opacity var(--dur-fast) var(--ease-out);color:var(--text-muted)} .mr:hover .x,.vh:focus-visible~.mr .x{opacity:1}
#c1:checked~.mr{opacity:0;transform:translateX(-8px);visibility:hidden;transition:transform var(--dur-fast) var(--ease-in),opacity var(--dur-fast) var(--ease-in),visibility 0s linear var(--dur-fast)}
.sp3{position:relative;display:grid;grid-template-columns:repeat(3,1fr);height:44px} .sp3 .hl{position:absolute;left:0;top:0;width:33.333%;height:100%;border-radius:var(--r-md);background:var(--surface-2);transition:transform var(--dur-slow) var(--ease-out)} .sp3 label{position:relative;display:grid;place-items:center;font-size:var(--t-xs);color:var(--text-muted)} #s2:checked~.sp3 .hl{transform:translateX(100%)} #s3:checked~.sp3 .hl{transform:translateX(200%)} #s1:checked~.sp3 label:nth-of-type(1),#s2:checked~.sp3 label:nth-of-type(2),#s3:checked~.sp3 label:nth-of-type(3){color:var(--text)}
.shl{display:inline-flex;align-items:center;gap:var(--s-2);height:28px;padding:0 var(--s-3);border-radius:var(--r-md);background:var(--surface-2);font-size:var(--t-xs);justify-self:start} .shl .g{position:relative;display:grid;width:14px;height:14px} .shl .g svg{grid-area:1/1} .shl .g .f{opacity:0;transform:scale(.8);transition:opacity var(--dur-base) var(--ease-out),transform var(--dur-base) var(--ease-out)} .shl .n{display:inline-block;min-width:1ch;opacity:.0;transform:translateY(4px);transition:opacity var(--dur-fast) var(--ease-out),transform var(--dur-fast) var(--ease-out)} #b1:checked~.shl .f{opacity:1;transform:none} #b1:checked~.shl .n{opacity:1;transform:none}
.dm label.t{justify-self:start;font-size:var(--t-xs);color:var(--accent-text-violet);cursor:default;padding:var(--s-2) 0}`;
const mshield = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/></svg>`;
const mfill = `<svg viewBox="0 0 24 24" width="14" height="14" fill="var(--dawn-pink)" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/></svg>`;
write("interactions.html", decided("Micro-interactions", `<h1>Micro-interactions</h1>
  <p class="lede">Every small response has one duration from the token scale (80, 140, 220, 360 ms), one easing, and moves only <code>transform</code> and <code>opacity</code>. Below, the real CSS running live: hover, press, focus, close, switch, shield.</p>
  <p class="note">These demos use the same tokens the build will use. They respect the system's reduced-motion setting (tokens.css collapses every duration to near zero), which you can test in your OS settings.</p>
  <div class="demo">
   <div class="dm"><h3>Hover and press</h3><p>Hover tint 140 ms (an overlay's opacity, not the background). Press scales to 97% in 80 ms.</p><span class="mb" tabindex="0">Pause on this site</span><p>Focus with Tab: a 2 px ring, instant (a focus ring is never animated).</p></div>
   <div class="dm"><h3>Tab row and close</h3><p>Hover tint 140 ms and the close button fades in. Closing slides the row 8 px and fades it out in 140 ms (ease-in, faster than opening).</p><input class="vh" type="checkbox" id="c1"><div class="mr"><span class="ic">${ic("globe", 16)}</span><span>Pull request 14</span><label class="x" for="c1" aria-label="Close Pull request 14">${ic("close", 14)}</label></div><div class="mr"><span class="ic">${ic("globe", 16)}</span><span>Build log</span><span class="x">${ic("close", 14)}</span></div><label class="t" for="c1">Close or bring back the first row</label></div>
   <div class="dm"><h3>Space switch</h3><p>The highlight glides in 360 ms with the standard ease-out. The window tint crossfades alongside.</p><input class="vh" type="radio" name="sp" id="s1" checked><input class="vh" type="radio" name="sp" id="s2"><input class="vh" type="radio" name="sp" id="s3"><div class="sp3" role="radiogroup" aria-label="Spaces"><span class="hl"></span><label for="s1">Job</label><label for="s2">Work</label><label for="s3">Home</label></div></div>
   <div class="dm"><h3>Shield change</h3><p>The fill settles in 220 ms (opacity and a 0.8 to 1 scale); the count rises 4 px in 140 ms.</p><input class="vh" type="checkbox" id="b1"><span class="shl"><span class="g">${mshield}<span class="f">${mfill}</span></span><span class="n">18</span></span><label class="t" for="b1">Block something</label></div>
  </div>
  <h2>The motion table</h2>
  ${table(["Moment", "Duration (token)", "Easing", "Moves", "Notes"], [
    ["Hover (button, row, tab)", "140 ms (<code>--aki-dur-fast</code>)", "ease-out", "Overlay opacity", "Never animates background-color."],
    ["Press", "80 ms (<code>--aki-dur-instant</code>)", "ease-out", "Scale to 0.97", "Release returns in 80 ms."],
    ["Focus ring", "0 ms", "none", "None", "Instant on purpose. A delayed ring is an accessibility bug."],
    ["Selection bar (lists)", "80 ms", "ease-out", "Opacity", "Command bar, menus."],
    ["Tab open", "220 ms (<code>--aki-dur-base</code>)", "ease-out", "Row opacity and 4 px translateY", "The list below shifts at once; height is never animated."],
    ["Tab close", "140 ms", "ease-in", "Row opacity and 8 px translateX", "Faster than opening, so closing never feels slow."],
    ["Panel or menu in", "140 ms", "ease-out", "Opacity and 4 px translateY", "Out: 80 ms."],
    ["Space switch", "360 ms (<code>--aki-dur-slow</code>)", "ease-out", "Highlight translateX; tint layer opacity", "List swaps with a 220 ms crossfade."],
    ["Shield change", "220 ms fill, 140 ms count", "ease-out", "Opacity and scale", "Once per page load; no loop."],
    ["Resting tab", "360 ms", "ease-out", "Opacity and a 0.86 icon scale", "Waking reverses it in 220 ms."],
    ["Note or toast", "220 ms in, 140 ms out", "ease-out, ease-in", "Opacity and translateY", "Stays 6 s; hover pauses it."],
    ["Android home to switcher", "220 ms", "ease-out", "Tile scale and opacity", "None if the system has animations off."],
    ["Launch mark (one-off)", "1.1 s total, skippable", "ease-out", "Stroke draw, line scale", "The only motion above 360 ms. Off under reduced motion."],
  ], ["20%", "20%", "12%", "24%", "24%"])}
  <h2>Rules</h2>
  ${list(["Only transform and opacity animate. Size, position, filter and colour never do.", "Nothing runs while idle: no loops except the loading line while a page loads, and the playing bars while media plays (decorative, stopped when paused).", "All durations come from the four tokens. A fifth value needs a reason written here.", "Reduced motion: every duration collapses and the end state shows at once. In JavaScript, motion goes through the single helper <code>AkiMotion.reduced()</code>.", "If a motion feels slow, it is too long: drop one token, never lengthen."])}
  ${table(["Check", "Result"], [["Longest interaction motion", "360 ms (space switch)"], ["Shortest", "0 ms (focus ring), 80 ms (press)"], ["Anything not compositor-only", "None in this table. The old shield count in an earlier page said 240 ms, which is not a token; it is now 220 ms."]], ["30%", "70%"])}`, MI_CSS));
console.log("f5 pages written");
