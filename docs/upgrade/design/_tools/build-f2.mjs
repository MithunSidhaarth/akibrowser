// Feature pages: Command bar, Private mode. Sample content throughout; labelled as such on the page.
import { ic, SPACES, tabRow, write, col, grid, duo, reco, cost, honesty, needs, decided, hand, table } from "./fx.mjs";
import { cleanShield } from "./build-desktop.mjs";

const idea = (sig, ref, states) => `<h2>Signature idea and craft notes</h2><div class="reco"><p><b>Signature:</b> ${sig}</p><p><b>Craft reference:</b> ${ref}</p><p><b>States:</b> ${states}</p></div>`;
const dot = (c) => `<i class="sd" style="--c:${c}"></i>`;
const C = Object.fromEntries(SPACES.map(([n, , c]) => [n, c]));

/* ====================== COMMAND BAR ====================== */
const field = (txt, ph = "Search or enter address") => `<div class="cf">${ic("search", 14)}<span class="${txt ? "typed" : "ph"}">${txt || ph}</span>${txt ? `<span class="caret"></span>` : ""}</div>`;
const r = (ico, title, sub = "", right = "", on = false, sp = "") => `<div class="cr${on ? " on" : ""}" role="option" aria-selected="${on}"><span class="ci">${ic(ico, 16)}</span><span class="cm"><b>${title}</b>${sub ? `<i>${sub}</i>` : ""}</span>${sp ? `<span class="cs">${dot(C[sp])}${sp}</span>` : ""}${right ? `<span class="ck">${right}</span>` : ""}</div>`;
const lst = (rows) => `<div class="cl" role="listbox" aria-label="Suggestions">${rows.join("")}</div>`;
const head = (t) => `<div class="ch">${t}</div>`;

const today = () => `${field("git")}${lst([r("search", "git", "Search the web", "", true), r("search", "github", "Search the web"), r("search", "git rebase interactive", "Search the web"), r("globe", "github.com/MithunSidhaarth", "Visit", "")])}`;
const safe = () => `${field("git")}${lst([head("Open tabs"), r("globe", "Sprint board", "github.com/aki/board", "Switch to tab", true, "Work"), r("globe", "Pull request 14", "github.com/aki/pull/14", "Switch to tab", false, "Work"), head("From history"), r("globe", "Git book", "git-scm.com/book"), head("Search"), r("search", "git", "Search the web")])}`;
const dist = (t) => `${field("git")}<div class="chips" role="group" aria-label="Where to look"><span class="chip on">${dot(C.Work)}Work</span><span class="chip">All spaces</span><span class="chip">History</span></div>${lst([r("globe", "Sprint board", "github.com/aki/board", "Switch to tab", true, "Work"), r("globe", "Pull request 14", "github.com/aki/pull/14", "Switch to tab", false, "Work"), r("globe", "Git book", "git-scm.com/book", "", false, "Home"), r("search", "git", "Search the web")])}<div class="hint">Tab: next scope. Alt+Enter: open in a new tab.</div>`;
const bold = () => `<div class="pal"><div class="cf">${ic("search", 14)}<span class="typed">new</span><span class="caret"></span></div>${lst([head("Commands"), r("plus", "New tab", "", "Ctrl+T", true), r("private", "New private window", "", "Ctrl+Shift+P"), r("plus", "New space", "", "")])}</div>`;

const stEmpty = () => `${field("")}${lst([head("Open in Work"), r("globe", "Sprint board", "github.com/aki/board", "Switch to tab", false, "Work"), r("globe", "Pull request 14", "github.com/aki/pull/14", "Switch to tab", false, "Work"), r("globe", "Build log", "ci.example.org/runs/412", "Switch to tab", false, "Work")])}<div class="hint">Type to search tabs, history and the web.</div>`;
const stErr = () => `${field("git")}${lst([head("Open tabs"), r("globe", "Sprint board", "github.com/aki/board", "Switch to tab", true, "Work"), head("From history"), r("globe", "Git book", "git-scm.com/book")])}<div class="warn2">${ic("shield-alert", 14)}<span>No connection. Showing open tabs and history only.</span></div>`;

