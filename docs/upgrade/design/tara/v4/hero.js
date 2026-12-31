/* TARA v4 hero: the printed plate, the 3D Space key (three.js, lazy), anime.js entrance, time of day driving every widget.
   Ported from hero.html (prototype). three.js and anime.js are MIT, vendored in vendor/ with licences. */
(()=>{'use strict';
const $=s=>document.querySelector(s),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LOWPOW=(navigator.connection&&navigator.connection.saveData)||(navigator.deviceMemory&&navigator.deviceMemory<=2)||/[?&]nogl=1/.test(location.search);
/* ---------- widgets: one iframe each, placed on the plate ---------- */
const WS=[['w-nowplaying','md',76,520],['w-dayarc','md',500,520],['w-mostused','md',924,520],['w-focus','sm',76,722],['w-clock','sm',240,722]];
const plate=$('#hplate'),hero=$('#heroS'),MOB=matchMedia('(max-width:860px)'),frames=WS.map(([f,z,x,y],i)=>{const e=document.createElement('iframe');e.className='w';e.tabIndex=-1;e.setAttribute('scrolling','no');e.title=f.replace('w-','').replace(/^./,c=>c.toUpperCase())+' widget (sample data)';e.loading='eager';
 e.style.cssText=`left:${x-51}px;top:${y-491}px;width:${z==='md'?436:176}px;height:${z==='md'?216:180}px;opacity:${RM?1:0}`;
 e.dataset.src=`../v3/${f}.html?bare=1&z=${z}&w=dawn&m=dark&p=play`+(f==='w-dayarc'?'&h=dawn':'');plate.appendChild(e);return e});
const ORIGIN=location.protocol==='file:'?'*':location.origin; /* a file:// page's iframes have an opaque origin, so a named target origin throws; hosted pages are same-origin */
const post=(f,m)=>{try{f.contentWindow&&f.contentWindow.postMessage(m,ORIGIN)}catch(e){}};
const PH=h=>h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<20?'dusk':'night';
const GROUND={dawn:'#241b17',day:'#1d2831',dusk:'#2a1a1a',night:'#0d131b'};
const FILL={dawn:6.4,day:12.8,dusk:18.1,night:23.1};
const tod=$('#tod'),todo=$('#todo');let hour=6.4,phase='dawn';
const fmt=h=>{const H=Math.floor(h),M=Math.floor((h-H)*60);return String(H).padStart(2,'0')+':'+String(M).padStart(2,'0')};
function setHour(h,{send=true}={}){hour=h;phase=PH(h);tod.value=h;todo.textContent=fmt(h)+' · '+phase;plate.style.backgroundColor=GROUND[phase];document.documentElement.style.setProperty('--ground',GROUND[phase]);
 if(send)frames.forEach(f=>post(f,{taraPhase:phase,taraHour:h}))}
tod.addEventListener('input',()=>setHour(+tod.value));
frames.forEach(f=>f.addEventListener('load',()=>post(f,{taraPhase:phase,taraHour:hour})));
/* ---------- fit: the plate is drawn at 1440 px and scaled; under 860 px it stacks ---------- */
/* the plate is drawn at 1440x1008. It scales to the window: never wider than the window, and tall enough to fill the first screen (hero + ticker) on big monitors, but not under 0.92 on short ones */
function fit(){const w=hero.clientWidth,H=innerHeight;hero.style.setProperty('--s',MOB.matches?1:Math.min(w/1440,Math.max(.92,(H-44)/1008)));hero.style.setProperty('--m',Math.min(1,(w-78)/436))}
fit();addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(hero); /* refit when a scrollbar appears or the loader leaves */
/* ---------- anime.js: headline letters + widgets arrive (after the loader) ---------- */
/* the five widget pages start one after another, after the headline has painted, so they never compete with first paint */
function loadFrames(){frames.forEach((f,i)=>{if(MOB.matches&&i>1)return; /* stacked layout shows only the first two, so the rest never load */
 setTimeout(()=>{if(!f.src)f.src=f.dataset.src},i*160)})}
MOB.addEventListener('change',()=>{if(window.AKI&&window.AKI.ready)loadFrames()}); /* widening the window loads the rest */
function enter(){loadFrames();loadAnime().then(enter2)}
function enter2(){
 if(RM||!window.anime){frames.forEach(f=>f.style.opacity=1);return}
 document.querySelectorAll('#h1 .ln>span').forEach(s=>{s.style.transform='translateY(105%)'});
 anime({targets:'#h1 .ln>span',translateY:['105%','0%'],duration:900,easing:'cubicBezier(.16,1,.3,1)',delay:anime.stagger(110,{start:150})});
 if(MOB.matches){frames.forEach(f=>f.style.opacity=1)}else anime({targets:frames,opacity:[0,1],translateY:[26,0],duration:800,easing:'spring(1, 90, 12, 0)',delay:anime.stagger(90,{start:700})});
}
/* anime.js (7 KB gz) loads async so it never blocks first paint; until it arrives the page is simply visible, and RM/no-anime paths skip motion */
let animeReady=null;
function loadAnime(){return animeReady||(animeReady=new Promise(r=>{if(RM||window.anime)return r();const a=document.createElement('script');a.src='vendor/anime.min.js';a.async=true;a.onload=a.onerror=()=>r();document.head.appendChild(a)}))}
loadAnime();
/* ---------- 3D keycaps: three.js, loaded only here, only when it can pay for itself ---------- */
const cv=$('#gl'),fb=$('#fb'),btn=$('#keys');let T=null,press=0,pv=0,tiltX=0,tiltY=0,tx=0,ty=0,need=true,raf=0,drop=RM?0:1,ready=false;
function webgl(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
function legend(txt,w,h,fs){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.clearRect(0,0,w,h);x.fillStyle='#ece5d4';x.font=`800 ${fs}px Bricolage, "Arial Narrow", sans-serif`;if('fontStretch' in x)x.fontStretch='condensed';x.textAlign='left';x.textBaseline='alphabetic';x.fillText(txt.toUpperCase(),w*.09,h*.86);return c}
function boot(){
 if(RM||LOWPOW||MOB.matches||!webgl()){return}  /* static PNG stays; the page works the same without WebGL */
 const s=document.createElement('script');s.src='vendor/three-hero.min.js';s.async=true;s.onload=()=>document.fonts.load('800 100px Bricolage').then(init,init);document.head.appendChild(s)}
/* load three only after first paint, when the browser is idle and the hero is on screen */
function bootLater(){const go=()=>{const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){io.disconnect();boot()}});io.observe(hero)};const later=()=>setTimeout(go,1500); /* wait out first paint and LCP */
 ('requestIdleCallback' in window)?requestIdleCallback(later,{timeout:2500}):setTimeout(go,2500)}
