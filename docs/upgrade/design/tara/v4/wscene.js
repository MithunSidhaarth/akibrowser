/* TARA v4 · WScene (Dev 3): the one iframe builder for the approved widget pages, and the phase/mode wire.
   Each widget is a first-party page (../v3/w-*.html, embed mode ?bare=1) in its own iframe, so it stays live.
     WScene.place(container, [{name, size, x, y, q}], {phase, mode, eager})   absolute-placed set (hero plate, desk zones)
     WScene.fill(api, {phase, mode})                                       TaraDesk hook: fills the Library/Shelves .wzone
     WScene.setPhase('dawn'|'day'|'dusk'|'night', hour?)   WScene.setMode('dark'|'light')   (hour 0..24 is read by Day arc only)
   Phase and mode go to the pages by postMessage ({taraPhase}/{taraMode}); the page re-styles in place, so a phase
   change never reloads an iframe. sync.mjs rewrites ../v3/ to widgets/ for the production site.
   name = page name without "w-" (dayarc, nowplaying, mostused, focus, countdown, month, clock, system); q = extra query. */
(() => {
  const BASE = '../v3/', PAD = [22, 22, 34];                        // the bare-mode stage padding (left/right, top, bottom: room for the shadow)
  const SIZE = { sm: [132, 132], md: [392, 168], lg: [392, 360] };   // kit sizes; slots below use the kit gutter (12)
  const TITLE = { dayarc: 'Day arc', nowplaying: 'Now playing', mostused: 'Most used', focus: 'Focus timer', countdown: 'Countdown', month: 'Month', clock: 'Clock', system: 'System glance' };
  /* Library = a 392 column, Shelves = 796 wide (Designer, 2026-12-31) */
  const ZONES = {
    library: [{ name: 'dayarc', size: 'md', x: 0, y: 0 }, { name: 'nowplaying', size: 'md', x: 0, y: 180 }, { name: 'clock', size: 'sm', x: 0, y: 360 }, { name: 'focus', size: 'sm', x: 144, y: 360 }],
    shelves: [{ name: 'month', size: 'md', x: 0, y: 0 }, { name: 'countdown', size: 'md', x: 404, y: 0 }, { name: 'system', size: 'sm', x: 0, y: 180 }, { name: 'mostused', size: 'sm', x: 144, y: 180 }],
  };
  const all = new Set();
  const cur = { phase: 'dawn', mode: 'dark', hour: null };

  function frame({ name, size = 'md', x = 0, y = 0, q = '' }, o) {
    const [w, h] = SIZE[size], f = document.createElement('iframe');
    f.className = 'wframe';
    f.title = `${TITLE[name] || name} widget, sample data`;
    f.loading = o.eager ? 'eager' : 'lazy';
    f.style.cssText = `left:${x - PAD[0]}px;top:${y - PAD[1]}px;width:${w + PAD[0] * 2}px;height:${h + PAD[1] + PAD[2]}px`;
    f.src = `${BASE}w-${name}.html?bare=1&mat=baked&z=${size}&w=${o.phase || cur.phase}&m=${o.mode || cur.mode}${q ? '&' + q : ''}`;
    /* a lazy frame may load after a phase change: give it the current phase and mode once it is ready */
    f.addEventListener('load', () => f.contentWindow && f.contentWindow.postMessage({ taraPhase: cur.phase, taraMode: cur.mode, ...(cur.hour == null ? {} : { taraHour: cur.hour }) }, '*'));
    all.add(f);
    return f;
  }
  function place(container, items, o = {}) {
    container.querySelectorAll('iframe.wframe').forEach((f) => { all.delete(f); f.remove(); });
    items.forEach((it) => container.append(frame(it, o)));
  }
  /* TaraDesk hook: fill the current layout's zone; refill when the layout changes */
  function fill(api, o = {}) {
    const go = () => {
      api.el.querySelectorAll('.wzone').forEach((z) => z.querySelectorAll('iframe.wframe').forEach((f) => { all.delete(f); f.remove(); }));
      const l = api.state.layout, z = api.el.querySelector(`.lay.${l} .wzone`);
      if (z && ZONES[l]) place(z, ZONES[l], o);
    };
    (api.onchange = api.onchange || []).push((s) => { if (s.layout !== go.l) { go.l = s.layout; go(); } });
    go.l = api.state.layout; go();
  }
  /* targetOrigin '*': the payload is only a phase or mode name, and file:// pages have an opaque origin. Each page
     checks that the message comes from its parent and only accepts known values. */
  const send = (msg) => all.forEach((f) => { if (!f.isConnected) { all.delete(f); return; } f.contentWindow && f.contentWindow.postMessage(msg, '*'); });
  function setPhase(p, hour) { const hc = hour != null && hour !== cur.hour; if (p === cur.phase && !hc) return; cur.phase = p; if (hour != null) cur.hour = hour; send({ taraPhase: p, ...(cur.hour == null ? {} : { taraHour: cur.hour }) }); }
  function setMode(m) { if (m === cur.mode) return; cur.mode = m; send({ taraMode: m }); }
  window.WScene = { place, fill, setPhase, setMode, ZONES, SIZE };
})();
