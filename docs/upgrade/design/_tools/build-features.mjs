// Writes features/*.html and the index. Run build-start.mjs and shoot-start.mjs first (they make the start theme pages and PNGs).
import fs from "node:fs"; import path from "node:path";
import { windowHTML, SIG_CSS, DOTS_CSS } from "./build-desktop.mjs";
import { opt, shot, ext, specCols, table, list, fpage } from "./features-lib.mjs";
const out = path.resolve(import.meta.dirname, "../features"); fs.mkdirSync(out, { recursive: true });
const write = (f, s) => fs.writeFileSync(path.join(out, f), s);

/* ================= Start page ================= */
const THEME_ALT = { quiet: "Quiet", launchpad: "Launchpad", columns: "Columns", ledger: "Ledger", workbench: "Workbench" };
const set = (id) => { const n = THEME_ALT[id]; return `<div class="g2">${shot(`start-${id}-d-light`, "Light, 1440 by 900", `${n} start page, light, desktop`)}${shot(`start-${id}-d-dark`, "Dark, 1440 by 900", `${n} start page, dark, desktop`)}</div>
  <div class="g3">${shot(`start-${id}-d-empty`, "New profile, nothing to show yet", `${n} start page, empty state, desktop`)}${shot(`start-${id}-p-light`, "Phone, light", `${n} start page, phone, light`)}${shot(`start-${id}-p-dark`, "Phone, dark", `${n} start page, phone, dark`)}${shot(`start-${id}-p-empty`, "Phone, empty", `${n} start page, phone, empty state`)}</div>`; };
// A start page is what a new tab shows, so the window says so: empty address field, "New tab" selected.
const newTab = (html) => html.replace('<span class="host"><b>github.com</b>/MithunSidhaarth/akibrowser</span>', '<span class="host">Search or enter address</span>').replace(">Sprint board</span>", ">New tab</span>");
const inSitu = (theme) => newTab(windowHTML({ theme, sig: true, phase: theme === "dark" ? .78 : .3, hotUrl: false, count: 0, panel: `<iframe title="Quiet start page" src="start/quiet.html?theme=${theme}" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--surface);z-index:1"></iframe>`, pageDark: theme === "dark", activeSpace: "Work" }));