const CB_CSS = `.cf{display:flex;align-items:center;gap:var(--s-3);height:40px;padding:0 var(--s-4);border-radius:var(--r-md);background:var(--surface-2);font-size:var(--t-sm);color:var(--text-muted)} .cf .typed{color:var(--text)} .caret{width:1.5px;height:16px;background:var(--text);margin-left:-6px}
.cl{margin-top:var(--s-2);display:grid;gap:2px} .cr{display:flex;align-items:center;gap:var(--s-3);min-height:44px;padding:var(--s-2) var(--s-3);border-radius:var(--r-md);font-size:var(--t-sm)} .cr.on{background:var(--surface-2);box-shadow:inset 2px 0 0 var(--text)} .ci{color:var(--text-muted);display:grid;flex:none} .cm{flex:1;min-width:0;display:grid} .cm b{font-weight:var(--w-regular);white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .cm i{font-style:normal;font-size:var(--t-xs);color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs{display:inline-flex;align-items:center;gap:var(--s-2);font-size:var(--t-xs);color:var(--text-muted)} .sd{width:6px;height:6px;border-radius:50%;background:var(--c);display:inline-block} .ck{font-size:var(--t-xs);color:var(--text-muted);white-space:nowrap}
.ch{padding:var(--s-3) var(--s-3) var(--s-1);font-size:var(--t-xs);color:var(--text-muted);font-weight:var(--w-medium)} .hint{margin-top:var(--s-2);padding:0 var(--s-3);font-size:var(--t-xs);color:var(--text-muted)}
.chips{display:flex;gap:var(--s-2);margin:var(--s-3) 0 var(--s-1)} .chip{display:inline-flex;align-items:center;gap:var(--s-2);height:28px;padding:0 var(--s-3);border-radius:var(--r-pill);border:1px solid var(--border);font-size:var(--t-xs);color:var(--text-muted)} .chip.on{background:var(--surface-2);color:var(--text);border-color:var(--border-strong)}
.warn2{display:flex;gap:var(--s-3);align-items:center;margin-top:var(--s-3);padding:var(--s-3) var(--s-4);border-radius:var(--r-md);border:1px solid var(--border-strong);font-size:var(--t-xs);color:var(--text)}
.pal{padding:var(--s-3);border-radius:var(--r-lg);background:var(--surface);box-shadow:var(--shadow-2)} .st3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-4);margin-top:var(--s-3)} .st3 .vt{margin-bottom:var(--s-2)}`;

