#!/usr/bin/env node
// tara-layout-matrix.mjs — arithmetic layout-fit gate for Tara's auto-fit work.
//
// WHY: Dev 2's auto-fit must keep every layout usable across a matrix of screen
// sizes and Windows display scales, WITHOUT anyone taking a screenshot (the built
// app is a D3D flip-swapchain — PrintWindow returns black, and CopyFromScreen is
// banned because it leaks other windows). So this gate is pure arithmetic, derived
// from the layout constants in ui/app.slint + src/main.rs, and re-runnable against
// each Dev 2 sha.
//
// MODEL (verified in source):
//   • Slint logical viewport = physical resolution / display scale
//       (src/main.rs ~1130: logical = window.size().width / scale_factor()).
//     So 3840x2160 @150% => 2560x1440 logical; 1366x768 @175% => ~781x439 logical.
//   • Tara sizes its window to the monitor work area (src/main.rs ~190). The taskbar
//     steals ~48 physical px of height; pass --taskbar 48 to subtract ceil(48/scale)
//     from logical H. Default 0 (full-screen generous case); the report notes it.
//   • Layouts (ui/app.slint): 0 Library, 1 Shelves, 2 Monolith, 3 Ribbon.
//   • Widget column auto-fits vertically already (src/main.rs widgets_rebuild):
//       region_h = max(132, H-190); slots S/M/L = 132/168/360; GAP 16. region_h
//       FLOORS at 132, so the column always gets >=132 px and at least one narrow
//       widget always shows — H only changes HOW MANY tiles fit, never whether any do.
//       Library reserves region_w = stack+48 = 180 for a narrow stack, 440 when any
//       WIDE (M/L) widget is present (stack 392+48); pass --wide to test that case.
//       Shelves centres a 132 stack and HIDES it below W=1264 (app.slint:991, width
//       only — there is NO height gate); Monolith + Ribbon host no widgets.
//
// USAGE:
//   node tara-layout-matrix.mjs [--tree <path-to-tara-src-root>] [--taskbar 48]
//                               [--load S|M|L] [--json out.json]
//   --tree runs a DRIFT CHECK: it greps the signature source lines this gate's
//          formulas depend on and WARNS if a constant moved, so you know which
//          formula to re-derive for that sha before trusting the verdicts.
//
// VERDICTS per cell (resolution x scale x layout x widgets):
//   PASS  — the reference content load fits with no clip/overlap and tiles stay usable.
//   TIGHT — fits but within 1 tile/row of clipping (auto-fit should add headroom).
//   FAIL  — clips or overlaps at the reference load: auto-fit MUST intervene here.
//   Each non-PASS names the limiting dimension.
//
// This gate describes the CURRENT fixed-size layouts (the baseline auto-fit improves).
// As Dev 2 makes a dimension adaptive, update that layout's formula below (the drift
// check points at the lines), and more cells flip to PASS.

import fs from "node:fs";
import path from "node:path";

// ---- CLI ----
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const TREE = opt("--tree", "");
const TASKBAR = +opt("--taskbar", "0");       // physical px of taskbar to subtract from H
const LOAD = opt("--load", "M");              // reference content load
const WIDE = argv.includes("--wide");         // widgets:on includes a wide (M/L) widget → region_w 440
const JSON_OUT = opt("--json", "");

// ---- the matrix axes ----
const RES = [[1366, 768], [1920, 1080], [2560, 1440], [3840, 2160]];
const SCALE = [1.0, 1.25, 1.5, 1.75];
const LAYOUTS = ["Library", "Shelves", "Monolith", "Ribbon"];
const WIDGETS = [false, true];

// ---- reference content loads (groups, apps-in-the-fullest-group / "For you" length) ----
// Tweak with --load. A gate should hold the realistic case; S/M/L bracket it.
const LOADS = {
  S: { groups: 6, fullGroup: 6, ribbonApps: 10 },
  M: { groups: 12, fullGroup: 8, ribbonApps: 16 },
  L: { groups: 20, fullGroup: 10, ribbonApps: 24 },
};
const C = LOADS[LOAD] || LOADS.M;

