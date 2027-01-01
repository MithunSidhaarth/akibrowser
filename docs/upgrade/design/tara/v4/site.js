/* TARA v2 site. GSAP + ScrollTrigger + Lenis, self-hosted (vendor/). No network, no WebGL.
   Perf budget: < 450 KB transferred (fonts 220 KB, JS ~50 KB gz), 60 fps scroll on a mid laptop,
   canvas effects pause off-screen. Fallbacks: prefers-reduced-motion and low-power (<=2 cores, <=2 GB, save-data)
   skip the loader choreography, Lenis, and the canvas; content stays complete and readable. */
(() => {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const html = document.documentElement;
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = navigator.hardwareConcurrency <= 2 || navigator.deviceMemory <= 2 || (navigator.connection && navigator.connection.saveData);
  const calm = rm || low;                       // calm = no choreography, everything still visible
  const Q = new URLSearchParams(location.search);
  window.AKI = Object.assign(window.AKI || {}, { rm, low, calm });

  /* ---- loader: an authored intro that sets the concept (star drawn, the two lines, a counter tied to real readiness) ---- */
  function loader(done) {
    const L = $('#loader');
    let seen = false; try { seen = sessionStorage.getItem('tara-seen') === '1'; sessionStorage.setItem('tara-seen', '1'); } catch (e) {}
    if (calm || Q.has('noloader') || seen) { L.remove(); html.classList.remove('is-loading'); return done(); }
    const n = $('#ldn'), star = $('.ld-star path'), words = $$('.ld-words i'), strips = $$('.strips i'), len = star.getTotalLength();
    gsap.set(words, { yPercent: 115 }); gsap.set(star, { strokeDasharray: len, strokeDashoffset: len, fill: 'rgba(255,61,18,0)' });
    const ready = Promise.all([document.fonts.ready, document.readyState === 'complete' ? 1 : new Promise((r) => addEventListener('load', r))]);
    const o = { v: 0 }; let gone = false;
    const exit = () => { if (gone) return; gone = true; tl.kill();
      const x = gsap.timeline();
      x.to($$('.ld-top,.ld-bot,.ld-mid,.ld-words', L), { opacity: 0, duration: .25, ease: 'power1.out' })
       .to(strips, { yPercent: -101, duration: .55, ease: 'expo.inOut', stagger: { each: .035, from: 'edges' } }, .08)
       .add(done, .3).add(() => { L.remove(); html.classList.remove('is-loading'); }, .85); };
    const tl = gsap.timeline({ onComplete: () => ready.then(exit) });
    tl.to(o, { v: 100, duration: .75, ease: 'power2.inOut', onUpdate: () => { n.textContent = String(Math.round(o.v)).padStart(3, '0'); } }, 0)
      .from($$('.ld-top span,.ld-bot .mono', L), { opacity: 0, y: 8, stagger: .06, duration: .3 }, 0)
      .to(star, { strokeDashoffset: 0, duration: .45, ease: 'power2.inOut' }, .05)
      .to(star, { fill: 'rgba(255,61,18,1)', duration: .2 }, .4)
      .to(words[0], { yPercent: 0, duration: .4, ease: 'power3.out' }, .35)
      .to(words[1], { yPercent: 0, duration: .4, ease: 'power3.out' }, .45)
      .to({}, { duration: .05 });
    L.addEventListener('click', () => { tl.progress(1); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') tl.progress(1); }, { once: true });
  }

  /* ---- smooth scroll + scroll-driven bits (later scenes register here) ---- */
  function scroll() {
    if (calm) return; gsap.registerPlugin(ScrollTrigger);
    /* Phones (860 px and under): native scroll, no Lenis, no pinned scenes (scenes.js shows each scene's end state and fades it in). */
    window.AKI.phone = matchMedia('(max-width:860px)').matches;
    if (!window.AKI.phone) {
      const lenis = new Lenis({ lerp: .09, wheelMultiplier: .95 }); window.lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      $$('.nav .links a[href^="#"], .menu a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: 0, duration: 1.4 }); } }));
    }
    /* Build the pinned scenes when the browser is idle, not during first paint: the hero image paints first (LCP). ponytail: pins appear up to 1.5 s late, only matters if someone scrolls in that window. */
    (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(() => (window.AKI.scenes || []).forEach((f) => f(gsap, ScrollTrigger)), { timeout: 1500 });
  }

  /* ---- nav: active link per scene, mobile overlay menu (Esc closes, focus returns, scroll locked) ---- */
  function navInit() {
    const btn = $('#menubtn'), menu = $('#menu'); if (!btn) return;
    const open = (v) => { menu.hidden = !v; btn.setAttribute('aria-expanded', v); html.classList.toggle('menu-open', v); if (window.lenis) v ? lenis.stop() : lenis.start();
      btn.firstElementChild.textContent = v ? 'Close' : 'Menu'; if (v) menu.querySelector('a').focus(); else btn.focus(); };
    btn.addEventListener('click', () => open(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) { open(false); } });
    addEventListener('keydown', (e) => { if (menu.hidden) return;
      if (e.key === 'Escape') open(false);
      if (e.key === 'Tab') { const f = [btn, ...menu.querySelectorAll('a')], i = f.indexOf(document.activeElement); const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1); f[n].focus(); e.preventDefault(); } });
    matchMedia('(min-width: 861px)').addEventListener('change', (m) => { if (m.matches && !menu.hidden) open(false); });
    const links = $$('.nav .links a'); const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => { const a = map.get(e.target.id); if (a && e.isIntersecting) { links.forEach((l) => l.classList.remove('on')); a.classList.add('on'); } }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const t = document.getElementById(id); if (t) io.observe(t); });
  }

  /* ---- the live drawer: hero (sky sweeps through one day on load, then it is yours) + widgets scene ---- */
  function bindDock(d, ids, extra) {
    const sl = $(ids.sl), clk = $(ids.clk), ph = $(ids.ph);
    const show = (h) => { clk.textContent = AlmanacDesk.fmt(h); ph.textContent = AlmanacDesk.label[AlmanacDesk.phaseOf(h)]; };
    sl.addEventListener('input', () => { const h = +sl.value; d.setHour(h); show(h); sl.setAttribute('aria-valuetext', AlmanacDesk.fmt(h) + ', ' + AlmanacDesk.label[AlmanacDesk.phaseOf(h)].toLowerCase()); });
    if (extra) extra(d);
    return show;
  }
  function deskInit() {
    if (typeof AlmanacDesk === 'undefined') return;
    /* widgets scene: mounted when it is near, so the hero loads first */
    const wf = $('#widFig'); if (!wf) return; let wd = null;
    const mountW = () => { if (wd) return; wd = AlmanacDesk.mount($('#widDesk'), { layout: 'library', hour: 5.5 });
      bindDock(wd, { sl: '#wSl', clk: '#wClk', ph: '#wPh' }, (dd) => {
        $$('[data-l]', wf).forEach((b) => b.addEventListener('click', () => { dd.setLayout(b.dataset.l); $$('[data-l]', wf).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
        $$('[data-m]', wf).forEach((b) => b.addEventListener('click', () => { dd.setMode(b.dataset.m); $$('[data-m]', wf).forEach((x) => x.setAttribute('aria-pressed', x === b)); })); }); };
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { mountW(); o.disconnect(); } }, { rootMargin: '900px 0px' }).observe(wf);
  }

  navInit(); deskInit(); scroll();
  loader(() => { window.AKI.ready = true; dispatchEvent(new Event('tara:ready')); /* the loader hid the scrollbar while scenes were measured; measure again now that it is back, so pinned scenes are not 15 px too wide */ });
/* Pinned scenes were measured while the loader hid the scrollbar. When the page width changes (scrollbar appears), measure again, or every pin stays 15 px too wide and the page scrolls sideways. */
(() => { let w = document.documentElement.clientWidth, t; if (!window.ResizeObserver || !window.ScrollTrigger) return; new ResizeObserver(() => { const n = document.documentElement.clientWidth; if (n === w) return; w = n; clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 120); }).observe(document.documentElement); })();
})();

/* real-capture strip: switch the time of day */
(function(){const img=document.getElementById('realimg');if(!img||document.documentElement.dataset.realStrip!=='on')return;img.src=img.dataset.src;const NAMES={dawn:'dawn',day:'midday',dusk:'golden hour in the evening',night:'night'};
 document.querySelectorAll('.realseg button').forEach(b=>b.addEventListener('click',()=>{const p=b.dataset.p;img.src='real/lib-'+p+'.webp';img.alt='Screenshot of the Tara app at '+NAMES[p]+': eight folders of apps on the left, five widgets in a column on the right. Example information.';document.querySelectorAll('.realseg button').forEach(x=>x.setAttribute('aria-pressed',x===b))}))})();

/* download URL, single source of truth — hero link + ticket button share it (cannot drift) */
(function(){const DL='https://github.com/MithunSidhaarth/tara/releases/download/v0.1.1/TaraSetup.exe';document.querySelectorAll('[data-dl]').forEach((a)=>{a.href=DL;});})();