write("commandbar.html", decided("Command bar", `<h1>Command bar</h1>
  <p class="lede">The address field is where people spend their day. It should find an open tab as fast as a website, and it should know which space you are in.</p>
  <p>Type &ldquo;git&rdquo; in each. Names, pages and tabs are sample content.</p>
  ${grid([
    col("Today", "One flat list", "Search suggestions first, history second. An open tab is easy to miss because it looks like any other result.", duo(today)),
    col("Safe", "Open tabs first", "Open tabs lead, tagged with their space and a Switch to tab hint, then history, then search. Uses Firefox's own switch-to-tab; no new engine.", duo(safe)),
    col("Distinctive", "Scoped to your space", "Safe, plus three scope chips: this space, all spaces, history. Tab cycles them. Results from other spaces carry their dot. Recommended.", duo(dist), true),
    col("Bold", "A command palette", "A centred palette for actions (New space, New private window). Powerful and familiar, but it needs a key that is not Ctrl+K, and every command needs a real action behind it.", duo(bold)),
  ])}
  ${idea("scope follows the space. The field starts in the space you are in, so typing &ldquo;git&rdquo; finds your Work tabs first and never buries them under Home. Switching to a tab in another space changes the window tint as it switches, so you see where you went. No other browser scopes its address bar by workspace.",
    "Arc's Command bar for putting open tabs on top; Linear for keyboard-first lists with one quiet selection bar. Changed: no separate palette to learn, it is the address field you already use, and the selection bar is a 2 px ink edge, not a coloured block.",
    "full (typing), empty (focused, nothing typed) and error (no connection) below, each in light and dark.")}
  <h2>The three states</h2>
  <div class="st3">
   <div><div class="vt"><b>Full</b></div>${duo(dist)}</div>
   <div><div class="vt"><b>Empty</b></div>${duo(stEmpty)}</div>
   <div><div class="vt"><b>Error: no connection</b></div>${duo(stErr)}</div>
  </div>
  ${reco(`<p><b>Distinctive: Open tabs first, scoped to the space.</b> It is the Safe layout with one extra row of chips. If the CEO wants the smallest step, approve Safe and keep chips for later; both use the same result rows.</p>
   <p><b>Do not build the palette (Bold) yet.</b> Firefox already has quick actions in the address field; start there and see which commands people use before adding a second surface.</p>`, "approve Distinctive, or Safe as the smaller step.")}
  ${honesty(["Results are the user's real tabs and history. The names here are layout samples.", "Search suggestions are sent to the default search engine only if the user has turned them on. The panel does not claim otherwise.", "Only commands that exist are listed. Shortcuts shown (Ctrl+T, Ctrl+Shift+P) are the real ones.", "No &ldquo;AI&rdquo; rows. Plan decision P: extractive features are not called AI."])}
  ${cost([["Paint", "A list of rows. Chips are three static pills."], ["Motion", "Selection bar moves by opacity 80 ms. Dropdown opens by opacity and 4 px translate, 140 ms. None under reduced motion."], ["Idle", "None. Suggestions are computed on typing, as today."]])}
  ${hand([
    ["Field", "The urlbar as is. Height 40 px, radius <code>--aki-r-md</code>, <code>--aki-surface-2</code>."],
    ["Rows", "Min height 44 px, 16 px glyph, title 14 px, URL 12 px <code>--aki-text-muted</code>. Selected: <code>--aki-surface-2</code> plus <code>inset 2px 0 0 var(--aki-text)</code>. Right side: space dot and name, or the action hint."],
    ["Order", "Open tabs in the current space, open tabs in other spaces (when the scope is All spaces), history, then the search row. Section headings 12 px medium."],
    ["Chips", "<code>role=group</code> inside the popup; Tab cycles scope; the chosen scope is kept for the session, reset on a new window. Default: this space."],
    ["First run", "With fewer than 5 history entries and no other open tabs the chips are hidden, and the list is the search row plus whatever history exists. Scope only narrows tab and history results; it never hides the search row."],
    ["Keys", "Ctrl+L (exists). Down and Up move, Enter opens, Alt+Enter new tab. Do not bind Ctrl+K: Firefox uses it for the search bar."],
    ["Accessibility", "<code>role=combobox</code> on the field, <code>listbox</code> on the list, <code>option</code> per row with <code>aria-selected</code>; the result count is announced politely. Space name is in the row's name, not only the dot."],
    ["Errors", "&ldquo;No connection. Showing open tabs and history only.&rdquo; One line, no icon colour change beyond the existing warning glyph."],
    ["Prefs", "<code>aki.urlbar.scope</code> (string: space | all | history, default space)."],
  ])}
  ${needs(["Ordering open tabs by space inside the urlbar provider.", "That scope chips can sit in the urlbar popup without breaking its focus handling.", "Switch to tab across spaces with the space-light switch running at the same time."])}`, CB_CSS));

/* ====================== PRIVATE MODE ====================== */
const pside = (inner, t = "private") => `<div class="side"><div class="urlbar"><button class="ib" aria-label="Site information">${ic("lock", 14)}</button><span class="host"><b>example.org</b>/article</span><span class="pv">${ic("private", 14)}Private</span></div>${inner}</div>`;
const ptabs = `<div class="tabs">${tabRow(["Recipe notes", "globe", "on"])}${tabRow(["Train timetable", "globe"])}</div>`;
const prvLine = `<div class="pline"></div>`;
const ptoday = () => pside(`<div class="tabs">${tabRow(["Recipe notes", "globe", "on"])}${tabRow(["Train timetable", "globe"])}</div>`);
const crop = (inner, t) => `<div class="crop" data-theme="${t}">${inner}</div>`;
const pbanner = `<div class="pbn"><b>Private tabs</b><span>Aki does not save history, cookies or form entries from private tabs. Downloads and bookmarks you make are kept. Your network and the sites you visit can still see what you do.</span></div>`;
const pEmpty = `<div class="pe">${ic("private", 20)}<b>Nothing here is saved</b><span>Close the window and this session is forgotten.</span></div>`;
const pErr = `<div class="warn2">${ic("shield-alert", 14)}<span>uBlock Origin is on, but not in private tabs.</span><b class="lnk">Allow</b></div>`;