function init(){
 T=window.T;const W=660,H=240,r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:/export=1/.test(location.search)});
 r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(24,W/H,.1,60);cam.position.set(0,6.6,6.5);cam.lookAt(0,-.25,.25);
 sc.add(new T.HemisphereLight(0xfffaf0,0xcfc3a6,1.5));const d=new T.DirectionalLight(0xfff2e0,2.4);d.position.set(-4,9,5);d.castShadow=true;d.shadow.mapSize.set(1024,1024);
 Object.assign(d.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:1,far:25});d.shadow.radius=5;d.shadow.bias=-.0006;sc.add(d);
 const g=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.34,color:0x2a1608}));g.rotation.x=-Math.PI/2;g.position.y=-.30;g.receiveShadow=true;sc.add(g);
 const grp=new T.Group();sc.add(grp);
 /* a keycap has two parts: a darker, wider foot and a smaller lit cap on top with a slightly glossy face. Dark plastic, bone legend, so it reads as a key against the bone page. */
 function key(w,txt,x,fs){const foot=new T.Mesh(new T.RoundedBoxGeometry(w,.34,1.6,5,.12),new T.MeshStandardMaterial({color:0x14120f,roughness:.6})),
  cap=new T.Mesh(new T.RoundedBoxGeometry(w-.36,.42,1.32,5,.16),new T.MeshStandardMaterial({color:0x2b2823,roughness:.34,metalness:.05}));
  foot.position.y=-.13;cap.position.y=.17;foot.castShadow=foot.receiveShadow=cap.castShadow=cap.receiveShadow=true;
  const tex=new T.CanvasTexture(legend(txt,Math.round(w*180),288,fs));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const pl=new T.Mesh(new T.PlaneGeometry(w-.66,1.0),new T.MeshBasicMaterial({map:tex,transparent:true}));pl.rotation.x=-Math.PI/2;pl.position.y=.17+.21+.003;
  const k=new T.Group();k.add(foot);k.add(cap);k.add(pl);k.position.x=x;grp.add(k);return k}
 const alt=key(1.9,'Alt',-2.4,190),space=key(4.4,'Space',1.35,230);const pressed=space;
 const KEYS=[alt,space];
 function frame(){const t=performance.now();
  /* spring on the Space key: underdamped, so it settles with one small bounce */
  const dt=.016,k=240,c=15,a=-k*(pv-press)-c*vel;vel+=a*dt;pv+=vel*dt;
  tiltX+=(tx-tiltX)*.09;tiltY+=(ty-tiltY)*.09;
  grp.rotation.x=tiltX;grp.rotation.y=tiltY;grp.position.y=drop*1.4;
  pressed.position.y=-pv*.2;
  r.render(sc,cam);
  const moving=Math.abs(vel)>.01||Math.abs(pv-press)>.002||Math.abs(tx-tiltX)>.0006||Math.abs(ty-tiltY)>.0006||drop>.001;
  need=moving;raf=moving?requestAnimationFrame(frame):0}
 let vel=0;window.__kick=()=>{if(!raf)raf=requestAnimationFrame(frame)};
 cv.hidden=false;fb.style.display='none';ready=true;
 r.render(sc,cam);
 if(window.anime&&!RM){const o={v:1};anime({targets:o,v:0,duration:1300,delay:300,easing:'spring(1, 70, 9, 0)',update:()=>{drop=o.v;window.__kick()}})}
 else{drop=0;window.__kick()}
 window.__setPress=v=>{press=v;window.__kick()};
}
/* pointer + keyboard */
btn.addEventListener('pointermove',e=>{if(RM||!ready)return;const b=btn.getBoundingClientRect();ty=((e.clientX-b.left)/b.width-.5)*.34;tx=((e.clientY-b.top)/b.height-.5)*.22;window.__kick&&window.__kick()});
btn.addEventListener('pointerleave',()=>{tx=0;ty=0;window.__kick&&window.__kick()});
function go(){const keys=['dawn','day','dusk','night'],i=(keys.indexOf(phase)+1)%4;setHour(FILL[keys[i]]);$('#hint').textContent='Click again · next: '+keys[(i+1)%4];
 if(window.__setPress){window.__setPress(1);setTimeout(()=>window.__setPress(0),130)}}
btn.addEventListener('click',go);
/* keyboard: the key is a real button, so Space and Enter work when it is focused. There is deliberately no page-wide Space handler: it would stop Space from scrolling the page. */
setHour(6.4,{send:false});
window.AKI&&window.AKI.ready?(enter(),bootLater()):addEventListener('tara:ready',()=>{enter();bootLater()},{once:true});
})();
