// WCAG 2.x contrast for the Aki Settings glass, every layer stack in aki-settings-look.css + mock.html.
// Each surface is composited over the WORST field point (base, and each wash at full strength) and both
// card-gradient ends. Text needs 4.5:1; UI edges, focus rings, icons 3:1.   node _tools/aki-settings-contrast.mjs
const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)); const over=(f,a,b)=>f.map((c,i)=>c*a+b[i]*(1-a));
const lin=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4}; const L=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const W=[255,255,255], I=[23,19,31];
const M={
 light:{bg:h('#f4f2ee'),washes:[['#ff9e7a',.22],['#8d7bff',.17],['#59d0ff',.12]],card:[.86,.66],
  text:h('#17131f'),muted:h('#57525c'),link:h('#5b46e0'),edge:h('#85807a'),focus:h('#5b46e0'),accent:h('#17131f'),onacc:W,ok:h('#1d7448'),
  ov:I,hov:.06,prs:.10,trk:[I,.06],chip:[W,[.95,.72]],ctl:[W,.7],pre:[W,.55],preH:[W,.9],plate:[W,[.58,.36]],fld:[W,.7],knobOff:h('#6b6670'),offTrk:[I,.10]},
 dark:{bg:h('#100f14'),washes:[['#ff9e7a',.13],['#8d7bff',.17],['#59d0ff',.07]],card:[.085,.045],
  text:h('#f2eff6'),muted:h('#b4aec0'),link:h('#a99cff'),edge:h('#8a849c'),focus:h('#a99cff'),accent:h('#ff9e7a'),onacc:h('#17131f'),ok:h('#5fd38d'),
  ov:W,hov:.07,prs:.11,trk:[W,.06],chip:[W,[.14,.08]],ctl:[W,.08],pre:[W,.05],preH:[W,.09],plate:[W,[.055,.02]],fld:[W,.06],knobOff:h('#f2eff6'),offTrk:[W,.10]}};
