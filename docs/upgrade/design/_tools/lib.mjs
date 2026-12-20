// Shared pieces for the design pages: the Aki Line glyphs and the chrome component CSS. Pages are generated, so every page uses the same glyphs and tokens.
// Glyph spec: 18 grid, live area 14 (2 px margin), 1.5 stroke, round caps and joins, outline by default. `fill` glyphs are the active state.
export const ICONS = {
  // ---- base set (Zen ships these as Nucleo; drawn here only so the mockup is self-contained) ----
  back: `<path d="M11 4 6 9l5 5"/>`,
  forward: `<path d="M7 4l5 5-5 5"/>`,
  reload: `<path d="M14.2 9a5.2 5.2 0 1 1-1.6-3.8"/><path d="M14.2 3.8v3.1h-3.1"/>`,
  plus: `<path d="M9 4v10M4 9h10"/>`,
  close: `<path d="m4.5 4.5 9 9M13.5 4.5l-9 9"/>`,
  search: `<circle cx="8" cy="8" r="4.6"/><path d="m11.4 11.4 3.6 3.6"/>`,
  site: `<rect x="4" y="8" width="10" height="6.5" rx="2"/><path d="M6.5 8V6.2a2.5 2.5 0 0 1 5 0V8"/>`,
  sidebar: `<rect x="3" y="4" width="12" height="10" rx="2"/><path d="M7.5 4v10"/>`,
  library: `<rect x="3.5" y="3.5" width="4" height="11" rx="1"/><rect x="9" y="3.5" width="4" height="11" rx="1"/><path d="m14.2 5 1.3 9"/>`,
  settings: `<path d="M3.5 6h5M12.5 6h2M3.5 12h2M9.5 12h5"/><circle cx="10.5" cy="6" r="1.7"/><circle cx="7.5" cy="12" r="1.7"/>`,
  download: `<path d="M9 3.5v8M5.8 8.5 9 11.7l3.2-3.2M4 14.5h10"/>`,
  copy: `<rect x="6.5" y="6.5" width="7.5" height="7.5" rx="1.5"/><path d="M11.5 6.5V5A1.5 1.5 0 0 0 10 3.5H5A1.5 1.5 0 0 0 3.5 5v5A1.5 1.5 0 0 0 5 11.5h1.5"/>`,
  more: `<circle cx="4.5" cy="9" r=".6"/><circle cx="9" cy="9" r=".6"/><circle cx="13.5" cy="9" r=".6"/>`,
  tick: `<path d="m4 9.5 3.2 3.2L14 5.6"/>`,
  chevron: `<path d="m5.5 7.5 3.5 3.5 3.5-3.5"/>`,
  printer: `<path d="M5.5 6.5V3.5h7v3M5.5 12.5h-1A1 1 0 0 1 3.5 11.5v-4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1"/><rect x="5.5" y="10" width="7" height="4.5" rx=".8"/>`,
  save: `<path d="M5 3.5h6.5L14.5 6.5V13A1.5 1.5 0 0 1 13 14.5H5A1.5 1.5 0 0 1 3.5 13V5A1.5 1.5 0 0 1 5 3.5z"/><path d="M6 3.5v3h4.5v-3M6 14.5v-4h6v4"/>`,
  camera: `<path d="M3.5 6.8A1.3 1.3 0 0 1 4.8 5.5h1.4L7 4h4l.8 1.5h1.4a1.3 1.3 0 0 1 1.3 1.3v5.9a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3z"/><circle cx="9" cy="9.6" r="2.3"/>`,
  code: `<path d="m6.5 5.5-3.5 3.5 3.5 3.5M11.5 5.5 15 9l-3.5 3.5"/>`,
  link: `<path d="M7.6 10.4a2.8 2.8 0 0 0 4 0l2.2-2.2a2.8 2.8 0 0 0-4-4L8.7 5.3"/><path d="M10.4 7.6a2.8 2.8 0 0 0-4 0L4.2 9.8a2.8 2.8 0 0 0 4 4l1.1-1.1"/>`,
  // ---- Aki Line: the glyphs drawn for Aki (each maps to a feature that stays in the build) ----
  ask: `<path d="M5.5 3.8h7A1.7 1.7 0 0 1 14.2 5.5v4.6a1.7 1.7 0 0 1-1.7 1.7H9.3l-3 2.6v-2.6h-.8a1.7 1.7 0 0 1-1.7-1.7V5.5A1.7 1.7 0 0 1 5.5 3.8z"/><path d="M6.8 7.8h4.4"/>`,
  shield: `<path d="M9 2.6 14 4.5v4c0 3.2-2.1 5.4-5 6.9-2.9-1.5-5-3.7-5-6.9v-4z"/><path d="m6.7 8.8 1.7 1.7 3.1-3.5"/>`,
  "shield-off": `<path d="M9 2.6 14 4.5v4c0 3.2-2.1 5.4-5 6.9-2.9-1.5-5-3.7-5-6.9v-4z"/><path d="m3.5 3.5 11 11"/>`,
  "shield-alert": `<path d="M9 2.6 14 4.5v4c0 3.2-2.1 5.4-5 6.9-2.9-1.5-5-3.7-5-6.9v-4z"/><path d="M9 6.4v3.1"/><circle cx="9" cy="11.6" r=".5"/>`,
  "shield-x": `<path d="M9 2.6 14 4.5v4c0 3.2-2.1 5.4-5 6.9-2.9-1.5-5-3.7-5-6.9v-4z"/><path d="m6.9 6.9 4.2 4.2M11.1 6.9 6.9 11.1"/>`,
  play: `<path d="M6.5 4.5v9l7-4.5z"/>`, pause: `<path d="M6.5 4.5v9M11.5 4.5v9"/>`,
  next: `<path d="M4.5 4.5v9l6-4.5zM13.5 4.5v9"/>`, prev: `<path d="M13.5 4.5v9l-6-4.5zM4.5 4.5v9"/>`,
  sound: `<path d="M3.5 7.5h2.5l3.5-3v9l-3.5-3H3.5z"/><path d="M12.2 6.8a3.4 3.4 0 0 1 0 4.4"/>`, mute: `<path d="M3.5 7.5h2.5l3.5-3v9l-3.5-3H3.5z"/><path d="m12.5 7 3 4M15.5 7l-3 4"/>`,
  pip: `<rect x="2.5" y="4" width="13" height="10" rx="2"/><rect x="9" y="9" width="5" height="3.5" rx="1"/>`,
  home: `<path d="M3 8.5 9 3.5l6 5V15H3z"/>`, tabs: `<rect x="3.5" y="5" width="11" height="9" rx="2"/><path d="M6 3h6"/>`, menu: `<circle cx="9" cy="4.5" r=".6"/><circle cx="9" cy="9" r=".6"/><circle cx="9" cy="13.5" r=".6"/>`,
  lock: `<rect x="4" y="8" width="10" height="7" rx="2"/><path d="M6.5 8V6a2.5 2.5 0 0 1 5 0v2"/>`, find: `<circle cx="8" cy="8" r="4.5"/><path d="m11.5 11.5 3.5 3.5"/>`,
  resting: `<path d="M14.6 10.6A6 6 0 0 1 7.4 3.4a6 6 0 1 0 7.2 7.2z"/>`,
  private: `<path d="M2.5 9S5 4.8 9 4.8 15.5 9 15.5 9 13 13.2 9 13.2 2.5 9 2.5 9z"/><circle cx="9" cy="9" r="1.9"/><path d="m3.6 3.6 10.8 10.8"/>`,
  shelf: `<path d="M3.5 10.5V13a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-2.5M3.5 10.5l1.9-5.7a1 1 0 0 1 1-.7h5.2a1 1 0 0 1 1 .7l1.9 5.7M3.5 10.5h3.1a2.4 2.4 0 0 0 4.8 0h3.1"/>`,
  tidy: `<path d="M4 5.5h10M4 9h7M4 12.5h4"/><path d="m12.5 11.5 1.5 1.5 2-2.4"/>`,
  // ---- space glyphs (picker is pruned to about 24; these are the first ones) ----
  briefcase: `<rect x="3.5" y="6" width="11" height="8" rx="1.8"/><path d="M7 6V5a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 11 5v1M3.5 9.5h11"/>`,
  house: `<path d="M3.5 8.3 9 3.8l5.5 4.5V14a.8.8 0 0 1-.8.8H4.3a.8.8 0 0 1-.8-.8z"/><path d="M7.5 14.8V10.5h3v4.3"/>`,
  book: `<path d="M9 5c-1-1-2.7-1.4-5-1.4v9.3c2.3 0 4 .4 5 1.4 1-1 2.7-1.4 5-1.4V3.6C11.7 3.6 10 4 9 5zM9 5v9.3"/>`,
  globe: `<circle cx="9" cy="9" r="5.8"/><path d="M3.2 9h11.6M9 3.2c2 1.7 2.8 3.6 2.8 5.8S11 13.1 9 14.8C7 13.1 6.2 11.2 6.2 9S7 4.9 9 3.2z"/>`,
  heart: `<path d="M9 14.6S3.5 11.3 3.5 7.4A2.9 2.9 0 0 1 9 6.2a2.9 2.9 0 0 1 5.5 1.2c0 3.900-5.500 7.200-5.500 7.200z"/>`,
  mail: `<rect x="3" y="4.5" width="12" height="9" rx="1.8"/><path d="m3.5 6 5.5 4 5.500-4"/>`,
  flag: `<path d="M4.500 15V3.500M4.500 4.500h8l-1.500 2.800 1.500 2.700h-8"/>`,
};
const FILLED = new Set(["shield-fill"]);
export const ic = (name, size = 16, cls = "", extra = "") =>
  `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICONS[name]}</svg>`;