// ---- source constants (ui/app.slint + src/main.rs, current sha). Keep line refs. ----
const K = {
  // widget column (main.rs widgets_rebuild)
  regionHInset: 190, regionHMin: 132, slotS: 132, gap: 16,
  widgetRegionWNarrow: 180,     // narrow stack 132 + 48 gutter (main.rs:806-812,823)
  widgetRegionWWide: 440,       // any wide (M/L) widget → stack 392 + 48
  shelvesWidgetMinW: 1264,      // app.slint:991 (width only; no height gate)
  // Library (app.slint ~889; auto-fit columns as of dev2/tara-v011-fit 8820fcc)
  libMaxW: 1080, libMarginPct: 0.04, libMarginMin: 24, libMarginMax: 100,
  libGap: 24, libTileMin: 160, libColsMin: 2, libColsMax: 4,
  libFirstRowY: 150, libTileBlockH: 212, libRowStepMin: 214, libRowStepMax: 240,
  libViewInset: 186,            // lib-view = H - 186 (2b14028 §4.3 scroll viewport)
  libTileMinW: 120,             // <120 a tile is unusable (FAIL); 120..160 is below the design min (TIGHT)
  // Shelves (app.slint ~938)
  shColW: 400, shLeftX: 36, shRightMargin: 436, shRowY: 104, shRowStep: 122, shRowH: 110,
  shelvesFallbackW: 936,        // app.slint:747 eff-layout: Shelves→Library below this (4b6b5c02 §4.4)
  shelvesScrolls: true,         // LIVE @ f16a6059: W>=936 Shelves scroll viewport landed. Scroll
                                // viewport (lib-clip style + wheel + PageUp/PageDown, stride 122
                                // unchanged). true => rows past the view scroll, no vertical FAIL
                                // (mirrors Library 2b14028). Default false keeps current clip verdicts.
  // Monolith (app.slint ~1055)
  monoPanelX: 40, monoPanelW: 600, monoPanelVInset: 80,
  monoAppX0: 236, monoAppStepX: 112, monoAppCols: 3, monoAppY0: 176, monoAppStepY: 116, monoAppH: 104,
  monoCatY0: 134, monoCatStep: 44, monoCatH: 40,
  monolithScrolls: true,        // LIVE @ cca40b2a: category list + app grid scroll independently
                                // (clip viewports + wheel + PageUp/Down on the app grid). Rows past
                                // the view scroll -> no vertical FAIL. Horizontal panel check stays.
  monoCatViewInset: 238, monoAppViewInset: 280,  // mono-cat-view=H-238, mono-app-view=H-280
  // Ribbon (app.slint ~1092)
  ribBarX: 80, ribBarY: 250, ribBarH: 214, ribSideInset: 160, ribChipsX: 380,
  ribAppX0: 28, ribAppStepX: 100, ribAppW: 92,
};

