/* TARA v2 scenes. Static builds run always (so calm / no-motion still shows everything);
   scroll choreography registers in AKI.scenes and runs only when motion is allowed. */
(() => {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const AKI = (window.AKI = window.AKI || {}); AKI.scenes = AKI.scenes || [];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.hardwareConcurrency <= 2 || navigator.deviceMemory <= 2 || (navigator.connection && navigator.connection.saveData);

  /* ===== shared sky keyframes (hours): used by the dial ===== */
  const N = [[7, 11, 30], [21, 34, 76], [44, 48, 104]], DA = [[36, 52, 79], [217, 146, 106], [243, 216, 166]], DY = [[63, 124, 190], [138, 184, 222], [214, 232, 240]], SS = [[43, 40, 78], [201, 106, 78], [255, 170, 90]];
  const K = [[0, N, 1], [5, N, 1], [6.5, DA, .2], [9.5, DY, 0], [15.5, DY, 0], [18, SS, .2], [19.8, N, .9], [21, N, 1], [24, N, 1]];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  /* ===== 02 layouts: 12 apps, 4 arrangements ===== */
  const plate = $('#plate'), TOK = ['Br', 'Ma', 'No', 'Mu', 'Co', 'Ph', 'Fi', 'Dr', 'Vi', 'Ca', 'Ch', 'Bk'];
  const LAY = {
    library: { n: 'Library', r: 'I', d: 'Glass groups, like an App Library.',
      tok: (i) => { const g = (i / 3) | 0, k = i % 3; return [[.07, .5][g % 2] + k * .088, [.22, .58][(g / 2) | 0]]; },
      pn: [[.045, .14, .31, .3], [.485, .14, .31, .3], [.045, .5, .31, .3], [.485, .5, .31, .3]] },
    shelves: { n: 'Shelves', r: 'II', d: 'Glass strips down both edges, leaving the middle free.',
      tok: (i) => (i < 6 ? [.048, .19 + i * .125] : [.89, .19 + (i - 6) * .125]), pn: [[.02, .15, .1, .8], [.88, .15, .1, .8], [.5, .5, 0, 0], [.5, .5, 0, 0]] },
    monolith: { n: 'Monolith', r: 'III', d: 'One tall frosted column.', tok: (i) => [.08 + (i % 3) * .1, .22 + ((i / 3) | 0) * .17], pn: [[.05, .15, .34, .8], [.5, .5, 0, 0], [.5, .5, 0, 0], [.5, .5, 0, 0]] },
    ribbon: { n: 'Ribbon', r: 'IV', d: 'A strip along the bottom.', tok: (i) => [.055 + i * .076, .8], pn: [[.03, .72, .94, .23], [.5, .5, 0, 0], [.5, .5, 0, 0], [.5, .5, 0, 0]] },
  };
  const ORDER = ['library', 'shelves', 'monolith', 'ribbon'];
  let toks = [], pns = [];
  if (plate) {
    TOK.forEach((t, i) => { const e = document.createElement('div'); e.className = 'tok' + (i < 3 ? ' fav' : ''); e.textContent = t; plate.appendChild(e); toks.push(e); });
    pns = $$('.pn', plate);
  }
  const placeLayout = (name) => { if (!plate) return; const L = LAY[name], w = plate.clientWidth, h = plate.clientHeight;
    toks.forEach((e, i) => { const [x, y] = L.tok(i); gsap.set(e, { x: x * w, y: y * h }); });
    pns.forEach((e, i) => { const [l, t, pw, ph] = L.pn[i]; gsap.set(e, { left: l * 100 + '%', top: t * 100 + '%', width: pw * 100 + '%', height: ph * 100 + '%', opacity: pw ? 1 : 0 }); }); };

  /* ===== 03 icon specimen ===== */
  const G = { web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 8l8 6 8-6"/>', note: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>', music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>', photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/>', files: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>' };
  const spec = $('#spec');
  if (spec) spec.innerHTML = [['glass', 'Glass', 'Glossy plates'], ['frost', 'Frost tint', 'Clear glass, lit'], ['mono', 'Mono', 'White symbols']].map(([c, n, s]) =>
    `<figure class="sp-${c}"><div class="glyphs">${Object.values(G).map((p) => `<div class="sp-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></div>`).join('')}</div><figcaption><b>${n}</b><span>${s}</span></figcaption></figure>`).join('');

  /* ===== 04 sky dial ===== */
  const ring = $('#ring'), dial = $('#dial'); let dragOff = 0, baseT = 5;
  if (ring) {
    let s = '<circle cx="300" cy="300" r="290" fill="#0f0e0c" stroke="#ece5d4" stroke-width="1.5"/><circle cx="300" cy="300" r="212" fill="none" stroke="#ece5d4" stroke-width="1"/>';
    for (let i = 0; i < 96; i++) { const a = i * 3.75, hr = i % 4 === 0, big = i % 16 === 0, r1 = 290, r2 = big ? 262 : hr ? 272 : 281; s += `<line x1="300" y1="${300 - r1}" x2="300" y2="${300 - r2}" stroke="${big ? '#ff3d12' : '#ece5d4'}" stroke-width="${big ? 3 : 1.2}" transform="rotate(${a} 300 300)"/>`; }
    for (let h = 0; h < 24; h += 3) s += `<text x="300" y="${300 - 236}" text-anchor="middle" transform="rotate(${h * 15} 300 300)">${String(h).padStart(2, '0')}</text>`;
    ring.innerHTML = s;
  }
  const setSky = (t) => { t = ((t % 24) + 24) % 24; let i = 0; while (K[i + 1][0] < t) i++; const [h0, c0, s0] = K[i], [h1, c1, s1] = K[i + 1], k = (t - h0) / (h1 - h0);
    const sk = $('#dial .sky'); [0, 1, 2].forEach((q) => sk.style.setProperty('--c' + (q + 1), `rgb(${mix(c0[q], c1[q], k)})`)); sk.style.setProperty('--st', s0 + (s1 - s0) * k);
    const night = t < 5.5 || t >= 19.5, f = night ? ((t - 19 + 24) % 24) / 10.5 : (t - 5.5) / 14, W = sk.clientWidth || 300, o = W * .22;
    const orb = $('#orb'); orb.style.setProperty('--ox', (W * (.06 + .72 * Math.min(1, f))) + 'px'); orb.style.setProperty('--oy', (W * (.74 - Math.sin(Math.PI * Math.min(1, f)) * .62)) + 'px'); orb.style.background = night ? '#e8ecff' : '#fff6d8';
    ring.style.transform = `rotate(${-t * 15}deg)`; const hh = Math.floor(t), mm = Math.floor((t % 1) * 60), txt = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    $('#clk').textContent = txt; $('#phase').textContent = (night ? 'Night' : t < 8 ? 'Dawn' : t < 16.5 ? 'Day' : 'Sunset') + ' · drag the dial'; dial.setAttribute('aria-valuenow', t.toFixed(2)); dial.setAttribute('aria-valuetext', txt); };
  if (dial) {
    setSky(5);
    const ang = (e) => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
    let last = 0, on = false;
    dial.addEventListener('pointerdown', (e) => { on = true; last = ang(e); dial.classList.add('drag'); dial.setPointerCapture(e.pointerId); });
    dial.addEventListener('pointermove', (e) => { if (!on) return; const a = ang(e); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; dragOff -= d / 15; setSky(baseT + dragOff); });
    const up = () => { on = false; dial.classList.remove('drag'); }; dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
    dial.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { dragOff += .5; setSky(baseT + dragOff); e.preventDefault(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { dragOff -= .5; setSky(baseT + dragOff); e.preventDefault(); } });
  }

  /* ===== 06 final desktop (uses the v1 desktop engine: the product's real glass) ===== */
  const fw = $('#fdesk'); let fdesk = null;
  document.querySelectorAll('.cp[data-copy]').forEach((b) => b.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1400); }));
  if (fw && window.TaraDesk) {
    const d = TaraDesk.mount(fw, { layout: 'library', icons: 'glass', sky: 'dawn', hero: false, windows: true });
    fdesk = d; const el = d.el; el.style.setProperty('--c1', '#24344f'); el.style.setProperty('--c2', '#d9926a'); el.style.setProperty('--c3', '#f3d8a6'); el.style.setProperty('--glow', 'rgba(255,230,190,.6)'); el.style.setProperty('--sunx', '300px'); el.style.setProperty('--suny', '470px');
    el.style.transition = 'none'; $('.look', el).tabIndex = -1;
    el.querySelectorAll('h4').forEach((h) => h.setAttribute('role', 'presentation')); /* panel labels, not headings */
    const fit = () => { const wrap = el.parentElement.parentElement, s = Math.max(wrap.clientWidth / 1280, wrap.clientHeight / 760); el.style.transform = `scale(${s}) translate(-640px,-380px)`; d.place(); };
    fit(); new ResizeObserver(fit).observe(fw.parentElement);
  }

  /* ===== scroll choreography ===== */
  AKI.scenes.push((gsap, ST) => {
    const dur = (n) => '+=' + n + '%';
    const phone = window.AKI.phone; /* set in site.js */
    /* Phones: no pin. The timeline jumps to its end state (unless extra.keep: the scene is better left at its start), then the blocks fade in below. */
    const pin = (id, len, tl, extra) => phone ? ((extra && extra.keep) || tl.progress(1).pause()) : ST.create({ trigger: id, start: 'top top', end: dur(len), pin: $(id + ' .pin'), pinSpacing: true, scrub: .6, animation: tl, anticipatePin: 1, ...(extra || {}) });

    /* 01 press: keys go down, the ticket prints in, the query types itself, results land */
    { const tl = gsap.timeline({ defaults: { ease: 'none' } }), q = { n: 0 }, T = 'edit a photo';
      gsap.set('.qres li', { opacity: 0, y: 14 }); gsap.set('.qticket', { '--r': 1 }); gsap.set('.bk', { '--d': 1 });
      tl.to('.bk', { '--d': 0, duration: .8, stagger: .12, ease: 'power2.in' }).to('.bk', { backgroundColor: '#ff3d12', duration: .01 }, .5)
        .to('.qticket', { '--r': 0, duration: 1.2, ease: 'power3.out' }, 1.0)
        .to(q, { n: T.length, duration: 2, onUpdate: () => { $('#qtype').textContent = T.slice(0, Math.round(q.n)); } }, 2.2)
        .to('.qres li', { opacity: 1, y: 0, stagger: .35, duration: .6 }, 4.3).to({}, { duration: 1.2 });
      pin('#press', 220, tl); }

    /* 02 layouts: the same 12 apps re-arrange I -> IV as you scroll */
    if (plate) { placeLayout('library'); const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } }), step = (a, b, at) => {
        const A = LAY[ORDER[b]], w = () => plate.clientWidth, h = () => plate.clientHeight;
        toks.forEach((e, i) => tl.to(e, { x: () => A.tok(i)[0] * w(), y: () => A.tok(i)[1] * h(), duration: 1, ease: 'power3.inOut' }, at + i * .03));
        pns.forEach((e, i) => { const [l, t, pw, ph] = A.pn[i]; tl.to(e, { left: l * 100 + '%', top: t * 100 + '%', width: pw * 100 + '%', height: ph * 100 + '%', opacity: pw ? 1 : 0, duration: 1 }, at); }); };
      step(0, 1, 1); step(1, 2, 3); step(2, 3, 5); tl.to({}, { duration: 1 });
      let cur = -1; const setName = (i) => { if (i === cur) return; cur = i; const L = LAY[ORDER[i]]; $('#layname').textContent = L.n; $('#laydesc').textContent = L.d; $('#layn').textContent = L.r; };
      pin('#layouts', 300, tl, { keep: 1, onUpdate: (s) => { const t = s.progress * 7; setName(t < 1.5 ? 0 : t < 3.5 ? 1 : t < 5.5 ? 2 : 3); }, invalidateOnRefresh: true }); }

    /* 03 icons: the specimen cards drop in */
    gsap.from('#spec figure', { y: 140, rotate: (i) => (innerWidth < 900 ? 0 : [-1, .6, -.6][i]), opacity: 0, stagger: .14, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '#spec', start: 'top 85%' } });

    /* 04 sky: one full day on scroll, the dial turns, the wallpaper plate follows (drag adds an offset) */
    { const o = { t: 5 }; const tl = gsap.timeline(); tl.to(o, { t: 29, ease: 'none', duration: 1, onUpdate: () => { baseT = o.t; setSky(baseT + dragOff); } });
      pin('#sky', 260, tl, { keep: 1 }); }

    /* 05 light: three lines get struck through, in vermilion */
    { const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      $$('.nos .no').forEach((e, i) => tl.to(e, { '--s': 1, duration: 1 }, i * 1.1)); tl.to({}, { duration: .8 });
      pin('#light', 200, tl); }

    /* 06 FINAL: the paper dissolves in halftone dots; the windows are thrown aside; the ticket lands */
    { const cv = $('#peel'), g = cv.getContext('2d'), P = { p: 0 }; let W, H, dpr = Math.min(devicePixelRatio || 1, 1.5);
      const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); };
      const draw = () => { g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); if (P.p >= .999) return; g.fillStyle = '#ece5d4'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
        const gap = Math.max(22, W / 52), cx = W / 2, cy = H / 2, md = Math.hypot(cx, cy);
        for (let y = gap / 2; y < H + gap; y += gap) for (let x = gap / 2; x < W + gap; x += gap) { const d = Math.hypot(x - cx, y - cy) / md, r = Math.max(0, Math.min(1, (P.p * 1.5 - d * .55))) * gap * .78;
          if (r > .4) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); } } };
      new ResizeObserver(size).observe(cv); size();
      const tl = gsap.timeline({ defaults: { ease: 'none' } });
      gsap.set('#gt', { '--g': 1 });
      tl.to(P, { p: 1, duration: 3, onUpdate: draw, ease: 'power1.in' }, 0)
        .to('.s-final .win.a', { x: -1100, y: -260, rotate: -22, duration: 1.6, ease: 'power3.in' }, 3.1).to('.s-final .win.b', { x: 1100, y: 140, rotate: 16, duration: 1.6, ease: 'power3.in' }, 3.25)
        .to('#gt', { '--g': 0, duration: 1.4, ease: 'power3.out' }, 4.3).to({}, { duration: 1 });
      pin('#get', 420, tl); }

    if (phone) {
      document.documentElement.classList.add('phone-rv');
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      $$('.s-press .pin > *, .s-lay .pin > *, .s-sky .pin > *, .s-light .pin > *').forEach((e) => { e.classList.add('rv'); io.observe(e); });
      return;
    }

    /* progress ticker: which scene you are in */
    const names = $$('[data-scene]'), prog = $('#progress');
    names.forEach((sec, i) => ST.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) { $('#pn').textContent = String(i + 1).padStart(2, '0'); $('#pt').textContent = sec.dataset.scene; prog.classList.add('on'); } },
      onUpdate: (s) => prog.style.setProperty('--p', s.progress.toFixed(3)) }));
    ST.create({ trigger: '.hero', start: 'top top', end: 'bottom 60%', onLeaveBack: () => prog.classList.remove('on') });
    addEventListener('load', () => ST.refresh());
  });

  /* calm: the final ticket is simply in place; windows are not thrown */
  if (calm) { const gt = $('#gt'); if (gt) gt.style.setProperty('--g', 0); const cvs = $('#peel'); if (cvs) cvs.remove(); if (plate) placeLayout('library'); }
})();