// Component CSS for the browser chrome. Only tokens.css names; no magic numbers except the 46 x 32 Windows caption size and 24 px hit areas.
export const CHROME_CSS = `
*{margin:0}
.ic{display:block;flex:none}
.win{position:relative;display:grid;grid-template-columns:264px 1fr;width:1280px;height:760px;background:var(--bg);color:var(--text);border:1px solid var(--border-strong);border-radius:8px;box-shadow:var(--shadow-2);overflow:hidden;font:var(--w-regular) var(--t-md)/var(--lh-ui) var(--font-ui)}
.win.compact{height:auto}
/* icon button: 32 px target, 16 px glyph at 70%, 100% on hover */
.ib{display:grid;place-items:center;width:var(--hit);height:var(--hit);border:0;background:none;border-radius:var(--r-sm);color:var(--text);cursor:default;padding:0}
.ib .ic{opacity:.7;transition:opacity var(--dur-instant) var(--ease-out)}
.ib:hover{background:var(--hover)} .ib:hover .ic,.ib.on .ic{opacity:1}
.ib.dis .ic{opacity:.35}
.ib:active{background:var(--pressed)}
.ib.focus{outline:2px solid var(--focus);outline-offset:1px}
/* sidebar */
.side{display:flex;flex-direction:column;min-width:0;padding:0 var(--s-3) var(--s-3)}
.side-top{display:flex;align-items:center;gap:var(--s-1);height:44px;padding:0 var(--s-1)}
.side-top .grow{flex:1}
.urlbar{display:flex;align-items:center;gap:var(--s-2);height:36px;padding:0 var(--s-2) 0 var(--s-3);margin:var(--s-1) 0 var(--s-4);background:var(--surface-2);border-radius:var(--r-md);font-size:var(--t-sm);min-width:0}
.urlbar .host{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-muted)} .urlbar .host b{color:var(--text);font-weight:var(--w-medium)}
.urlbar .ib{width:28px;height:28px}
.urlbar .ib .ic{opacity:.7}
.urlbar .shield{display:flex;align-items:center;gap:var(--s-1);height:28px;min-width:28px;padding:0 var(--s-2);border:0;background:none;font:inherit;border-radius:var(--r-sm);color:var(--text);cursor:default}
.urlbar .shield.focus,.urlbar .shield:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
.urlbar .shield:hover{background:var(--hover)}
.urlbar .shield .n{font-size:var(--t-xs);color:var(--text-muted)}
.urlbar .reveal{opacity:0;transition:opacity var(--dur-fast) var(--ease-out)} .urlbar:is(:hover,:focus-within) .reveal,.urlbar.hot .reveal{opacity:1}
.urlbar.focus{outline:2px solid var(--focus);outline-offset:0}
.spaces{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:var(--s-4)}
.spaces .hl{position:absolute;left:0;top:0;width:33.333%;height:100%;background:var(--surface-2);border-radius:var(--r-md);transform:translateX(var(--at,0%))}
.spaces .sp{position:relative;display:flex;flex-direction:column;align-items:center;gap:var(--s-1);padding:var(--s-3) 0 var(--s-2);font-size:var(--t-xs);color:var(--text-muted)}
.spaces .sp.on{color:var(--text);font-weight:var(--w-medium)}
.spaces .sp .ic{opacity:.7} .spaces .sp.on .ic{opacity:1}
.spaces .sp .dot{position:absolute;top:var(--s-3);right:calc(50% - 15px);width:6px;height:6px;border-radius:50%;background:var(--c)}
.sec{display:flex;align-items:center;justify-content:space-between;height:28px;padding:0 var(--s-3);font-size:var(--t-xs);color:var(--text-muted)}
.tabs{flex:1;display:flex;flex-direction:column;gap:var(--s-1);min-height:0}
.tab{display:flex;align-items:center;gap:var(--s-3);height:36px;padding:0 var(--s-2) 0 var(--s-3);border-radius:var(--r-sm);font-size:var(--t-sm);color:var(--text)}
.tab:hover{background:var(--hover)} .tab.on{background:var(--surface);box-shadow:var(--shadow-1),inset 2px 0 0 var(--text);font-weight:var(--w-medium)}
.tab .fav{width:16px;height:16px;border-radius:4px;background:var(--surface-2);flex:none;display:grid;place-items:center;color:var(--text-muted)}
.tab.on .fav{background:var(--surface-2)}
.tab .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tab .x{opacity:0;width:24px;height:24px;border-radius:var(--r-sm);display:grid;place-items:center;transition:opacity var(--dur-fast) var(--ease-out)}
.tab:hover .x,.tab.on .x{opacity:.7} .tab .x:hover{background:var(--hover);opacity:1}
.tab.rest .t{color:var(--text-muted)} .tab.rest .fav{opacity:.6}
.tab .rest-i{color:var(--text-faint)}
.tab .play{display:flex;align-items:flex-end;justify-content:center;gap:2px;box-sizing:border-box;width:24px;height:24px;padding:6px 0;border:0;background:none;border-radius:var(--r-sm);cursor:default} .tab .play:hover{background:var(--hover)}
.tab .play i{display:block;width:2px;height:12px;background:var(--accent-text-cyan);border-radius:1px;transform-origin:bottom}
.foot{display:flex;align-items:center;gap:var(--s-1);height:44px;padding:0 var(--s-1);border-top:1px solid var(--border)}
.foot .grow{flex:1}
/* main: caption strip + floating canvas */
.main{display:flex;flex-direction:column;min-width:0;padding:0 var(--s-3) var(--s-3) 0}
.strip{display:flex;align-items:center;height:32px;margin-right:calc(var(--s-3) * -1)}
.strip .grow{flex:1}
.canvas{position:relative;flex:1;min-height:0;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);box-shadow:var(--shadow-1);overflow:hidden}
.skel{position:absolute;inset:0;padding:var(--s-8) var(--s-9);display:flex;flex-direction:column;gap:var(--s-4)}
.skel i{display:block;height:12px;border-radius:var(--r-sm);background:var(--surface-2)} .skel i.h{height:28px;width:38%}
.skel .blk{height:200px;width:72%;border-radius:var(--r-md);background:var(--surface-2);margin-top:var(--s-4)}
/* native Windows caption controls: 46 x 32, Segoe-style 10 px glyphs */
.caps{display:flex;height:32px}
.caps .cb{width:46px;height:32px;display:grid;place-items:center;color:var(--text-muted);border:0;background:none;padding:0;transition:background-color var(--dur-instant) var(--ease-out),color var(--dur-instant) var(--ease-out)}
.caps .cb:hover,.caps .cb.hov{background:var(--hover);color:var(--text)} .caps .cb:active,.caps .cb.prs{background:var(--pressed);color:var(--text)}
.caps .cb.x:hover,.caps .cb.x.hov,.caps .cb.x.prs{background:var(--danger-fill);color:var(--on-danger-fill)} .caps .cb.x.prs{filter:brightness(.88)}
.caps .cb.foc{outline:2px solid var(--focus);outline-offset:-2px;color:var(--text)}
.caps .cb svg{display:block}
.caps.hc .cb{color:CanvasText;background:Canvas} .caps.hc .cb.x.hov{background:Highlight;color:HighlightText}
.note-tag{font-size:var(--t-xs);color:var(--text-faint)}
`;
export const page = ({ title, body, css = "", theme = "light", bg = "var(--bg)" }) => `<!DOCTYPE html>
<html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<link rel="stylesheet" href="../tokens.css"><style>${CHROME_CSS}
body{margin:0;background:${bg}}
.sheet{max-width:1400px;margin:0 auto;padding:var(--s-8) var(--s-6) var(--s-9)}
.sheet h1{font:var(--w-medium) var(--t-3xl)/var(--lh-tight) var(--font-ui);letter-spacing:var(--track-display);margin:0 0 var(--s-4)}
.sheet h2{font:var(--w-medium) var(--t-xl)/var(--lh-tight) var(--font-ui);margin:var(--s-9) 0 var(--s-3)}
.sheet h3{font:var(--w-medium) var(--t-md)/var(--lh-ui) var(--font-ui);margin:0 0 var(--s-2)}
.sheet p{margin:0 0 var(--s-4);max-width:70ch;color:var(--text-muted);line-height:var(--lh-body)}
.sheet .lede{font-size:var(--t-lg);color:var(--text);max-width:62ch}
.sheet .cap{font-size:var(--t-xs);color:var(--text-faint);margin-top:var(--s-3)}
.sheet code{font:var(--t-xs) var(--font-mono);background:var(--surface-2);padding:1px 5px;border-radius:var(--r-sm)}
.sheet table{border-collapse:collapse;font-size:var(--t-sm);width:100%} .sheet th,.sheet td{text-align:left;padding:var(--s-3) var(--s-4) var(--s-3) 0;border-bottom:1px solid var(--border);vertical-align:top} .sheet th{font-weight:var(--w-medium);color:var(--text-muted)}
${css}</style></head><body>${body}</body></html>`;
