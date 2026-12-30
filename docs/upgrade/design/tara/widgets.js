/* Tara widget concepts. 8 widgets x 3 styles (1 Frost, 2 Tint, 3 Etched).
   All sample data. Offline: local clock, local files, local OS state only.
   Update rule shown on each concept: on an OS event, or when the drawer is brought forward. Never a timer.
   Widgets.card(id, style, sky) -> HTML. Widgets.onDesk(api, style) fills the layout zones. */
(function () {
  const TIME = { dawn: ['6', '48', 'AM'], day: ['11', '20', 'AM'], sunset: ['6', '05', 'PM'], night: ['10', '30', 'PM'] };
  const PHASE = { dawn: ['Dawn', 'Light is building'], day: ['Day', 'The sun is high'], sunset: ['Sunset', 'Last light'], night: ['Night', 'The moon is up'] };
  const POS = { dawn: 0.1, day: 0.5, sunset: 0.9, night: 0.5 };
  const ring = (p, r, w, c) => { const C = 2 * Math.PI * r; return `<circle cx="${r + w}" cy="${r + w}" r="${r}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="${w}"/><circle cx="${r + w}" cy="${r + w}" r="${r}" fill="none" stroke="${c || '#fff'}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 ${r + w} ${r + w})"/>`; };
  const ico = { prev: '<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' };

  const W = {
    clock: { h: 190, name: 'Clock', render(s, sky) {
      const [h, m, ap] = TIME[sky], d = 'Wednesday, 30 December';
      if (s === 2) { const a = ((+h % 12) + m / 60) * 30, b = m * 6;
        return `<div class="row"><div><div class="k">Time</div></div></div><div class="row"><svg class="face" viewBox="0 0 92 92"><circle cx="46" cy="46" r="43" fill="none" stroke="rgba(255,255,255,.5)"/><line x1="46" y1="46" x2="46" y2="24" stroke="#fff" stroke-width="3" stroke-linecap="round" transform="rotate(${a} 46 46)"/><line x1="46" y1="46" x2="46" y2="12" stroke="#fff" stroke-width="2" stroke-linecap="round" transform="rotate(${b} 46 46)"/><circle cx="46" cy="46" r="3" fill="#fff"/></svg><div style="text-align:right"><div class="big" style="font-size:34px">${h}:${m}</div><div class="m">${d.split(',')[0]}<br>30 Dec</div></div></div>`; }
      if (s === 3) return `<div class="k">Time</div><div class="big">${h}:${m}</div><div class="m">${d}</div>`;
      return `<div class="k">Time</div><div class="big">${h}:${m}<span class="ampm">${ap}</span></div><div class="m">${d}</div>`; } },

    dayarc: { h: 150, name: 'Day arc', render(s, sky) {
      const p = POS[sky], x = 10 + 220 * p, y = 56 - Math.sin(Math.PI * p) * 46;
      const arc = `<svg class="arc" viewBox="0 0 240 60" preserveAspectRatio="none" aria-hidden="true"><path d="M10 56 Q120 -36 230 56" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.5" ${sky === 'night' ? 'stroke-dasharray="3 5"' : ''}/><circle cx="${x}" cy="${y}" r="${sky === 'night' ? 5 : 6.5}" fill="${sky === 'night' ? '#e8ecff' : '#fff3c4'}"/></svg>`;
      const [n, t] = PHASE[sky];
      if (s === 3) return `<div class="k">Tara sky</div><div class="phase">${n}</div><div class="m">${t}</div>`;
      return `<div class="dayline"><div class="k">Tara sky</div><div class="m">${n}</div></div>${arc}<div class="${s === 2 ? 'phase' : 'm'}" style="${s === 2 ? '' : 'font-size:13px'}">${t}</div>`; } },

    focus: { h: 150, name: 'Focus ring', render(s) {
      if (s === 3) return `<div class="k">Focus · 2 of 4</div><div class="big">14:32</div><div class="row"><div class="prog" style="flex:1;--p:42%"><i></i></div><span class="go">Pause</span></div>`;
      if (s === 2) return `<div class="row"><div class="k">Focus</div><div class="sess"><i class="d"></i><i class="d"></i><i></i><i></i></div></div><div class="row"><div class="big">14:32</div><span class="go">Pause</span></div>`;
      return `<div class="row" style="height:100%"><svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">${ring(.58, 40, 6)}<text x="46" y="52" text-anchor="middle" fill="#fff" font-size="19" font-weight="600" font-family="Segoe UI, system-ui">14:32</text></svg><div style="flex:1"><div class="k">Focus · 2 of 4</div><div class="m" style="margin:6px 0 10px">25 min, then a 5 min break</div><span class="go">Pause</span></div></div>`; } },

    month: { h: 150, name: 'Month glance', render(s) {
      const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], cells = []; for (let i = 0; i < 1; i++) cells.push('<span></span>'); for (let d = 1; d <= 31; d++) cells.push(`<span class="${d === 30 ? 'on' : ''}">${d}</span>`);
      if (s === 2) return `<div class="k">December 2026</div><div class="row"><div class="num big">30</div><div class="m" style="text-align:right">Wednesday<br>Sem 5 · week 9</div></div>`;
      if (s === 3) return `<div class="k">Week 9 · 28 Dec to 3 Jan</div><div class="wk">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => `<span class="${i === 2 ? 'on' : ''}">${x}<br>${28 + i > 31 ? 28 + i - 31 : 28 + i}</span>`).join('')}</div>`;
      return `<div class="k">December 2026</div><div class="mg">${days.map((d) => `<span class="h">${d}</span>`).join('')}${cells.join('')}</div>`; } },

    countdown: { h: 150, name: 'Countdown', render(s) {
      if (s === 2) return `<div class="k">Coming up</div><div><div class="li"><span>Semester exams</span><b>12 days</b></div><div class="li"><span>SIH finals</span><b>41 days</b></div><div class="li"><span>Fest</span><b>6 days</b></div></div>`;
      if (s === 3) return `<div class="k">Fest</div><div class="big">6<span class="ampm"> days</span></div><div class="prog" style="--p:74%"><i></i></div>`;
      return `<div class="k">Semester exams</div><div class="big">12<span class="ampm">days</span></div><div class="prog" style="--p:68%"><i></i></div>`; } },

    mostused: { h: 150, span: 2, name: 'Most used', render(s) {
      const a = [['Code', 92], ['Browser', 80], ['Notes', 54], ['Music', 41], ['Terminal', 30]];
      if (s === 3) return `<div class="k">Most used this week</div><div class="rows">${a.slice(0, 4).map((x, i) => `<div><span>${i + 1}  ${x[0]}</span><span>${x[1]} opens</span></div>`).join('')}</div>`;
      const cell = ([n, v]) => `<div class="app">${TaraDesk.icon(n).replace(/^<div class="app">|<\/div>$/g, '').replace(/<span>.*$/, '')}<span>${n}</span><div class="bar"><i style="--b:${v}%"></i></div></div>`;
      return `<div class="k">Most used this week</div><div class="ms">${a.map(cell).join('')}</div>`; } },

    nowplaying: { h: 150, span: 2, name: 'Now playing', render(s) {
      const ctl = `<div class="ctl">${ico.prev}<span class="pp">${ico.pause}</span>${ico.next}</div>`;
      if (s === 3) return `<div class="k">Now playing</div><div><div class="ti">Blue Hour</div><div class="m">Nila Reddy</div></div><div class="prog" style="--p:38%"><i></i></div>`;
      if (s === 2) return `<div class="art"></div><div class="k">Now playing</div><div class="row"><div style="min-width:0"><div class="ti">Blue Hour</div><div class="m">Nila Reddy</div></div>${ctl}</div><div class="prog" style="--p:38%"><i></i></div>`;
      return `<div class="row" style="justify-content:flex-start;gap:16px"><div class="art"></div><div style="min-width:0;flex:1"><div class="k">Now playing</div><div class="ti">Blue Hour</div><div class="m">Nila Reddy</div></div>${ctl}</div><div class="prog" style="--p:38%"><i></i></div>`; } },

    system: { h: 150, name: 'System glance', render(s) {
      const v = [['CPU', 18], ['Memory', 61], ['Disk', 47]], foot = '<div class="foot">Read when Tara opens</div>';
      if (s === 2) return `<div class="k">System</div><div class="rings">${v.map(([n, p]) => `<div><svg width="52" height="52" viewBox="0 0 52 52">${ring(p / 100, 21, 4)}</svg><b>${p}%</b>${n}</div>`).join('')}</div>`;
      if (s === 3) return `<div class="k">System</div><div class="tab">${v.map(([n, p]) => `<div><small>${n}</small>${p}%</div>`).join('')}</div>${foot}`;
      return `<div class="k">System</div>${v.map(([n, p]) => `<div class="meter"><span>${n}</span><div class="prog" style="--p:${p}%"><i></i></div><span>${p}%</span></div>`).join('')}${foot}`; } },
  };
  const HUE = { clock: 205, dayarc: 28, focus: 150, month: 265, countdown: 345, mostused: 195, nowplaying: 320, system: 175 };
  const ORDER = ['nowplaying', 'dayarc', 'focus', 'month', 'countdown', 'mostused', 'clock', 'system'];

  function card(id, s, sky) {
    const w = W[id], hue = id === 'dayarc' ? ({ dawn: 330, day: 192, sunset: 14, night: 248 })[sky] : HUE[id];
    return `<article class="wcard w-${id === 'dayarc' ? 'sky' : id === 'nowplaying' ? 'np' : id === 'mostused' ? 'most' : id === 'system' ? 'sys' : id === 'countdown' ? 'count' : id} s${s}${w.span ? ' span2' : ''}" style="--h:${hue}">${w.render(s, sky)}</article>`;
  }
  // which widgets each layout shows, in order (zones are CSS grids)
  const PLAN = {
    library: ['nowplaying', 'dayarc', 'focus'],
    shelves: ['clock', 'month', 'dayarc', 'nowplaying', 'countdown'],
    monolith: ['clock', 'focus', 'countdown', 'nowplaying', 'dayarc'],
    ribbon: ['clock', 'month', 'dayarc', 'focus', 'nowplaying', 'mostused'],
  };
  function onDesk(api, s) {
    s = s || 1; const st = { s };
    const draw = () => { const sky = api.state.sky;
      api.el.querySelectorAll('.lay').forEach((lay) => { const k = lay.className.split(' ')[1];
        lay.querySelector('.wzone').innerHTML = PLAN[k].map((id) => card(id, st.s, sky)).join(''); });
      api.place(); };
    api.setWidgetStyle = (n) => { st.s = n; draw(); };
    (api.onchange = api.onchange || []).push((x) => { if (x.sky !== st.sky) { st.sky = x.sky; draw(); } });
    draw();
  }
  window.Widgets = { W, card, onDesk, ORDER, PLAN, STYLES: [[1, 'Frost'], [2, 'Tint'], [3, 'Etched']] };
})();
