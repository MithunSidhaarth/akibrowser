// Dawn as frost over the wallpaper (material-frost.md v3.1): scrim + white frost, worst backdrop = pure white. node _tools/tara-dawn-frost.mjs
const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)); const over=(f,a,b)=>f.map((c,i)=>c*a+b[i]*(1-a));
const lin=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4}; const L=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]); const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const W=[255,255,255],K=[0,0,0]; const ph={Dawn:['#2a1f26',.88],Day:['#14202c',.87],Dusk:['#2a1814',.82],Night:['#0c1020',.40]};
const t=h('#fff4ee'),t2=h('#e9d6d2'),dim=h('#cdb7b6'),acct=h('#ffb396'),acc=h('#ff9e7a'),on=h('#1f1218');
const sky={Dawn:'#f3d8a6',Day:'#d6e8f0',Dusk:'#ffaa5a',Night:'#292453'};
for(const [p,[sc,sa]] of Object.entries(ph)) for(const [bn,bd] of [['brightest sky',h(sky[p])],['pure white',W]]){ const out={}; const rec=(k,v)=>out[k]=Math.min(out[k]??99,v);
 for(const fa of [.16,.12]){
  const g=over(W,fa,over(h(sc),sa,bd));
  for(const [name,fill] of [['white .16 (v6)',over(W,.16,g)],['black .22 (fix)',over(K,.22,g)]]) rec(`ring acct vs cell fill, ${name}`,cr(acct,fill));
  rec('ring acct vs glass',cr(acct,g)); rec('text on glass',cr(t,g)); rec('text-2 (12px) on glass',cr(t2,g)); rec('dim on glass',cr(dim,g));
  rec('text on black .22 well',cr(t,over(K,.22,g))); rec('switch on track acc vs glass',cr(acc,g)); rec('on-knob vs acc',cr(on,acc));
}
 console.log('\n'+p+' scrim over '+bn+':'); for(const [k,v] of Object.entries(out)) console.log(v.toFixed(2).padStart(6),k);}
