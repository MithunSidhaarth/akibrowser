/* TARA v4 · AlmanacDesk
   Mounts the Round-1 Tara drawer (../tara.js, 1280x760) on a warm sky and fills its widget zones with the
   approved v3 widget pages (../v3/w-*.html?bare=1), each in its own iframe so every widget is live.
   One call per desk:  const d = AlmanacDesk.mount(el, { layout:'library', hour:6, mode:'dark' })
     d.setHour(h)      0-24, smooth sky colours, widgets re-source when the phase changes (dawn/day/dusk/night)
     d.setLayout(l)    'library' | 'shelves'
     d.setMode(m)      'dark' | 'light' (pane material)
     d.sweep(cb)       plays a 24 h sky sweep once, calls cb(h) each frame, resolves when done
   Illustration only: stand-in apps, sample widget data. The widget pages are first-party, same folder tree; no
   network, no third-party content. If you ever embed pages you do not own, add a sandbox attribute. */
(() => {
  const PAD = 22;
  /* sky colours per phase (top, mid, glow) and the hour each one is "at" */
  const SK = { night: ['#05080d', '#0e1620', '#1a2736'], dawn: ['#24344f', '#d9926a', '#f3d8a6'], day: ['#3f7cbe', '#8ab8de', '#d6e8f0'], dusk: ['#1d2a44', '#c96a4e', '#ffaa5a'] };
  const KEY = [[0, 'night'], [4.5, 'night'], [6.5, 'dawn'], [11, 'day'], [16, 'day'], [18.5, 'dusk'], [21, 'night'], [24, 'night']];
  const HOUR = { dawn: 'dawn', day: 'noon', dusk: 'golden', night: 'night' };      // Day-arc preset names
  const TARA_SKY = { dawn: 'dawn', day: 'day', dusk: 'sunset', night: 'night' };   // TaraDesk sky keys
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixc = (a, b, k) => 'rgb(' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k)).join(',') + ')';
  const phaseOf = (h) => (h >= 5 && h < 9.5 ? 'dawn' : h >= 9.5 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night');
  const label = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };
  const fmt = (h) => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  function colours(h) {
    let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++;
    const [h0, p0] = KEY[i], [h1, p1] = KEY[i + 1], k = Math.min(1, Math.max(0, (h - h0) / (h1 - h0 || 1)));
    return [0, 1, 2].map((q) => mixc(SK[p0][q], SK[p1][q], k));
  }
  /* widget pages: file, size, [w,h] */
  const W = { nowplaying: ['w-nowplaying.html', 'md', 392, 168], dayarc: ['w-dayarc.html', 'md', 392, 168], focus: ['w-focus.html', 'sm', 132, 132], countdown: ['w-countdown.html', 'sm', 132, 132],
    mostuseds: ['w-mostused.html', 'sm', 132, 132], mostusedm: ['w-mostused.html', 'md', 392, 168], monthl: ['w-month.html', 'lg', 392, 360], clocks: ['w-clock.html', 'sm', 132, 132], systems: ['w-system.html', 'sm', 132, 132] };
  const PLACE = {
    library: [['nowplaying', 0, 0], ['dayarc', 0, 184], ['focus', 0, 368], ['countdown', 140, 368], ['mostuseds', 280, 368]],
    shelves: [['nowplaying', 0, 0], ['dayarc', 408, 0], ['monthl', 0, 184], ['focus', 408, 184], ['clocks', 556, 184], ['mostusedm', 408, 332], ['systems', 704, 184]],
  };
  const BASE = '../v3/';

  function mount(el, o = {}) {
    const st = { layout: o.layout || 'library', hour: o.hour == null ? 6 : o.hour, mode: o.mode || 'dark', phase: null, tmr: 0 };
    el.classList.add('adesk');
    /* panel labels are not document headings; patch them the moment they are inserted (before any paint), not after mount */
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.tagName === 'H4') n.setAttribute('role', 'presentation'); n.querySelectorAll && n.querySelectorAll('h4').forEach((h) => h.setAttribute('role', 'presentation')); } }))).observe(el, { childList: true, subtree: true });
    const desk = TaraDesk.mount(el, { layout: st.layout, icons: 'glass', sky: TARA_SKY[phaseOf(st.hour)], windows: true });
    TaraDesk.fit(el, desk.el);
    /* the engine emits h4 headings; they are panel labels, not document sections, so they carry no heading role */
    desk.el.querySelectorAll('h4').forEach((h) => { h.setAttribute('role', 'presentation'); });
    const paint = () => { const c = colours(st.hour), d = desk.el; d.style.setProperty('--c1', c[0]); d.style.setProperty('--c2', c[1]); d.style.setProperty('--c3', c[2]); d.style.setProperty('--glow', 'rgba(255,230,190,.5)'); };
    function fill() {
      const zone = (l) => desk.el.querySelector('.lay.' + l + ' .wzone');
      ['library', 'shelves'].forEach((l) => { const z = zone(l); if (z) z.innerHTML = ''; });
      const z = zone(st.layout); if (!z) return;
      z.innerHTML = PLACE[st.layout].map(([k, x, y]) => {
        const [f, sz, w, h] = W[k], p = st.phase;
        const q = `bare=1&z=${sz}&w=${p}&m=${st.mode}&${/clock|system/.test(f) ? '' : 'p=play&'}h=${HOUR[p]}`;
        return `<iframe class="w" tabindex="-1" scrolling="no" title="${k.replace(/[sml]$/, '')} widget (sample data)" loading="eager" style="left:${x - PAD}px;top:${y - PAD}px;width:${w + PAD * 2}px;height:${h + PAD + 34}px" src="${BASE}${f}?${q}"></iframe>`;
      }).join('');
    }
    const refill = (now) => { clearTimeout(st.tmr); st.tmr = setTimeout(fill, now ? 0 : 260); };
    function setHour(h) {
      st.hour = ((h % 24) + 24) % 24; paint();
      const p = phaseOf(st.hour);
      if (p !== st.phase) { st.phase = p; desk.set('sky', TARA_SKY[p]); paint(); refill(); }
      if (o.onHour) o.onHour(st.hour, p);
    }
    st.phase = phaseOf(st.hour); paint(); fill();
    /* the drawer's glass panes each draw their patch of the sky: re-place after layout/fonts settle */
    setTimeout(() => TaraDesk.placeIn(desk.el), 300);
    return {
      el: desk.el, get hour() { return st.hour; }, get phase() { return st.phase; },
      setHour,
      setLayout(l) { st.layout = l; desk.set('layout', l); fill(); setTimeout(() => TaraDesk.placeIn(desk.el), 120); },
      setMode(m) { st.mode = m; refill(true); },
      sweep(cb, secs = 4.2) {
        return new Promise((res) => {
          const from = st.hour, t0 = performance.now();
          const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);     // in-out cubic
          const step = (now) => { const t = Math.min(1, (now - t0) / (secs * 1000)); const h = from + 24 * ease(t);
            paint2(h); if (cb) cb(h % 24); if (t < 1) requestAnimationFrame(step); else { setHour(from); res(); } };
          /* during the sweep only the colours move; widgets stay put (one re-source at the end) */
          const paint2 = (h) => { st.hour = h % 24; paint(); const pp = phaseOf(st.hour); if (pp !== st.phase) { st.phase = pp; desk.set('sky', TARA_SKY[pp]); paint(); } };
          requestAnimationFrame(step);
        });
      },
    };
  }
  window.AlmanacDesk = { mount, phaseOf, label, fmt };
})();
