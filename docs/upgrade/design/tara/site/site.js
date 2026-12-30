/* Tara site behaviour. Plain JS, no network, no timers except the search demo's typing.
   Components: [data-desk] mini desks, #hero (draggable windows + Alt+Space), #scrub (24 h sky),
   #sdemo (canned search), #icons (3 icon styles). All demo data is canned. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  // --- mini desks: <div class="fitw" data-desk="shelves" data-icons="glass" data-sky="dusk">
  const desks = {};
  $$('[data-desk]').forEach((w) => {
    const d = TaraDesk.mount(w, { layout: w.dataset.desk, icons: w.dataset.icons || 'glass', sky: w.dataset.sky || 'day', widgets: w.dataset.widgets ? (a) => Widgets.onDesk(a, +w.dataset.widgets) : null });
    d.el.querySelector('.look').tabIndex = -1; TaraDesk.fit(w, d.el); desks[w.id || w.dataset.desk] = d;
  });

  // --- hero
  const hw = $('#hero');
  if (hw) {
    const small = () => hw.clientWidth < 760;
    const d = TaraDesk.mount(hw, { layout: 'library', icons: 'glass', sky: 'dawn', hero: true, windows: true });
    window.heroDesk = d; const el = d.el;
    // desktop: scale to width. phone: scale 0.5 and crop to the middle so icons stay legible
    const fit = () => { const w = hw.clientWidth, s = small() ? 0.5 : w / 1280; el.style.transformOrigin = '0 0'; el.style.transform = `scale(${s})`;
      el.style.left = small() ? -(1280 * s - w) / 2 + 'px' : '0'; hw.style.height = 760 * s + 'px'; };
    fit(); new ResizeObserver(fit).observe(hw);
    el.insertAdjacentHTML('beforeend', '<div class="hint" id="hint">Drag a window away. Tara is underneath.</div>');
    const hint = $('#hint');
    // drag windows
    $$('.win', el).forEach((win) => {
      let sx, sy, ox = 0, oy = 0, on = false;
      win.addEventListener('pointerdown', (e) => { on = true; sx = e.clientX; sy = e.clientY; win.classList.add('drag'); win.setPointerCapture(e.pointerId); hint.classList.add('off'); });
      win.addEventListener('pointermove', (e) => { if (!on) return; const s = parseFloat(el.style.transform.slice(6)) || 1;
        win.style.setProperty('--dx', ox + (e.clientX - sx) / s + 'px'); win.style.setProperty('--dy', oy + (e.clientY - sy) / s + 'px'); });
      const up = (e) => { if (!on) return; on = false; win.classList.remove('drag'); const s = parseFloat(el.style.transform.slice(6)) || 1; ox += (e.clientX - sx) / s; oy += (e.clientY - sy) / s; };
      win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up); win.reset = () => { ox = oy = 0; win.style.setProperty('--dx', '0px'); win.style.setProperty('--dy', '0px'); };
    });
    const rb = $('#reveal'), pb = $('#putback');
    d.onreveal = (on) => { rb.setAttribute('aria-pressed', on); };
    rb.addEventListener('click', () => { hint.classList.add('off'); d.reveal(); });
    pb && pb.addEventListener('click', () => { d.reveal(false); $$('.win', el).forEach((w) => w.reset()); hint.classList.remove('off'); });
    addEventListener('keydown', (e) => { if (e.altKey && e.code === 'Space') { e.preventDefault(); hint.classList.add('off'); d.reveal(); } if (e.key === 'Escape') d.reveal(false); });
    d.bind($('.stagebar'));
    const q = new URLSearchParams(location.search);
    ['layout', 'icons', 'sky'].forEach((k) => q.get(k) && d.set(k, q.get(k)));
    if (q.get('revealed')) d.reveal(true);
    if (q.get('drag')) { $$('.win', el)[0].style.setProperty('--dx', '-90px'); $$('.win', el)[0].style.setProperty('--dy', '-40px'); $$('.win', el)[1].style.setProperty('--dx', '300px'); $$('.win', el)[1].style.setProperty('--dy', '90px'); hint.classList.add('off'); }
    // tilt: eases flat as you scroll, leans a little toward the pointer
    const tilt = $('.tilt'); let px = 0;
    const upd = () => { const y = Math.min(1, scrollY / 500); tilt.style.setProperty('--rx', 8 * (1 - y) + 'deg'); tilt.style.setProperty('--ry', px * 2.2 + 'deg'); };
    if (!reduce) { addEventListener('scroll', upd, { passive: true }); tilt.parentElement.addEventListener('pointermove', (e) => { const r = tilt.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - 0.5; upd(); }); upd(); }
    else tilt.style.setProperty('--rx', '0deg');
    // layout cards on the page call this
    window.tryLayout = (l) => { d.set('layout', l); d.reveal(true); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); };
  }
  $$('[data-try]').forEach((b) => b.addEventListener('click', () => window.tryLayout && tryLayout(b.dataset.try)));

  // --- icon styles: three small desks each with one glass pane
  $$('.iconbox').forEach((b) => { const st = b.dataset.icons; b.classList.add('desk'); b.dataset.sky = b.dataset.sky || 'sunset'; b.dataset.icons = st;
    b.innerHTML = `<div class="sky"><div class="orb"></div><div class="cloud c1"></div></div><section class="glass" style="position:absolute;left:24px;right:24px;top:24px;bottom:24px;padding:18px 20px"><div class="t" style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;font-weight:600;color:rgba(255,255,255,.86)">${b.dataset.label}</div><div class="apps" style="grid-template-columns:repeat(4,64px);margin-top:14px;justify-content:space-between">${['Browser', 'Mail', 'Notes', 'Music', 'Code', 'Photos', 'Files', 'Camera'].map(TaraDesk.icon).join('')}</div></section>`;
    TaraDesk.placeIn(b); });

  // --- 24 h sky scrubber
  const sc = $('#scrub');
  if (sc) {
    const d = TaraDesk.mount(sc, { layout: 'library', icons: 'glass', sky: 'day', widgets: null }); TaraDesk.fit(sc, d.el); d.el.classList.add('scrubbing');
    const N = [[7, 11, 30], [21, 34, 76], [44, 48, 104]], DA = [[90, 74, 156], [229, 143, 168], [255, 199, 154]], DY = [[63, 143, 230], [127, 188, 242], [207, 230, 248]], SS = [[59, 58, 140], [216, 95, 124], [255, 158, 94]];
    const K = [[0, N, 1], [5, N, 1], [6.5, DA, .25], [9.5, DY, 0], [15.5, DY, 0], [18, SS, .15], [19.8, N, .9], [21, N, 1], [24, N, 1]];
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const range = $('#hour'), out = $('#hourout'), phase = $('#phase');
    const set = (m) => { const h = m / 60; let i = 0; while (K[i + 1][0] < h) i++; const [h0, c0, s0] = K[i], [h1, c1, s1] = K[i + 1], t = (h - h0) / (h1 - h0);
      [0, 1, 2].forEach((k) => d.el.style.setProperty('--c' + (k + 1), `rgb(${mix(c0[k], c1[k], t)})`));
      d.el.style.setProperty('--stars', s0 + (s1 - s0) * t);
      const night = h < 5.5 || h >= 19.5, f = night ? ((h - 19 + 24) % 24) / 10.5 : (h - 5.5) / 14;
      d.el.dataset.sky = night ? 'night' : 'day'; d.el.style.setProperty('--glow', night ? 'rgba(150,170,255,.35)' : 'rgba(255,214,170,.6)');
      d.el.style.setProperty('--sunx', 120 + 1040 * Math.min(1, f) + 'px'); d.el.style.setProperty('--suny', 600 - Math.sin(Math.PI * Math.min(1, f)) * 480 + 'px');
      out.textContent = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
      phase.textContent = night ? 'Night' : h < 8 ? 'Dawn' : h < 16.5 ? 'Day' : 'Sunset'; };
    range.addEventListener('input', () => set(+range.value)); set(+range.value);
  }

  // --- canned search demo
  const sd = $('#sdemo');
  if (sd) {
    sd.classList.add('desk'); sd.dataset.sky = 'dawn'; sd.dataset.icons = 'glass';
    sd.innerHTML = `<div class="sky"><div class="orb"></div><div class="cloud c1"></div><div class="cloud c2"></div></div><div class="glass sbar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span class="tx" id="qtx"></span><span class="caret"></span></div><div class="glass res" id="qres"></div>`;
    const Q = { name: ['mus', [['Music', 'Name']]], init: ['ds', [['Draw', 'Initials: Draw Studio'], ['Docs', 'Initials: Doc Sheets']]], order: ['phtgl', [['Photos', 'Letters in order: Photo Gallery']]], intent: ['edit a photo', [['Photos', 'What you want to do'], ['Draw', 'What you want to do']]] };
    const res = $('#qres'), tx = $('#qtx');
    // result row markup: icon + name + reason
    const row = (n, why) => `<div class="r"><div class="ic" style="--h:${(TaraDesk.icon(n).match(/--h:(\d+)/) || [0, 210])[1]}">${TaraDesk.icon(n).match(/<svg[\s\S]*?<\/svg>/)[0]}</div><span class="nm">${n}</span><small>${why}</small></div>`;
    const show2 = (k) => { const [q, r] = Q[k]; $$('.chips button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === k));
      const go = (n) => { tx.textContent = q.slice(0, n); if (n < q.length) setTimeout(() => go(n + 1), 70); }; reduce ? (tx.textContent = q) : go(0);
      res.innerHTML = r.map(([n, why]) => row(n, why)).join(''); TaraDesk.placeIn(sd); };
    $$('.chips button').forEach((b) => b.addEventListener('click', () => show2(b.dataset.q)));
    show2(new URLSearchParams(location.search).get('q') || 'init'); TaraDesk.fit(sd.parentElement, sd);
  }
})();