// ---- per-layout fit: returns {ok:'PASS'|'TIGHT'|'FAIL', why, cap} ----
// W,H = logical viewport; widgets = bool.
function fitLibrary(W, H, widgets) {
  const region = widgets ? (WIDE ? K.widgetRegionWWide : K.widgetRegionWNarrow) : 0;
  // auto-fit: adaptive margin, available width, and 2..4 columns (8820fcc).
  const m = Math.min(K.libMarginMax, Math.max(K.libMarginMin, K.libMarginPct * W));
  const avail = Math.min(K.libMaxW, W - 2 * m - region);
  const cols = Math.max(K.libColsMin, Math.min(K.libColsMax, Math.floor((avail + K.libGap) / (K.libTileMin + K.libGap))));
  const tileW = (avail - K.libGap * (cols - 1)) / cols;
  const rows = Math.ceil(C.groups / cols);                       // fewer cols => more rows
  // vertical (2b14028 §4.3): the grid now lives in a clip:true viewport with a
  // wheel/PageUp/PageDown TouchArea, so rows past the view SCROLL instead of
  // clipping. No vertical FAIL any more; we only report whether scroll engages.
  const rowStep = Math.max(K.libRowStepMin, Math.min(K.libRowStepMax, (H - K.libFirstRowY - K.libTileBlockH - K.libGap) / Math.max(1, rows - 1)));
  const span = Math.max(0, rows - 1) * rowStep + K.libTileBlockH;  // lib-span
  const view = H - K.libViewInset;                                 // lib-view
  const scrolls = span > view;                                     // content exceeds viewport
  const why = [];
  let ok = "PASS";
  if (tileW < K.libTileMinW) { ok = "FAIL"; why.push(`tile ${tileW.toFixed(0)}px < ${K.libTileMinW} at ${cols} cols${widgets ? " (widget rail)" : ""}`); }
  else if (tileW < K.libTileMin) { ok = "TIGHT"; why.push(`tile ${tileW.toFixed(0)}px < design min ${K.libTileMin} at ${cols} cols`); }
  if (scrolls && ok === "PASS") why.push(`${rows} rows scroll (span ${span.toFixed(0)} > view ${view.toFixed(0)})`);
  return { ok, why: why.join("; ") || "fits", cap: `${cols} cols, ${rows} rows, tileW ${tileW.toFixed(0)}px${scrolls ? ", scrolls" : ""}` };
}
function fitShelves(W, H, widgets) {
  const why = [];
  let ok = "PASS";
  // two 400px columns: left 36..436, right (W-436)..(W-36). Overlap if W-436 < 436.
  if (W < 2 * K.shColW + 2 * K.shLeftX) { ok = "FAIL"; why.push(`W ${W.toFixed(0)} < ${2 * K.shColW + 2 * K.shLeftX} (columns overlap)`); }
  else if (W < 2 * K.shColW + 2 * K.shLeftX + 60) { ok = "TIGHT"; why.push(`columns nearly touch`); }
  // vertical: rows fixed step 122 from y104, height 110. N per column.
  const rowsPer = Math.ceil(C.groups / 2);
  const vFit = 1 + Math.floor((H - K.shRowY - K.shRowH) / K.shRowStep);
  if (K.shelvesScrolls) {
    // scroll viewport (pre-staged): overflow scrolls instead of clipping -> no vertical FAIL/TIGHT.
    if (rowsPer > vFit && ok === "PASS") why.push(`${rowsPer} rows/col scroll (> ${vFit} in view)`);
  } else if (rowsPer > vFit) { ok = "FAIL"; why.push(`${rowsPer} rows/col > ${vFit} fit (clips)`); }
  else if (rowsPer === vFit && rowsPer > 1 && ok !== "FAIL") { ok = ok === "PASS" ? "TIGHT" : ok; why.push(`rows == capacity`); }
  if (widgets && W < K.shelvesWidgetMinW) { if (ok === "PASS") ok = "TIGHT"; why.push(`widgets hidden (W<${K.shelvesWidgetMinW})`); }
  return { ok, why: why.join("; ") || "fits", cap: `rows/col fit ${vFit}` };
}
function fitMonolith(W, H, widgets) {
  const why = [];
  let ok = "PASS";
  if (W < K.monoPanelX + K.monoPanelW) { ok = "FAIL"; why.push(`W ${W.toFixed(0)} < ${K.monoPanelX + K.monoPanelW} (600px panel clips)`); }
  // apps 3-col inside panel; vertical budget = panel height (H-80) from app y0.
  const appRows = Math.ceil(C.fullGroup / K.monoAppCols);
  const appBottom = K.monoAppY0 + (appRows - 1) * K.monoAppStepY + K.monoAppH;
  const catBottom = K.monoCatY0 + (C.groups - 1) * K.monoCatStep + K.monoCatH;
  const panelH = H - K.monoPanelVInset;
  const need = Math.max(appBottom, catBottom);
  if (K.monolithScrolls) {
    // cca40b2a: category list + app grid each scroll in their own clip viewport.
    // cat-span = (groups-1)*44+40 vs cat-view = H-238; app-span = (appRows-1)*116+104 vs app-view = H-280.
    const catSpan = Math.max(0, C.groups - 1) * K.monoCatStep + K.monoCatH;
    const appSpan = Math.max(0, appRows - 1) * K.monoAppStepY + K.monoAppH;
    const catScrolls = catSpan > H - K.monoCatViewInset;
    const appScrolls = appSpan > H - K.monoAppViewInset;
    const s = [catScrolls ? "cat list scrolls" : null, appScrolls ? "app grid scrolls" : null].filter(Boolean);
    if (ok === "PASS" && s.length) why.push(s.join(" + "));
  } else if (need > panelH) { ok = "FAIL"; why.push(`content ${need.toFixed(0)}px > panel ${panelH.toFixed(0)}px (${catBottom > appBottom ? "category list" : "app grid"} clips)`); }
  else if (need > panelH - K.monoAppStepY) { if (ok === "PASS") ok = "TIGHT"; why.push(`content near panel bottom`); }
  if (widgets) why.push("(Monolith hosts no widgets — toggle is a no-op here)");
  return { ok, why: why.join("; ") || "fits", cap: `panelH ${panelH.toFixed(0)}px, needs ${need.toFixed(0)}px` };
}
function fitRibbon(W, H, widgets) {
  const why = [];
  let ok = "PASS";
  // bar sits at y = H-250 (= H-36-214); its top reaches 0 at H=250.
  if (H < K.ribBarY) { ok = "FAIL"; why.push(`H ${H.toFixed(0)} < ${K.ribBarY} (bar off-screen top)`); }
  // chips start at x=380 inside a (W-160) bar → origin on-screen needs W-160 > 380 (W>540).
  if (W - K.ribSideInset < K.ribChipsX) { ok = "FAIL"; why.push(`W ${W.toFixed(0)} too narrow for chips (bar inner ${(W - K.ribSideInset).toFixed(0)} < ${K.ribChipsX})`); }
  // single app row: count apps whose full 92px width fits in the (W-160) bar:
  // 28 + j*100 + 92 <= W-160  =>  count = floor((W-160-28-92)/100)+1
  const appsFit = Math.max(0, Math.floor((W - K.ribSideInset - K.ribAppX0 - K.ribAppW) / K.ribAppStepX) + 1);
  if (C.ribbonApps > appsFit) { if (ok !== "FAIL") ok = "TIGHT"; why.push(`${C.ribbonApps} apps > ${appsFit} in one row (rest scroll/clip)`); }
  if (widgets) why.push("(Ribbon hosts no widgets — toggle is a no-op here)");
  return { ok, why: why.join("; ") || "fits", cap: `apps/row ${appsFit}` };
}
const FIT = { Library: fitLibrary, Shelves: fitShelves, Monolith: fitMonolith, Ribbon: fitRibbon };

