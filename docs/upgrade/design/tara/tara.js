/* Tara mockup engine. Plain JS, no framework, no network, no timers except one
   minute-tick for the clock widget (matches the app: once a minute, not polling).
   TaraDesk.mount(el, opts) builds a 1280x760 desk and returns a controller. */
(function () {
  const G = {
    code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>', term: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10l3 2-3 2M12 15h5"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>', web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 8l8 6 8-6"/>', photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 11l5-3v8l-5-3"/>',
    map: '<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    files: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>', draw: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>', book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>',
    pad: '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4M15.5 12h.01M18 14h.01"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    store: '<path d="M4 8l2-4h12l2 4v2a3 3 0 01-6 0 3 3 0 01-4 0 3 3 0 01-6 0z"/><path d="M5 13v7h14v-7"/>', doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/>',
    sheet: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>', pod: '<circle cx="12" cy="10" r="3"/><path d="M7 10a5 5 0 0110 0M5 10a7 7 0 0114 0M12 14v7"/>',
  };
  const APPS = {
    Browser: ['web', 205], Mail: ['mail', 215], Notes: ['note', 45], Music: ['music', 340], Code: ['code', 230], Terminal: ['term', 160],
    Files: ['files', 38], Photos: ['photo', 20], Draw: ['draw', 290], Video: ['video', 355], Camera: ['cam', 185], Chat: ['chat', 150],
    Books: ['book', 25], Maths: ['calc', 265], Docs: ['doc', 215], Sheets: ['sheet', 140], Maps: ['map', 130], Calendar: ['cal', 5],
    Games: ['pad', 275], Clock: ['clock', 190], Settings: ['gear', 220], Store: ['store', 200], Podcasts: ['pod', 310], Chats: ['chat', 160],
  };
  const GROUPS = [
    ['Favorites', ['Browser', 'Mail', 'Notes', 'Music', 'Calendar', 'Photos', 'Code', 'Files']],
    ['Development', ['Code', 'Terminal', 'Files', 'Browser', 'Docs', 'Sheets']],
    ['Study', ['Books', 'Maths', 'Notes', 'Docs', 'Sheets', 'Podcasts', 'Maps', 'Clock']],
    ['Creative', ['Photos', 'Draw', 'Video', 'Camera', 'Music', 'Podcasts']],
    ['Social', ['Chat', 'Mail', 'Video', 'Camera']],
    ['Games', ['Games', 'Store', 'Video', 'Chat']],
    ['Utilities', ['Settings', 'Clock', 'Files', 'Maths', 'Store', 'Maps']],
  ].map(([n, a]) => [n, a.map((x) => (x === 'Chat' ? 'Chats' : x))]);

  const icon = (name) => { const [g, h] = APPS[name]; return `<div class="app"><div class="ic" style="--h:${h}"><svg viewBox="0 0 24 24" aria-hidden="true">${G[g]}</svg></div><span>${name}</span></div>`; };
  const apps = (list) => `<div class="apps">${list.map(icon).join('')}</div>`;
  const pane = (cls, title, list) => `<section class="pane ${cls}"><div class="t">${title}</div>${apps(list)}</section>`;
  const grp = (i, n) => GROUPS[i][1].slice(0, n || 8);

  function layoutsHTML() {
    return `
    <div class="lay library">${pane('g1', 'Favorites', grp(0))}${pane('g2', 'Development', grp(1, 6))}${pane('g3', 'Study', grp(2))}${pane('g4', 'Creative', grp(3, 6))}<div class="wzone"></div></div>
    <div class="lay shelves">${pane('l', 'Favorites', grp(0, 6))}${pane('r', 'Creative', GROUPS[3][1].concat(['Chats']).slice(0, 6))}<div class="wzone"></div></div>
    <div class="lay monolith"><section class="pane"><div class="t">Favorites</div>${apps(grp(0))}<div class="t">Development</div>${apps(grp(1, 4))}<div class="t">Study</div>${apps(grp(2, 4))}<div class="t">Creative</div>${apps(grp(3, 4))}</section><div class="wzone"></div></div>
    <div class="lay ribbon"><section class="pane"><div class="grp"><div class="t">Favorites</div>${apps(grp(0, 6))}</div><div class="grp"><div class="t">Development</div>${apps(grp(1, 4))}</div><div class="grp"><div class="t">Creative</div>${apps(grp(3, 3))}</div></section><div class="wzone"></div></div>`;
  }

  const SKIES = [['dawn', 'Dawn'], ['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']];
  const LAYOUTS = [['library', 'Library'], ['shelves', 'Shelves'], ['monolith', 'Monolith'], ['ribbon', 'Ribbon']];
  const ICONS = [['glass', 'Glass'], ['frost', 'Frost'], ['mono', 'Mono']];

  function seg(label, items, key, cur) {
    return `<div class="seg" role="group" aria-label="${label}">${items.map(([v, n]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;
  }

  // each glass element draws its own patch of the baked sky: offsets from the offset chain
  // (immune to the stage's scale and 3D tilt)
  function placeIn(desk) {
    desk.querySelectorAll('.pane, .search, .look, .lookpanel, .wcard, .glass').forEach((p) => {
      let x = 0, y = 0, n = p;
      while (n && n !== desk) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      p.style.setProperty('--ox', -x + 'px'); p.style.setProperty('--oy', -y + 'px');
    });
  }

  function mount(el, o) {
    o = Object.assign({ layout: 'library', icons: 'glass', sky: 'day', hero: false, windows: false, widgets: null }, o);
    el.innerHTML = `<div class="desk${o.hero ? ' hero' : ''}" data-layout="${o.layout}" data-icons="${o.icons}" data-sky="${o.sky}">
      <div class="sky"><div class="stars"></div><div class="orb"></div><div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div></div>
      ${o.windows ? `<div class="windows" aria-hidden="true">
        <div class="win a"><div class="bar"><i></i><i></i><i></i><b>main.rs</b></div><div class="code"><u>fn</u> <em>main</em>() {\n    <u>let</u> apps = <em>scan_start_menu</em>();\n    <u>let</u> ui = <em>Tara</em>::<em>new</em>(apps);\n    ui.<em>run</em>();   <s>// closes with Esc</s>\n}\n\n<s>// 214 apps found</s>\n<u>for</u> app <u>in</u> apps.<em>iter</em>() {\n    group::<em>sort</em>(app);\n}</div></div>
        <div class="win b light"><div class="bar"><i></i><i></i><i></i><b>Reading list</b></div><div class="blocks"><div></div><div></div><div></div><div></div></div></div></div>` : ''}
      <div class="tara"><div class="bar-top"><div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Search apps, or say what you want to do</div></div>
        <button class="look" type="button" aria-expanded="false">Look</button>
        <div class="lookpanel" role="dialog" aria-label="Look"><h4>Layout</h4>${seg('Layout', LAYOUTS, 'layout', o.layout)}<h4>Icons</h4>${seg('Icons', ICONS, 'icons', o.icons)}<h4>Background</h4>${seg('Background', SKIES, 'sky', o.sky)}</div>
        ${layoutsHTML()}</div>
      ${o.windows ? '<div class="taskbar" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' : ''}
    </div>`;
    const desk = el.querySelector('.desk');
    const api = { el: desk, state: { layout: o.layout, icons: o.icons, sky: o.sky } };

    // frost offsets: every pane draws its own patch of the sky, so nothing is blurred live
    const place = () => placeIn(desk);
    api.place = place;
    const set = (k, v) => { api.state[k] = v; desk.dataset[k === 'layout' ? 'layout' : k === 'icons' ? 'icons' : 'sky'] = v;
      desk.querySelectorAll(`[data-${k}]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset[k] === v));
      (api.onchange || []).forEach((f) => f(api.state)); requestAnimationFrame(place); setTimeout(place, 700); };
    api.set = set;
    api.bind = (root) => root.querySelectorAll('[data-layout],[data-icons],[data-sky]').forEach((b) => {
      if (b.tagName !== 'BUTTON') return; const k = ['layout', 'icons', 'sky'].find((x) => b.dataset[x] !== undefined);
      b.addEventListener('click', () => { set(k, b.dataset[k]); root.querySelectorAll(`[data-${k}]`).forEach((x) => x.setAttribute('aria-pressed', x.dataset[k] === api.state[k])); });
    });
    api.bind(desk);
    const look = desk.querySelector('.look'), lp = desk.querySelector('.lookpanel');
    look.addEventListener('click', () => { const on = lp.classList.toggle('open'); look.setAttribute('aria-expanded', on); place(); });
    api.reveal = (on) => { desk.classList.toggle('revealed', on === undefined ? !desk.classList.contains('revealed') : on); api.onreveal && api.onreveal(desk.classList.contains('revealed')); };
    api.zones = () => [...desk.querySelectorAll('.wzone')];
    new ResizeObserver(place).observe(desk); requestAnimationFrame(place);
    if (o.widgets) o.widgets(api);
    return api;
  }

  // scale a 1280x760 desk to its container width (layout px stay 1280 wide)
  function fit(wrap, desk) {
    const W = desk.offsetWidth || 1280, H = desk.offsetHeight || 760;
    const f = () => { const s = wrap.clientWidth / W; desk.style.transform = `scale(${s})`; desk.style.transformOrigin = '0 0'; wrap.style.height = H * s + 'px'; };
    f(); new ResizeObserver(f).observe(wrap);
  }

  window.TaraDesk = { mount, fit, icon, placeIn, SKIES, LAYOUTS, ICONS, seg };
})();