const rows=[], fails=[];
for(const [mode,t] of Object.entries(M)){
  const fields=[t.bg,...t.washes.map(([c,a])=>over(h(c),a,t.bg))];
  const worst={}; const rec=(k,min,v)=>{const w=worst[k]??{min,v:99}; w.v=Math.min(w.v,v); worst[k]=w;};
  // surfaces as functions of (field, cardAlpha) -> rgb
  const card=(f,a)=>over(W,a,f);
  const S={
    'card':(f,a)=>card(f,a),
    'segment track':(f,a)=>over(t.trk[0],t.trk[1],card(f,a)),
    'segment track + hover':(f,a)=>over(t.ov,t.hov,over(t.trk[0],t.trk[1],card(f,a))),
    'segment track + pressed':(f,a)=>over(t.ov,t.prs,over(t.trk[0],t.trk[1],card(f,a))),
    'segment selected chip':(f,a)=>over(W,t.chip[1][a===t.card[0]?0:1],card(f,a)),
    'preset card rest/selected':(f,a)=>over(t.pre[0],t.pre[1],card(f,a)),
    'preset card hover':(f,a)=>over(t.preH[0],t.preH[1],card(f,a)),
    'button rest':(f,a)=>over(t.ctl[0],t.ctl[1],card(f,a)),
    'button + hover':(f,a)=>over(t.ov,t.hov,over(t.ctl[0],t.ctl[1],card(f,a))),
    'button + pressed':(f,a)=>over(t.ov,t.prs,over(t.ctl[0],t.ctl[1],card(f,a))),
    'menu rest':(f,a)=>over(t.ctl[0],t.ctl[1],card(f,a)),
    'menu + hover':(f,a)=>over(t.ov,t.hov,over(t.ctl[0],t.ctl[1],card(f,a))),
    'layout tile rest/selected':(f,a)=>over(t.pre[0],t.pre[1],card(f,a)),
    'nav plate':(f,a)=>over(W,t.plate[1][a===t.card[0]?0:1],f),
    'nav plate + hover':(f,a)=>over(t.ov,t.hov,over(W,t.plate[1][a===t.card[0]?0:1],f)),
    'nav plate + pressed':(f,a)=>over(t.ov,t.prs,over(W,t.plate[1][a===t.card[0]?0:1],f)),
    'nav selected chip':(f,a)=>over(W,t.chip[1][a===t.card[0]?0:1],over(W,t.plate[1][a===t.card[0]?0:1],f)),
    'search field':(f,a)=>over(t.fld[0],t.fld[1],over(W,t.plate[1][a===t.card[0]?0:1],f)),
    'switch off track':(f,a)=>over(t.offTrk[0],t.offTrk[1],card(f,a)),
    'switch on track':()=>t.accent,
    'primary + hover':()=>over(t.onacc,.10,t.accent),
    'primary + pressed':()=>over(t.onacc,.18,t.accent),
  };
  const C=[ // [surface, foreground name, fg rgb, min, label]
    ['card','text',t.text,4.5],['card','muted 13px',t.muted,4.5],['card','muted 12px (group label, preset note)',t.muted,4.5],['card','link',t.link,4.5],['card','status ok',t.ok,4.5],
    ['card','control edge',t.edge,3],['card','focus ring',t.focus,3],['card','accent fill (ring, switch)',t.accent,3],
    ['segment track','muted label (REJECTED: fails in dark)',t.muted,4.5],['segment track + hover','muted label (REJECTED: fails in dark)',t.muted,4.5],['segment track + pressed','muted label (REJECTED: fails in dark)',t.muted,4.5],
    ['segment track','text label (PROPOSED)',t.text,4.5],['segment track + hover','text label (PROPOSED)',t.text,4.5],['segment track + pressed','text label (PROPOSED)',t.text,4.5],
    ['segment selected chip','text label',t.text,4.5],['segment track','focus ring',t.focus,3],
    ['preset card rest/selected','text (name)',t.text,4.5],['preset card rest/selected','muted 12px note',t.muted,4.5],['preset card hover','text (name)',t.text,4.5],['preset card hover','muted 12px note (REJECTED: fails in dark)',t.muted,4.5],['preset card hover','text 12px note on hover (PROPOSED)',t.text,4.5],
    ['layout tile rest/selected','muted 12px label',t.muted,4.5],['layout tile rest/selected','text (selected label)',t.text,4.5],
    ['button rest','label',t.text,4.5],['button + hover','label',t.text,4.5],['button + pressed','label',t.text,4.5],
    ['menu rest','label',t.text,4.5],['menu + hover','label',t.text,4.5],
    ['primary + hover','label on accent',t.onacc,4.5],['primary + pressed','label on accent',t.onacc,4.5],
    ['nav plate','text',t.text,4.5],['nav plate + hover','text',t.text,4.5],['nav plate + pressed','text',t.text,4.5],['nav selected chip','text',t.text,4.5],
    ['nav plate','icon 16px at 72% (graphic 3:1)',over(t.text,.72,S['nav plate'](t.bg,t.card[0])),3],
    ['search field','muted placeholder',t.muted,4.5],['search field','text',t.text,4.5],
    ['switch off track','knob (graphic 3:1)',t.knobOff,3],['switch on track','knob on accent (graphic 3:1)',t.onacc,3],
  ];
  for(const [sn,fn,fg,min] of C){
    for(const f of (sn.startsWith('nav')||sn==='search field'||sn==='switch on track'||sn.startsWith('primary')?[...fields]:fields)) for(const a of t.card){
      const bgc=S[sn](f,a); const fgc=Array.isArray(fg)?fg:fg; rec(`${sn} | ${fn}`,min,cr(fgc,bgc));
    }
  }
  for(const [k,w] of Object.entries(worst)){ rows.push({mode,k,min:w.min,v:w.v}); if(w.v<w.min) fails.push(`${mode}: ${k} ${w.v.toFixed(2)} < ${w.min}`); }
}
for(const mode of ['light','dark']){
  console.log(`\n## ${mode}\n\n| Surface | Foreground | Ratio | Need | |\n|---|---|---|---|---|`);
  for(const r of rows.filter(r=>r.mode===mode)){const [s,f]=r.k.split(' | ');console.log(`| ${s} | ${f} | ${r.v.toFixed(2)} | ${r.min} | ${r.v>=r.min?'PASS':'**FAIL**'} |`)}
}
console.log('\nFAILS:\n'+(fails.join('\n')||'none'));
