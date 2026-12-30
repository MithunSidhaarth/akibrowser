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
    if (calm || Q.has('noloader')) { L.remove(); html.classList.remove('is-loading'); return done(); }
    const n = $('#ldn'), star = $('.ld-star path'), words = $$('.ld-words i'), strips = $$('.strips i'), len = star.getTotalLength();
    gsap.set(words, { yPercent: 115 }); gsap.set(star, { strokeDasharray: len, strokeDashoffset: len, fill: 'rgba(255,61,18,0)' });
    const ready = Promise.all([document.fonts.ready, document.readyState === 'complete' ? 1 : new Promise((r) => addEventListener('load', r))]);
    const o = { v: 0 }; let gone = false;
    const exit = () => { if (gone) return; gone = true; tl.kill();
      const x = gsap.timeline();
      x.to($$('.ld-top,.ld-bot,.ld-mid,.ld-words', L), { opacity: 0, duration: .25, ease: 'power1.out' })
       .to(strips, { yPercent: -101, duration: .95, ease: 'expo.inOut', stagger: { each: .06, from: 'edges' } }, .12)
       .add(done, .5).add(() => { L.remove(); html.classList.remove('is-loading'); }, 1.4); };
    const tl = gsap.timeline({ onComplete: () => ready.then(exit) });
    tl.to(o, { v: 100, duration: 2.0, ease: 'power2.inOut', onUpdate: () => { n.textContent = String(Math.round(o.v)).padStart(3, '0'); } }, 0)
      .from($$('.ld-top span,.ld-bot .mono', L), { opacity: 0, y: 8, stagger: .12, duration: .5 }, .1)
      .to(star, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.inOut' }, .2)
      .to(star, { fill: 'rgba(255,61,18,1)', duration: .4 }, 1.1)
      .to(words[0], { yPercent: 0, duration: .7, ease: 'power3.out' }, 1.15)
      .to(words[1], { yPercent: 0, duration: .7, ease: 'power3.out' }, 1.3)
      .to({}, { duration: .25 });
    L.addEventListener('click', () => { tl.progress(1); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') tl.progress(1); }, { once: true });
  }

  /* ---- halftone field: printed dots that swell under the pointer (canvas 2D, only while moving, pauses off-screen) ---- */
  function halftone() {
    const cv = $('canvas.halftone'); if (!cv || calm) return; const g = cv.getContext('2d'); const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let W, H, gap = 18, mx = -999, my = -999, sx = -999, sy = -999, heat = 0, vis = true, raf = 0;
    const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); };
    const draw = () => { g.clearRect(0, 0, W, H); g.fillStyle = '#0f0e0c';
      for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) {
        const lx = 1 - Math.hypot(x - W * .86, y - H * .12) / (W * .8), base = Math.max(0, lx) * 1.5 + .5;   // a soft "light" from the top right
        const d = Math.hypot(x - sx, y - sy), r = base + heat * Math.max(0, 1 - d / 190) ** 2 * 7;
        if (r > .3) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); } } };
    const loop = () => { sx += (mx - sx) * .14; sy += (my - sy) * .14; heat *= .96; draw(); raf = (heat > .02 && vis) ? requestAnimationFrame(loop) : 0; };
    const kick = () => { if (!raf && vis) raf = requestAnimationFrame(loop); };
    $('.hero').addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (sx < -900) { sx = mx; sy = my; } heat = 1; kick(); });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(cv); new ResizeObserver(size).observe(cv); size();
  }

  /* ---- split-flap word + the Alt + Space keys ---- */
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function flapInit() {
    const el = $('#flap'), note = $('#flapnote'); if (!el) return;
    const W = [['name', 'type “mus”, find Music'], ['initials', 'type “ds”, find Draw Studio'], ['letters', 'type “phtgl”, find Photo Gallery'], ['intent', 'type “edit a photo”, find Photos']], N = 8;
    el.innerHTML = '<span class="fc"></span>'.repeat(N); const cells = [...el.children]; let i = 0;
    const set = (txt, anim) => { const t = txt.toUpperCase().padEnd(N, ' ');
      cells.forEach((c, k) => { if (!anim || calm) { c.textContent = t[k].trim(); return; } let s = 0; const max = 5 + k * 2;
        const id = setInterval(() => { s++; c.textContent = s >= max ? t[k].trim() : CH[(Math.random() * CH.length) | 0]; if (s >= max) clearInterval(id); }, 42); }); };
    const go = (n) => { i = n === undefined ? (i + 1) % W.length : n; set(W[i][0], true); note.textContent = W[i][1]; el.setAttribute('aria-label', W[i][0]); };
    set(W[0][0], false);
    const press = () => { $$('[data-k]').forEach((k) => { k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 170); }); go(); };
    $$('[data-k]').forEach((k) => k.addEventListener('click', press));
    addEventListener('keydown', (e) => { if (e.altKey && e.code === 'Space') { e.preventDefault(); press(); } });
    if (!calm) setInterval(() => { if (!document.hidden) go(); }, 3600);
  }

  /* ---- hero choreography ---- */
  function heroIn() {
    if (calm) return;
    const t = gsap.timeline({ defaults: { ease: 'expo.out' } });
    t.from('.hero h1 .ln > span', { yPercent: 112, duration: 1.25, stagger: .11 }, 0)
     .from('.hero .meta', { opacity: 0, y: 10, duration: .8 }, .2)
     .from('.nav', { opacity: 0, duration: .8 }, .3)
     .from('.stamp', { scale: .2, rotate: -140, opacity: 0, duration: 1.4, ease: 'back.out(1.4)' }, .5)
     .from('.hero .row > *', { opacity: 0, y: 24, duration: .9, stagger: .1 }, .55)
     .from('.ticket', { y: 120, rotate: -8, opacity: 0, duration: 1.3 }, .7)
     .from('.hero h1 .star', { scale: 0, rotate: -90, duration: .9, ease: 'back.out(2)' }, .9);
  }

  /* ---- smooth scroll + scroll-driven bits (later scenes register here) ---- */
  function scroll() {
    if (calm) return; gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: .09, wheelMultiplier: .95 }); window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    gsap.to('.hero h1', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.stamp svg', { rotate: '+=180', ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.ticket', { yPercent: -18, rotate: 3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    $$('.nav nav a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: 0, duration: 1.4 }); } }));
    (window.AKI.scenes || []).forEach((f) => f(gsap, ScrollTrigger));
  }

  flapInit(); halftone(); scroll();
  gsap.set('.hero h1 .ln > span, .hero .meta, .hero .row > *, .stamp, .ticket, .nav', { opacity: calm ? 1 : 0 });
  loader(() => { if (!calm) gsap.set('.hero h1 .ln > span, .hero .meta, .hero .row > *, .stamp, .ticket, .nav', { clearProps: 'opacity' }); heroIn(); });
})();