const PRV_CSS = CB_CSS + `.pv{display:inline-flex;align-items:center;gap:var(--s-2);height:24px;padding:0 var(--s-3) 0 var(--s-2);margin-left:auto;border-radius:var(--r-pill);background:var(--surface);color:var(--accent-text-violet);font-size:var(--t-xs);font-weight:var(--w-medium);white-space:nowrap;flex:none} .urlbar .host{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .pline{height:2px;border-radius:var(--r-pill);background:linear-gradient(90deg,var(--dawn-violet),var(--dawn-cyan));margin:0 0 var(--s-3);opacity:.9} .pbn{margin-top:var(--s-3);padding:var(--s-4);border-radius:var(--r-md);background:var(--surface);font-size:var(--t-xs);color:var(--text-muted);display:grid;gap:var(--s-2)} .pbn b{color:var(--text);font-weight:var(--w-medium)}
.pe{display:grid;justify-items:center;gap:var(--s-2);padding:var(--s-6) var(--s-4);text-align:center;font-size:var(--t-xs);color:var(--text-muted)} .pe b{color:var(--text);font-size:var(--t-sm);font-weight:var(--w-medium)} .lnk{color:var(--accent-text-violet);font-weight:var(--w-medium);margin-left:auto} .ink{background:var(--bg)}`;
const pv4 = (fn) => crop(fn(), "private");
write("private.html", decided("Private mode", `<h1>Private mode</h1>
  <p class="lede">A private window has to be recognisable at a glance and has to be honest about what it does and does not hide.</p>
  <p>Aki's private theme is one palette (ink with a violet accent), so there is no light and dark pair; Today is drawn on a light window for comparison. Content is sample.</p>
  ${grid([
    col("Today", "A mask icon", "Zen and Firefox mark private windows with a small mask in the toolbar. It is easy to miss, and the window looks the same as a normal one.", crop(ptoday().replace(/<span class="pv">.*?<\/span>/, `<button class="ib" aria-label="Private window">${ic("private", 14)}</button>`), "light")),
    col("Safe", "Ink chrome", "The chrome turns to ink. The window is clearly different at any size, with no extra element.", pv4(() => pside(ptabs))),
    col("Distinctive", "Night line", "Ink chrome, a Private pill in the address field, and the Dawn line runs violet into sky instead of coral. The brand stays, in night colours. Recommended.", pv4(() => prvLine + pside(ptabs)), true),
    col("Bold", "Ink and a banner", "Distinctive plus an explanation banner on every new private tab. Honest, but it repeats on every tab and gets ignored.", pv4(() => prvLine + pside(ptabs) + pbanner)),
  ])}
  ${idea("the night line. The Dawn gradient is the brand, so a private window keeps it but changes the hour: violet into sky, the colours of the night end of the day. It is the same line used for page loading, so the change is felt on every load. No other browser keeps its brand mark in private mode; they replace it with a grey or purple mask.",
    "Apple Safari's dark private tab bar for how a mode can change the whole chrome; Things for one clear accent. Changed: the accent keeps the brand rather than becoming a generic purple.",
    "full, empty (a new private tab), and error (uBlock Origin not allowed in private tabs), below.")}
  <h2>Layout rules</h2>
  <p>Checked at sidebar widths 220, 280 and 360 px and at 100, 125 and 150% text size: no overlap or clipping in any of the 9 combinations (<code>shots/layout-private-*</code>).</p>
  ${table(["Rule", "Value"], [
    ["Night line", "A 2 px line at the very top of the window content area, full width of the sidebar, above the address field and above everything else. It sits <code>--aki-s-3</code> (8 px) above the address field and never overlaps a tab, the field, or the banner. It is not inside the tab list and does not scroll with it."],
    ["Address field", "Height 36 px, padding <code>0 --aki-s-2 0 --aki-s-3</code>. Order: lock, host (takes the free space, truncates with an ellipsis, never wraps), Private pill (never shrinks, never wraps), shield. The host gives way first."],
    ["Pill", "24 px tall, never wraps. At 150% text size the label stays on one line; if the field is narrower than lock plus pill plus 6 characters of host, the pill drops its label and keeps the mask glyph, which has the accessible name &ldquo;Private window&rdquo;."],
    ["Tabs", "Tab list begins <code>--aki-s-4</code> (12 px) below the field. Rows 36 px minimum, titles truncate with an ellipsis."],
    ["Banner", "Sits under the tab list, <code>--aki-s-3</code> gap, padding <code>--aki-s-4</code>, radius <code>--aki-r-md</code>, full sidebar width minus the inset. Text wraps (it is body copy, not a label) and the banner grows; the tabs never move up. Dismiss button 32 px, in the banner's top right, never over the text."],
    ["Width", "Minimum 220 px, default 280 px, maximum 360 px. Same as the normal sidebar."],
    ["Text size", "Sizes are tokens; nothing is fixed in height. Banner and error lines wrap; labels truncate."],
  ], ["22%", "78%"])}
  <h2>The three states</h2>
  <div class="st3">
   <div><div class="vt"><b>Full</b></div>${pv4(() => prvLine + pside(ptabs))}</div>
   <div><div class="vt"><b>Empty: new private tab</b></div>${pv4(() => prvLine + pside("") + pEmpty)}</div>
   <div><div class="vt"><b>Error: blocker not in private tabs</b></div>${pv4(() => prvLine + pside(ptabs) + pErr)}</div>
  </div>
  ${reco(`<p><b>Distinctive: the night line.</b> It costs a colour change and one pill. Keep the banner (Bold) for first use only, shown once per profile, so it informs without nagging.</p>
   <p><b>Ghost spaces are cut.</b> A &ldquo;private space&rdquo; inside a normal window would suggest isolation Gecko does not give.</p>`, "approve Distinctive, with the banner on first use only.")}
  ${honesty(["Words come from <code>strings-rc1.md</code> section 7: &ldquo;Aki does not save history, cookies or form entries from private tabs. Downloads and bookmarks you make are kept. Your network and the sites you visit can still see what you do.&rdquo; Nothing says private tabs are anonymous.", "The uBlock Origin line only shows when it really is off in private tabs (the user's policy or permission). Verify on a build.", "Tracking protection stays on in private windows, and the panel says so."])}
  ${cost([["Paint", "One colour set (tokens, <code>[aki-theme=private]</code>), one pill, one gradient line."], ["Motion", "None added. The loading line already exists."], ["Idle", "None."]])}
  ${hand([
    ["Entry", "Ctrl+Shift+P and Menu, New private window. The window opens with the night line and, once per profile, the banner. Closing it needs no confirmation."],
    ["Theme", "<code>:root[aki-theme=\"private\"]</code> from <code>tokens-chrome.css</code>. Applied to private windows only; never user-selectable."],
    ["Pill", "24 px tall, <code>--aki-r-pill</code>, mask glyph 14 px, label &ldquo;Private&rdquo;, in the address field after the host. Name: &ldquo;Private window&rdquo;."],
    ["Night line", "Replaces the coral stop with violet: <code>linear-gradient(90deg, var(--aki-dawn-violet), var(--aki-dawn-cyan))</code>. Same 2 px line, same loading behaviour, off under reduced motion."],
    ["Banner", "Once per profile on the first private tab: pref <code>aki.private.intro-seen</code>. Dismissible, focus on Close."],
    ["Contrast", "All text pairs are in <code>contrast.md</code> for the private set; the pill text is 4.5:1 or better."],
    ["Accessibility", "The window title begins &ldquo;Private&rdquo; so a screen reader says it on focus. The pill is not the only cue."],
  ])}
  ${needs(["Private theme applied to a private window's sidebar, address field and tab strip.", "The night line replacing the loading line in private windows.", "The uBlock Origin private-tabs state detection."])}`, PRV_CSS));
console.log("f2 pages written");