// ---- source drift check ----
function driftCheck(tree) {
  const sigs = [
    ["ui/app.slint", /lib-avail: min\(1080px, root\.width - 2 \* lib-m - root\.widget-region-w\)/, "Library lib-avail (auto-fit)"],
    ["ui/app.slint", /clamp\(floor\(\(lib-avail \+ lib-gap\) \/ \(lib-tile-min \+ lib-gap\)\), 2, 4\)/, "Library lib-cols 2..4"],
    ["ui/app.slint", /lib-gap: 24px/, "Library lib-gap 24"],
    ["ui/app.slint", /lib-tile-min: 160px/, "Library lib-tile-min 160"],
    ["ui/app.slint", /tile-w: \(lib-avail - lib-gap \* \(lib-cols - 1\)\) \/ lib-cols/, "Library tile-w (adaptive cols)"],
    ["ui/app.slint", /max\(214px, min\(240px/, "Library row-step floor 214"],
    ["ui/app.slint", /lib-view: root\.height - 186px/, "Library scroll viewport lib-view (2b14028)"],
    ["ui/app.slint", /lib-span: max\(0, fs\.lib-rows - 1\) \* fs\.row-step \+ 212px/, "Library lib-span (2b14028)"],
    ["ui/app.slint", /lib-scroll-max: max\(0px, fs\.lib-span - fs\.lib-view\)/, "Library lib-scroll-max (2b14028)"],
    ["ui/app.slint", /fs\.lib-scroll = clamp\(fs\.lib-scroll - e\.delta-y/, "Library wheel scroll (2b14028)"],
    ["ui/app.slint", /y: 10px - fs\.lib-scroll \+ floor\(i \/ fs\.lib-cols\) \* fs\.row-step/, "Library tile y w/ scroll (2b14028)"],
    ["ui/app.slint", /eff-layout: \(layout == 1 && root\.width < 936px\) \? 0 : layout/, "Shelves→Library fallback <936 (4b6b5c02)"],
    ["ui/app.slint", /width: 400px;/, "Shelves 400px column"],
    ["ui/app.slint", /sh-span: max\(0, fs\.sh-rows - 1\) \* 122px \+ 110px/, "Shelves sh-span (f16a6059)"],
    ["ui/app.slint", /sh-view: root\.height - 140px/, "Shelves sh-view (f16a6059)"],
    ["ui/app.slint", /sh-scroll-max: max\(0px, fs\.sh-span - fs\.sh-view\)/, "Shelves sh-scroll-max (f16a6059)"],
    ["ui/app.slint", /x: 0; y: 88px; width: root\.width; height: root\.height - 124px/, "Shelves shelf-clip viewport (f16a6059)"],
    ["ui/app.slint", /fs\.sh-scroll = clamp\(fs\.sh-scroll - e\.delta-y/, "Shelves wheel scroll (f16a6059)"],
    ["ui/app.slint", /y: 16px - fs\.sh-scroll \+ i \* 122px/, "Shelves row y w/ scroll, stride 122 (f16a6059)"],
    ["ui/app.slint", /root\.width >= 1264px/, "Shelves widget gate 1264"],
    ["ui/app.slint", /width: 600px; height: root\.height - 80px/, "Monolith 600px panel"],
    ["ui/app.slint", /mono-cat-span: max\(0, root\.groups\.length - 1\) \* 44px \+ 40px/, "Monolith cat-span (cca40b2a)"],
    ["ui/app.slint", /mono-cat-view: root\.height - 238px/, "Monolith cat-view (cca40b2a)"],
    ["ui/app.slint", /mono-app-span: max\(0, fs\.mono-app-rows - 1\) \* 116px \+ 104px/, "Monolith app-span (cca40b2a)"],
    ["ui/app.slint", /mono-app-view: root\.height - 280px/, "Monolith app-view (cca40b2a)"],
    ["ui/app.slint", /x: 26px; y: 134px; width: 180px; height: fs\.mono-cat-view; clip: true/, "Monolith cat clip viewport (cca40b2a)"],
    ["ui/app.slint", /y: 0px - fs\.mono-cat-scroll \+ i \* 44px/, "Monolith cat row y, stride 44 (cca40b2a)"],
    ["ui/app.slint", /y: 0px - fs\.mono-app-scroll \+ floor\(j \/ 3\) \* 116px/, "Monolith app grid y, stride 116 (cca40b2a)"],
    ["ui/app.slint", /fs\.mono-app-scroll = 0px/, "Monolith app-scroll reset on cat switch (cca40b2a)"],
    ["ui/app.slint", /x: 80px; y: root\.height - 36px - 214px; width: root\.width - 160px/, "Ribbon bar"],
    ["ui/app.slint", /x: 28px \+ j \* 100px/, "Ribbon app step 100"],
    ["ui/app.slint", /x: 28px \+ j \* 100px; y: 84px; width: 92px/, "Ribbon app tile width 92 (shared-Caption guard, 726ba12e)"],
    // Alt+Space hint pill per-layout anchors (f347aa86). Not matrix-scored (launch-only
    // overlay); sigs here flag if the anchors move, which would re-open the collision check.
    ["ui/app.slint", /x: root\.eff-layout == 2 \? 640px : 0px/, "Hint pill x anchor (Monolith right-of-panel, f347aa86)"],
    ["ui/app.slint", /y: root\.eff-layout == 0 \? \(root\.sy \+ root\.sh \+ 4px\)/, "Hint pill y anchor (Library below search, f347aa86)"],
    ["src/main.rs", /\(win_h - 190\.0\)\.max\(132\.0\)/, "widget region_h = H-190 min132"],
    ["src/main.rs", /stack_w \+ 48\.0/, "widget region_w = stack+48"],
  ];
  const out = [];
  for (const [rel, re, label] of sigs) {
    const p = path.join(tree, rel);
    let hit = false;
    try { hit = re.test(fs.readFileSync(p, "utf8")); } catch { out.push(`  ?? ${label}: ${rel} unreadable`); continue; }
    out.push(`  ${hit ? "ok" : "DRIFT"} ${label}${hit ? "" : ` — signature not found in ${rel}; re-derive this formula for the sha`}`);
  }
  return out;
}

// ---- run the matrix ----
const cells = [];
for (const [rw, rh] of RES) for (const s of SCALE) {
  const W = rw / s;
  const Hfull = rh / s;
  const H = Hfull - Math.ceil(TASKBAR / s);
  for (const L of LAYOUTS) for (const wdg of WIDGETS) {
    // eff-layout (4b6b5c02 §4.4): Shelves falls back to the Library rule below
    // 936px logical (saved layout unchanged). Below the threshold a Shelves cell
    // is evaluated as Library (adaptive cols + scroll).
    const fallback = L === "Shelves" && W < K.shelvesFallbackW;
    const r = fallback ? fitLibrary(W, H, wdg) : FIT[L](W, H, wdg);
    if (fallback) { r.why = `→Library (W<${K.shelvesFallbackW}): ${r.why}`; r.cap = `[Shelves→Lib] ${r.cap}`; }
    cells.push({ res: `${rw}x${rh}`, scale: `${Math.round(s * 100)}%`, W: +W.toFixed(0), H: +H.toFixed(0), layout: L, widgets: wdg, ...r });
  }
}

// ---- print ----
const counts = { PASS: 0, TIGHT: 0, FAIL: 0 };
for (const c of cells) counts[c.ok]++;
console.log(`Tara layout-fit matrix — load=${LOAD} (${C.groups} groups, fullest ${C.fullGroup} apps, ribbon ${C.ribbonApps}), taskbar=${TASKBAR}px`);
console.log(`cells ${cells.length} = 4 res x 4 scale x 4 layout x 2 widgets   |   PASS ${counts.PASS}  TIGHT ${counts.TIGHT}  FAIL ${counts.FAIL}\n`);
let lastKey = "";
for (const c of cells) {
  const key = `${c.res} @${c.scale}`;
  if (key !== lastKey) { console.log(`\n${key}  → logical ${c.W}x${c.H}`); lastKey = key; }
  const tag = c.ok === "PASS" ? "PASS " : c.ok === "TIGHT" ? "TIGHT" : "FAIL ";
  console.log(`  ${tag} ${c.layout.padEnd(8)} widgets:${c.widgets ? "on " : "off"}  ${c.why}`);
}
// FAIL summary — the auto-fit target set
const fails = cells.filter(c => c.ok === "FAIL");
if (fails.length) {
  console.log(`\nAUTO-FIT TARGETS (${fails.length} FAIL cells) — Dev 2's auto-fit must make these pass:`);
  for (const c of fails) console.log(`  ${c.res} @${c.scale} (${c.W}x${c.H})  ${c.layout} widgets:${c.widgets ? "on" : "off"}  — ${c.why}`);
}
if (TREE) {
  console.log(`\nSOURCE DRIFT CHECK against ${TREE}:`);
  for (const line of driftCheck(TREE)) console.log(line);
  console.log("  (any DRIFT = a formula's source constant moved; re-derive before trusting that layout's verdicts.)");
}
if (JSON_OUT) { fs.writeFileSync(JSON_OUT, JSON.stringify({ load: C, taskbar: TASKBAR, counts, cells }, null, 2)); console.log(`\nJSON → ${JSON_OUT}`); }

// ---- self-check: a couple of hand-verified cells must hold (guards formula edits) ----
function selfCheck() {
  const at = (res, sc, L, w) => cells.find(c => c.res === res && c.scale === sc && c.layout === L && c.widgets === w);
  const a = [];
  // 1366x768 @175% => logical ~781x439 (W<936): Shelves now FALLS BACK to the
  // Library rule (4b6b5c02 §4.4), so this cell should PASS, not overlap-FAIL.
  const shFb = at("1366x768", "175%", "Shelves", false);
  a.push([shFb && shFb.ok === "PASS" && /→Library/.test(shFb.why), "Shelves @1366/175% (W~781<936) should PASS via Library fallback"]);
  // A Shelves cell at W>=936 runs the real Shelves rule. Since f16a6059 its rows
  // scroll (clip viewport), so 1366x768 @100% (W=1366, 6 rows/col) now PASSES with a
  // scroll note — not the fallback (no →Library tag), proving the real-Shelves scroll path.
  const shReal = at("1366x768", "100%", "Shelves", false);
  a.push([shReal && shReal.ok === "PASS" && /scroll/.test(shReal.why) && !/→Library/.test(shReal.why), "Shelves @1366/100% (W=1366) should PASS via real-Shelves scroll viewport"]);
  // 3840x2160 @100% => 3840x2160: everything roomy => Library PASS
  const lib = at("3840x2160", "100%", "Library", true);
  a.push([lib && lib.ok !== "FAIL", "Library @3840/100% should not FAIL"]);
  // Monolith needs W>=640: 1366x768 @175% W~781 ok horizontally
  const mo = at("1366x768", "175%", "Monolith", false);
  a.push([mo && !/600px panel clips/.test(mo.why), "Monolith @1366/175% panel should fit width (W~781>640)"]);
  let bad = 0;
  for (const [pass, msg] of a) if (!pass) { console.error(`SELF-CHECK FAIL: ${msg}`); bad++; }
  if (!bad) console.log(`\nself-check: ${a.length}/${a.length} invariants hold`);
  return bad;
}
const bad = selfCheck();
process.exit(bad ? 1 : 0);
