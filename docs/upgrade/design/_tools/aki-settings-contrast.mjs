// WCAG 2.x contrast for the Settings glass. Composites card/plate over the WORST field point. node _tools/aki-settings-contrast.mjs
const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)); const over=(f,a,b)=>f.map((c,i)=>c*a+b[i]*(1-a));
const lin=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4}; const L=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const out=[];
const T={
 light:{bg:h('#f4f2ee'),text:h('#17131f'),muted:h('#57525c'),link:h('#5b46e0'),edge:h('#85807a'),focus:h('#5b46e0'),accent:h('#17131f'),onacc:h('#ffffff'),ok:h('#1d7448'),
   washes:[[h('#ff9e7a'),.22],[h('#8d7bff'),.17],[h('#59d0ff'),.12]],card:[.86,.66],plate:[.58,.36],white:[255,255,255],chip:[.95,.72]},
 dark:{bg:h('#100f14'),text:h('#f2eff6'),muted:h('#b4aec0'),link:h('#a99cff'),edge:h('#8a849c'),focus:h('#a99cff'),accent:h('#ff9e7a'),onacc:h('#17131f'),ok:h('#5fd38d'),
   washes:[[h('#ff9e7a'),.13],[h('#8d7bff'),.17],[h('#59d0ff'),.07]],card:[.085,.045],plate:[.055,.02],white:[255,255,255],chip:[.14,.08]}};
for(const [n,t] of Object.entries(T)){
  // field variants: plain bg, and each wash at its peak alpha over bg
  const fields=[t.bg,...t.washes.map(([c,a])=>over(c,a,t.bg))];
  let worst={};
  const rec=(k,v)=>{worst[k]=Math.min(worst[k]??99,v)};
  for(const f of fields) for(const [layer,al] of [['card',t.card],['plate',t.plate],['chip',t.chip]]) for(const a of al){
    const s=over(t.white,a,f);
    rec(layer+' text',cr(t.text,s)); rec(layer+' muted(13px)',cr(t.muted,s));
    if(layer==='card'){rec('card link',cr(t.link,s));rec('card edge(3:1)',cr(t.edge,s));rec('card focus ring(3:1)',cr(t.focus,s));rec('card ok',cr(t.ok,s));rec('accent fill vs card(3:1)',cr(t.accent,s))}
  }
  rec('on-accent label(4.5)',cr(t.onacc,t.accent));
  out.push(`## ${n}\n`+Object.entries(worst).map(([k,v])=>`- ${k}: ${v.toFixed(2)} ${(/3:1/.test(k)?v>=3:v>=4.5)?'PASS':'FAIL'}`).join('\n'));
}
console.log(out.join('\n\n'));