write("start.html", fpage({
  title: "Feature: Start page", css: DOTS_CSS + SIG_CSS,
  body: `<h1>Start page</h1>
  <p class="lede">The page people see most. It should be useful in a second, true in every line, and quiet enough that the window around it, not the page, is what makes a screenshot look like Aki.</p>
  <p>Research D cut eighteen themes to five and asked for light and dark, real data only and honest empty states. These are those five, drawn as real pages (<code>features/start/&lt;id&gt;.html</code>; add <code>?theme=dark</code> or <code>?empty=1</code>). <b>Every name, tab and count in the renders is sample content, there to test the layout.</b> The empty states show what a new profile really sees.</p>

  ${opt("0", "Today", "replace", "Future spatial is the default now: a large clock in a window that already has an OS clock, panes that tilt toward the pointer, sample spaces, and an &ldquo;eight minutes left&rdquo; line that is invented. Eighteen themes ship. We keep five.",
    `<div class="g2">${ext("../../research/shots/future-spatial-desktop.png", "Today's default (future spatial)", "Today's default start page, future spatial")}${ext("../../research/shots/launchpad-desktop.png", "Today's Launchpad: dark only, glossy tiles, a green glow dot", "Today's Launchpad start page")}</div>`)}

  ${opt("1", "Quiet", "safe, recommended default", "The wordmark, one search field, up to eight quick tabs and one status line. A new profile loses only the tiles, so day one looks like day one hundred. Nothing moves.",
    set("quiet") + specCols([
      ["Shows, and from where", ["Search uses the default engine, never Google unless the user chose it.", "Quick tabs are the user's own. They fill from top sites in Places only once there is history; no vendor defaults.", "The status line is the 7-day tracker count from the tracking database. Hidden when it is zero or unreadable."]],
      ["Empty and edge", ["No quick tabs: one sentence and &ldquo;Add quick tab&rdquo;.", "No trackers yet: &ldquo;Ad blocking is on&rdquo; alone.", "Phone: four tiles across, long names end in an ellipsis, 48 px targets."]],
      ["Cost", ["No network requests. No filters, no blur.", "Hover tint only; nothing animates.", "Letter tiles until the site icon loads from the local icon store."]]]))}

  ${opt("2", "Launchpad", "power user, Settings", "Search that takes commands, quick tabs on keys 1 to 9, your spaces, and a focus timer. For people who live on the keyboard. Flat tiles replace the glossy ones, the green glow dot is gone, and light and dark are both drawn.",
    set("launchpad") + specCols([
      ["Shows, and from where", ["Quick tabs: the user's own. Every number shown opens its tab.", "Spaces: names and tab counts from the bridge. A click switches.", "Focus: 15, 25 or 50 minutes. Other spaces rest while it runs."]],
      ["Empty and edge", ["No quick tabs: one sentence that also says keys 1 to 9 will open them.", "Spaces and Focus are real even on a new profile, so they stay.", "Phone: tiles three across, spaces and focus stack below."]],
      ["Cost", ["No network requests, no filters.", "A one-second tick only while a focus timer is running; it stops with the timer.", "Hover tint only."]]]))}

  ${opt("3", "Columns", "distinctive", "Every space as a column of its own tabs, each tinted with that space's colour at 7% (6% in dark): the same space light as the window. It is the only start page that shows what Aki is for. The column header is the one click target and switches to that space.",
    set("columns") + specCols([
      ["Shows, and from where", ["Space names, colours and tab counts from the bridge.", "Open tabs per space. Resting tabs show a moon, a playing tab shows three bars.", "Muted text on the tints measures 6.75 to 7.29:1 across all three spaces, light and dark."]],
      ["Empty and edge", ["Each column says what will appear: &ldquo;Tabs you open in this space show here.&rdquo;", "Without a bridge (Settings preview, website) one explanatory panel replaces the columns. Counts are never invented.", "Phone: columns stack, current space marked by a stronger edge."]],
      ["Cost", ["Tints are static colour mixes, so nothing repaints.", "No network requests, no filters.", "Hover tint only."]]]))}

  ${opt("4", "Ledger", "editorial", "A list-first page: today's date, your five most recent tabs with where they live and how long ago, your spaces, and the sites you use often. It reads like a notebook, not a dashboard.",
    set("ledger") + specCols([
      ["Shows, and from where", ["Date from the system clock.", "Pick up: open tabs, newest first, with space and age. Keys 1 to 5 jump to the tab.", "&ldquo;1 tab is resting&rdquo; is a count. No memory figure: per-tab memory cannot be measured yet (plan decision O)."]],
      ["Empty and edge", ["&ldquo;Nothing to pick up yet. Tabs you open will show here, newest first.&rdquo;", "The tracker line, the resting line and the Often row, with its heading, all hide until they have something true to say.", "Phone: one column, tracker line hidden."]],
      ["Cost", ["No network requests, no filters.", "Hover tint only.", "The longest page of the five, so it scrolls on a phone."]]]))}

  ${opt("5", "Workbench", "bold", "The page is a command palette. Favorites, recent tabs and three commands in one list; typing filters all of it, and no match falls back to a web search. It is the only start page that looks like a dialog, which is the point: for people who open a tab to go somewhere, the page is already ready.",
    set("workbench") + specCols([
      ["Shows, and from where", ["Favorites: the user's quick tabs.", "Recent tabs from the bridge, with a moon on resting ones.", "Commands: <code>/space</code>, <code>/rest</code>, <code>/focus</code>, each with a handler today. A localhost row appears only if the opt-in port probe found one."]],
      ["Empty and edge", ["&ldquo;No favorites yet. Add a quick tab and it shows here.&rdquo; and &ldquo;No other tabs open.&rdquo;", "Footer hints are limited to keys the page binds: arrows, Enter, Esc. Digits are not hinted because the field has focus.", "Phone: the palette fills the width, the footer hides."]],
      ["Cost", ["No network requests.", "One shadow, on the panel. No blur.", "Row highlight in 80 ms."]]]))}

  <h2>In the window</h2>
  <p>Quiet inside the real window, light and dark. The page stays plain. The dots, the Dawn line along the top of the page and the space light around it carry the identity.</p>
  <div class="win-wrap">${inSitu("light")}${inSitu("dark")}</div>

  <h2>Recommendation</h2>
  <div class="reco">
   <p><b>Default: Quiet.</b> A new profile has no history, and Quiet is the one layout that is complete without any. It never shows an empty grid, and it asks for nothing, which is the first impression a calm browser should make.</p>
   <p><b>All five stay in Settings, Appearance, Start page,</b> each with a live preview. There is no automatic switching; a page that changes layout by itself is a surprise.</p>
   <p><b>Identity lives in the window, not the page.</b> Dots, Dawn line, space light. That is why the default can be this plain.</p>
   <p><b>Open question: two search boxes.</b> In the window above, the page's search field and the address field say the same thing. Recommended: the page's field hands focus to the address field, so there is one search box to maintain and one place suggestions come from. Needs a build to confirm that Gecko's new tab can hand off this way.</p>
   <p><b>If the CEO wants a richer first screen, Launchpad is the one.</b> It holds up empty as well, because spaces and focus are real from the first minute.</p>
  </div>

<h2>Signature idea and craft notes</h2>
  <div class="reco"><p><b>Signature:</b> the Dawn horizon. A 2 px line of the Dawn gradient sits on the top edge of the page and a soft glow rises from it, tinted by the hour (coral by day, violet at night). It is the only gradient on the page, and it makes a new tab feel lit rather than blank. Quiet carries it in the mockups; the other three keep the page flat.</p><p><b>Craft reference:</b> Things for the restraint (one idea, no cards); Apple's lock screen for light that follows time. Changed: no clock or greeting, because the browser already has a clock and the never-list bans the hero.</p><p><b>States checked:</b> full (sample sites), empty (no history: only the search field and the shield line), light and dark. There is no error state: with no network the page is the same page, offline.</p></div>
  <h2>Final: four themes</h2>
  <p><b>Quiet (default), Launchpad, Columns and Workbench ship. Ledger is cut.</b> Ledger and Workbench both answer &ldquo;show me my work as a list&rdquo;, and Workbench does it with more reach (search, shortcuts, spaces). Dropping Ledger leaves four pages that each answer a different question: nothing (Quiet), my sites (Launchpad), my spaces (Columns), my work (Workbench). Each has light, dark, an honest empty state and a phone size; the Settings picker shows four thumbnails. Theme ids: <code>quiet</code>, <code>launchpad</code>, <code>columns</code>, <code>workbench</code>. A user who had chosen <code>ledger</code> falls back to <code>quiet</code>.</p>
  <h2>Harbour: cut</h2>
  <p>Harbour led with the active space's name at 56 px and a Continue button. That job is now done twice: by Columns, where spaces are the page, and by the window's own space light. A 56 px name over the page is also a &ldquo;Good evening&rdquo; hero in new clothes, which the never-list bans. One theme fewer is one thumbnail, one translation and one test fewer.</p>

  <h2>Cost</h2>
  ${table(["Theme", "Network", "Effects", "Motion", "Reads on open"], [
    ["Quiet", "None", "None", "Hover tint", "Search engine, quick tabs, tracker count"],
    ["Launchpad", "None", "None", "Hover tint; a one-second tick only while a focus timer runs", "Quick tabs, spaces"],
    ["Columns", "None", "Static tints", "Hover tint", "Spaces, open tabs"],
    ["Ledger", "None", "None", "Hover tint", "Open tabs, spaces, top sites, tracker count"],
    ["Workbench", "None", "One shadow on the panel", "Row highlight, 80 ms", "Quick tabs, open tabs"]], ["14%", "10%", "20%", "30%", "26%"])}
  <p class="cap">These are design budgets, not measurements. To check on a build: the page paints its final layout in one pass, so nothing shifts when data arrives.</p>

  <h2>Rules every theme follows</h2>
  ${list(["Follow the system theme. <code>?theme=</code> is only the preview switch.", "No <code>backdrop-filter</code>, no infinite animation, no network request from the page itself.", "Every number, name and key hint is real. A module with nothing to say hides, or says so in one sentence.", "Gradients never sit under text. The Dawn line belongs to the window, so the page does not draw its own.", "Phone targets are at least 44 px. Reduced motion removes the hover transitions.", "Muted text on the new Columns tints: 6.75 to 7.29:1. Every other pair is already in <code>contrast.md</code>."])}

  <h2>Needs a build to verify</h2>
  ${list(["Real site icons through the local icon store in place of the letter tiles.", "The bridge: tabs, spaces, top sites and the tracker count. Until then the pages are sample content.", "The Settings live preview and thumbnails. Thumbnails must be regenerated from these renders.", "The focus timer resting other spaces, and the Workbench web-search fallback."])}

  <h2>For developers</h2>
  <p>Theme ids are <code>quiet</code>, <code>launchpad</code>, <code>columns</code>, <code>ledger</code>, <code>workbench</code>. &ldquo;Columns&rdquo; replaces the name &ldquo;Spaces&rdquo; so the page is not confused with the feature. Layout, spacing and colour come from <code>tokens.css</code>; the five source pages are the reference, not production code.</p>`,
}));

/* ================= Index ================= */
const PAGES = [
  ["start", "Start page", "Final four: Quiet, Launchpad, Columns, Workbench (Ledger cut), with empty states and phone sizes.", true],
  ["spaces", "Spaces", "The switcher, space light and how a space is created.", false],
  ["resting", "Resting tabs", "What a tab looks like when it sleeps, and the batch note.", false],
  ["adblock", "Ad blocking", "The urlbar shield, the panel and the Settings page.", false],
  ["command", "Command bar", "Ctrl+K: find an open tab before opening a new one.", false],
  ["first-run", "First run and launch", "The first six seconds, and the launch mark.", false],
  ["private", "Private mode", "What changes, what must not.", false],
  ["media", "Media", "The tab waveform, and the pill when media plays.", false],
  ["android", "Android home and tab switcher", "Two home styles and the switcher.", false],
];
write("index.html", fpage({
  title: "Aki feature pages",
  body: `<h1>Feature pages</h1>
  <p class="lede">One page per feature, in the same format as the window controls: what it is today, a safe option, a distinctive one and a bold one, in light and dark, with a recommendation, its cost and where honesty is at stake.</p>
  <p>These are for the CEO to choose from. Nothing here is built. Anything that depends on Gecko is marked &ldquo;needs a build to verify&rdquo;.</p>
  ${table(["Page", "What it decides", "Status"], PAGES.map(([f, t, d, ok]) => [ok ? `<a href="${f}.html"><b>${t}</b></a>` : `<b>${t}</b>`, d, ok ? "Ready for review" : "To come"]), ["28%", "56%", "16%"])}
  <h2>Already decided</h2>
  <p><a href="../desktop/window-controls.html">Window controls</a> (Dawn dots by default, Windows style in Settings). <a href="../desktop/signature.html">Signature details</a>. The design index will link everything when it is built.</p>`,
}));
console.log("feature pages written");
