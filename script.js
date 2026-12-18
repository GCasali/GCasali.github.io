{
/* ---------- colours ---------- */
const CREAM='#ebe8d6', INK='#1f1b18', ORANGE='#dc4a26';
const SCENES=[
  {bg:CREAM, dots:ORANGE,rest:INK,  restDots:ORANGE,awake:ORANGE,ui:INK},
  {bg:ORANGE,dots:CREAM, rest:INK,  restDots:ORANGE,awake:CREAM, ui:INK},
  {bg:INK,   dots:ORANGE,rest:CREAM,restDots:INK,   awake:ORANGE,ui:CREAM}
];
/* ---------- hand-drawn letters, each 100 units tall ---------- */
const GLYPH={
  C:{w:90,d:'M90,5L90,46C84,42 72,38.500 56,38.500C40,38.500 28,42 28,50C28,58 40,62 56,62C72,62 84,58.500 90,54.500L90,95C82,98.500 70,100 56,100C22,100 0,81 0,50C0,19 22,0 56,0C70,0 82,1.500 90,5Z'},
  A:{w:100,d:'M21,0L79,0L100,100L60,100L58.500,84L41.500,84L40,100L0,100ZM46.500,37L53.500,37L57,69L43,69Z'},
  S:{w:91,d:'M84,7L84,39C74,34 62,30.500 50,30.500C42,30.500 38,31.500 38,34C38,37 44,38 54,40C78,44 91,50 91,70C91,91 72,100 46,100C30,100 14,97.500 3,93L3,61C14,67 28,70.500 42,70.500C50,70.500 54,69.500 54,67C54,64 48,63 38,61C14,57 0,50 0,31C0,10 19,0 46,0C60,0 74,2 84,7Z'},
  L:{w:80,d:'M0,0L45,0L45,60.5L78,58L80,100L0,100Z'},
  I:{w:45,d:'M0,0L45,0L45,100L0,100Z'}
};
const NAME='CASALI';
const GAP=()=>clamp(W*.0145,9,22);      // space between letters, in pixels
/* -------------------------------------------------------------- */
const TAU=Math.PI*2,$=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),lay=document.createElement('canvas'),L=lay.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
for(const k in GLYPH)GLYPH[k].path=new Path2D(GLYPH[k].d);
let W=1,H=1,D=1,t=0,scene=0,next=null,last=0,touchT=-99,rows=[],bits=[],rings=[],lines=[],fin=null;
const let_=[...NAME].map((ch,i)=>({ch,i,G:GLYPH[ch],p:0,v:0,goal:0,k:0,kv:0,awake:0,dead:0,x:0,w:1,sq:0,hit:false}));

function size(){
  D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=lay.width=W*D;cv.height=lay.height=H*D;
  const a=W/H,per=a>1.35?6:a>.82?3:2,mx=Math.max(W*.04,14),top=per===6?30:Math.max(18,H*.03),bot=per===6?H*.07+30:62;
  rows=[];for(let i=0;i<6;i+=per)rows.push({ls:let_.slice(i,i+per)});
  let sum=0;for(const r of rows){r.units=r.ls.reduce((s,l)=>s+l.G.w,0);r.u=(W-mx*2-GAP()*(per-1))/r.units;r.gap=GAP();sum+=r.u*100}
  const gaps=(rows.length-1)*rows[0].gap,sy=clamp((H-top-bot-gaps)/sum,.6,1.5);
  let y=top+(H-top-bot-gaps-sum*sy)/2*(rows.length<2?.95:1);rows.top=y;
  for(const r of rows){r.sy=r.sy0=r.u*sy;y+=r.sy*100;r.base=y;y+=r.gap;r.mx=mx;for(const l of r.ls){l.r=r;l.w=l.G.w*r.u}}
  measure();place(1);
}
let links={left:0,right:0,top:0,bottom:0};
function measure(){const a=[...document.querySelectorAll('nav a')].map(e=>e.getBoundingClientRect());links={left:a[0].left,right:a[a.length-1].right,top:a[0].top+13,bottom:a[0].bottom-13}}
document.fonts?.ready.then(measure);
/* a swollen letter takes width from its neighbours; the row stays edge to edge */
function place(e){
  if(rows.length>1){const ws=rows.map(r=>r.sy0*(1+.55*clamp(Math.max(...r.ls.map(l=>l.p)),0,1.3))),s=ws.reduce((a,b)=>a+b,0),tot=rows.reduce((a,r)=>a+r.sy0,0);let y=rows.top;
    rows.forEach((r,i)=>{r.sy+=(ws[i]/s*tot-r.sy)*e;y+=r.sy*100;r.base=y;y+=r.gap})}
  for(const r of rows){const ws=r.ls.map(l=>l.G.w*(l.dead>0?.25:1+.75*clamp(l.p,0,1.5))),s=ws.reduce((a,b)=>a+b,0),tot=W-r.mx*2-r.gap*(r.ls.length-1);let x=r.mx;
    r.ls.forEach((l,i)=>{const w=ws[i]/s*tot;l.w+=(w-l.w)*e;l.x+=(x-l.x)*e;x+=w+r.gap})}
}

/* ---------- halftone ---------- */
const lattice=(c,x0,y0,x1,y1,sp,f)=>{c.beginPath();const h=sp/2;let j=Math.floor(y0/h);for(let y=j*h;y<=y1;y+=h,j++)for(let x=Math.floor(x0/sp)*sp+(j&1)*h;x<=x1;x+=sp){const r=f(x,y);if(r>.55){c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}}c.fill()};
function ground(){
  const S=SCENES[scene];g.fillStyle=S.bg;g.fillRect(0,0,W,H);g.fillStyle=S.dots;
  const sp=clamp(Math.min(W,H)/46,11,18),m=sp*.56;
  lattice(g,0,0,W+sp,H+sp,sp,(x,y)=>{
    let q=(y/H-.71+.075*Math.sin(x*.0042+t*.6)+.045*Math.sin(x*.0095-t*.43+y*.006))*2.1;
    for(const r of rings){const d=Math.hypot(x-r.x,y-r.y)-r.a*Math.max(W,H)*.75;if(d>-90&&d<90)q=Math.max(q,0)+(1-Math.abs(d)/90)*.3*(1-r.a)}
    // keep the dots clear of the links so they stay readable
    const dx=Math.max(links.left-x,x-links.right,0),dy=Math.max(links.top-y,y-links.bottom,0);q*=clamp((Math.hypot(dx,dy)-4)/34,0,1);
    return clamp(q,0,.92)*m});
}
function wipe(){
  const sp=clamp(Math.min(W,H)/22,20,38),far=Math.hypot(Math.max(next.x,W-next.x),Math.max(next.y,H-next.y)),f=next.a*(far+sp*7);
  g.fillStyle=SCENES[next.s].bg;lattice(g,0,0,W+sp,H+sp,sp,(x,y)=>clamp((f-Math.hypot(x-next.x,y-next.y))/(sp*7),0,1)*sp*.56);
}

/* ---------- letters ---------- */
for(const l of let_)l.u0=()=>Math.min(l.r.sy,l.r.u);
function drawLetter(l){
  if(l.dead>0)return;
  const S=SCENES[scene],G=l.G,up=l.k>.04,p=Math.max(0,l.p),u=l.u0(),fat=p*14*u;                  // fat: how far it balloons
  const breathe=calm?0:Math.sin(t*1.6+l.i*1.1)*.02,tall=l.r.sy*100*(1+(rows.length<2?.3*p:0))*(1+l.sq)*(1+breathe);
  const sx=Math.max(.05,(l.w-fat)/G.w),sy=Math.max(.05,(tall-fat)/100),shake=calm?0:Math.sin(t*70)*clamp(p-.65,0,.5)*7*u;
  const M=new DOMMatrix().translate(l.x+fat/2+shake,l.r.base-fat/2-100*sy).scale(sx,sy),P=new Path2D();P.addPath(G.path,M);
  // drawn on a side layer so the dots can be cut to its shape
  const X0=Math.max(0,l.x-14),Y0=Math.max(0,l.r.base-tall-14),X1=Math.min(W,l.x+l.w+14),Y1=Math.min(H,l.r.base+14);
  if(X1<=X0||Y1<=Y0)return;
  L.setTransform(D,0,0,D,0,0);L.globalCompositeOperation='source-over';L.clearRect(X0-2,Y0-2,X1-X0+4,Y1-Y0+4);L.lineJoin='round';
  L.fillStyle=L.strokeStyle=up?S.awake:S.rest;L.fill(P,'evenodd');if(fat>.5){L.lineWidth=fat;L.stroke(P)}
  L.globalCompositeOperation='source-atop';L.fillStyle=up?INK:S.restDots;const sp=clamp(u*5.2,7,15);
  lattice(L,X0,Y0,X1,Y1,sp,(x,y)=>clamp((1-(l.r.base-y)/tall-.8+.05*Math.sin(x*.02+t))*2.2,0,.8)*sp*.5);
  L.globalCompositeOperation='source-over';
  const d=D;g.drawImage(lay,X0*d|0,Y0*d|0,(X1-X0)*d|0,(Y1-Y0)*d|0,(X0*d|0)/d,(Y0*d|0)/d,((X1-X0)*d|0)/d,((Y1-Y0)*d|0)/d);
}

/* ---------- tapping ---------- */
function poke(l,f,loud){
  if(l.dead>0||fin)return;l.goal=Math.min(1.5,Math.max(l.goal,.25)+f);l.awake=4.5;if(loud)l.hit=true;l.v+=f*6;l.sq=-.1;
  const x=l.x+l.w/2,y=l.r.base-l.r.sy*55;rings.push({x,y,a:0});if(rings.length>4)rings.shift();
  if(loud)voice(l.i,l.goal);
}
/* every letter has been tapped: they all swell, shake, and go off in a chain */
function finale(dt){
  if(!fin){if(let_.every(l=>l.hit&&l.dead<=0&&l.k>.7)){fin={a:0,n:0};held.clear();if(ac){tone('sawtooth',90,520,1.15,.12);tone('triangle',180,1040,1.15,.3)}}return}
  fin.a+=dt;
  if(fin.a<1.15)for(const l of let_){l.awake=2;l.goal=.3+fin.a*.75}
  else while(fin.n<6&&fin.a>1.15+fin.n*.075){pop(let_[fin.n],fin.n%2<1,fin.n>0);let_[fin.n].dead=1.5+fin.n*.05;fin.n++}
  if(fin.n>5){fin=null;for(const l of let_)l.hit=false}
}
function pop(l,loud,chained){
  const x=l.x+l.w/2,y=l.r.base-l.r.sy*55,u=l.u0(),c=SCENES[scene];
  for(let i=0;i<40;i++){const a=rnd(0,TAU),s=rnd(80,420)*u;bits.push({x:x+Math.cos(a)*l.w*.25,y:y+Math.sin(a)*l.w*.25,vx:Math.cos(a)*s,vy:Math.sin(a)*s-160*u,r:rnd(1.5,7)*u,c:i%3?c.awake:INK,a:0})}
  for(let i=0;i<14;i++)lines.push({x,y,an:i/14*TAU+rnd(-.1,.1),r:l.w*.55,n:rnd(18,36)*u,a:0});
  l.dead=.75;l.p=l.v=l.goal=l.k=l.kv=l.awake=0;for(const o of let_)if(o!==l)o.sq=.14;
  if(!chained){if(next){scene=next.s;ui()}next={x,y,a:0,s:(scene+1)%3}}if(loud)bang();
}
function ui(){const S=SCENES[scene],r=document.documentElement.style;r.setProperty('--bg',S.bg);r.setProperty('--ink',S.ui)}

/* ---------- sound, made in code ---------- */
let ac,bus;
function audio(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!ac){ac=new A();bus=ac.createGain();const k=ac.createDynamicsCompressor();bus.connect(k).connect(ac.destination);bus.gain.value=.6}
  if(ac.state!=='running')ac.resume().catch(()=>{})}
function tone(type,f0,f1,len,vol=.5,at=0,bend=len){const n=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+bend);
  v.gain.setValueAtTime(.0001,n);v.gain.exponentialRampToValueAtTime(vol,n+.008);v.gain.exponentialRampToValueAtTime(.0001,n+len);o.connect(v).connect(bus);o.start(n);o.stop(n+len+.02);return o}
function noise(len,freq,vol){const b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;f.Q.value=.7;v.gain.value=vol;s.connect(f).connect(v).connect(bus);s.start()}
const SCALE=[0,3,5,7,10,12,15,17,19,22],note=n=>[196,220,174.6][scene]*2**(SCALE[n%10]/12);
function voice(i,p){if(!ac)return;const f=note(i+Math.round(clamp(p-.4,0,1)*4));
  if(i===0){const o=tone('triangle',f*.6,f,.6,.6,0,.09),l=ac.createOscillator(),d=ac.createGain();l.frequency.value=13;d.gain.value=f*.12;l.connect(d).connect(o.frequency);l.start();l.stop(ac.currentTime+.6)}
  if(i===1){tone('sine',f*2,f*2,.5,.5);tone('sine',f*8,f*8,.08,.16)}
  if(i===2){tone('sine',f*.9,f*.28,.4,.9);noise(.12,900,.35)}
  if(i===3)[0,.07,.14].forEach((a,k)=>tone('sine',f*(2+k*.5),f*(3+k),.1,.35,a));
  if(i===4){tone('square',f,f*1.02,.28,.13);tone('square',f*1.5,f*1.53,.28,.1,.06)}
  if(i===5){tone('sawtooth',f*3,f*1.5,.22,.1);tone('triangle',f*2,f*2,.45,.4)}}
function bang(){if(!ac)return;noise(.35,1700,1.5);tone('sine',240,45,.35,1);[0,2,4,7].forEach((n,k)=>tone('triangle',note(n)*2,note(n)*2,.45,.22,.09+k*.07))}
/* ---------- input ---------- */
let mouse=null,over=null;
const held=new Map(),hit=(x,y,only)=>(only?[only]:let_).find(l=>l.dead<=0&&x>=l.x-4&&x<=l.x+l.w+4&&y<=l.r.base+6&&y>=l.r.base-l.r.sy*100-(rows.length<2?l.p*30*l.r.sy:0));
cv.addEventListener('pointerdown',e=>{audio();touchT=t;const l=hit(e.clientX,e.clientY);
  if(l){poke(l,.3,true);held.set(e.pointerId,{l,n:.3})}else{rings.push({x:e.clientX,y:e.clientY,a:0});if(rings.length>4)rings.shift();if(ac)tone('sine',note(Math.random()*9|0),note(4)*2,.25,.35)}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mouse={x:e.clientX,y:e.clientY}});
cv.addEventListener('pointerleave',()=>mouse=null);
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{held.delete(e.pointerId);if(n==='pointerup'&&ac)audio()});
addEventListener('blur',()=>held.clear());
addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.key.length>1||document.activeElement?.tagName==='A'&&e.key===' ')return;
  audio();touchT=t;const k=e.key.toUpperCase();poke(let_.filter(l=>l.ch===k&&l.dead<=0).sort((a,b)=>a.goal-b.goal)[0]||let_[k.charCodeAt(0)%6],.3,true)});

/* ---------- loop ---------- */
function step(dt){
  t+=calm?0:dt;if(calm)touchT=t;
  for(const h of held.values()){h.n-=dt;if(h.n<0){h.n=.2;poke(h.l,.15,true)}}
  // the letter under the mouse lights up, and goes dark again when the mouse leaves
  if(mouse){const inside=l=>l&&l.dead<=0&&hit(mouse.x,mouse.y,l);if(!inside(over))over=hit(mouse.x,mouse.y)}else over=null;
  if(over&&!fin){if(over.awake<=0)over.v+=1.5;over.awake=Math.max(over.awake,.1);over.goal=Math.max(over.goal,.3)}
  for(const l of let_){
    if(l.dead>0){l.dead-=dt;if(l.dead<=0)l.sq=-.6;continue}
    if(l.hit)l.awake=Math.max(l.awake,.5);           // tapped letters stay awake until the finale
    l.awake-=dt;if(l.awake<=0)l.goal=0;else l.goal+=(.4-l.goal)*dt*.35;
    l.v+=((l.goal-l.p)*120-l.v*10)*dt;l.p+=l.v*dt;if(!fin&&l.hit&&l.goal>1.05&&l.p>1.05){pop(l,touchT>t-5);continue}
    l.kv+=(((l.awake>0?1:0)-l.k)*170-l.kv*15)*dt;l.k=Math.max(0,l.k+l.kv*dt);
    l.sq+=(0-l.sq)*(1-Math.exp(-dt*9));
  }
  finale(dt);place(1-Math.exp(-dt*14));
  if(!fin&&t-touchT>15&&let_.some(l=>l.hit)){for(const l of let_)l.hit=false}   // given up: back to sleep
  if(next){next.a+=dt*1.15;if(next.a>=1){scene=next.s;next=null;ui()}}
  for(const r of rings)r.a+=dt*.9;rings=rings.filter(r=>r.a<1);
  for(const b of bits){b.a+=dt;b.vy+=H*1.5*dt;b.x+=b.vx*dt;b.y+=b.vy*dt}bits=bits.filter(b=>b.y<H+50);
  for(const b of lines)b.a+=dt*2.6;lines=lines.filter(b=>b.a<1);
}
function draw(){
  g.setTransform(D,0,0,D,0,0);ground();if(next)wipe();
  for(const l of [...let_].sort((a,b)=>a.k-b.k||a.i-b.i))drawLetter(l);
  g.lineCap='round';g.strokeStyle=SCENES[scene].ui;for(const b of lines){const e=1-(1-b.a)**3,r=b.r+e*b.n*3,r2=r+b.n*(1-b.a);g.lineWidth=7*(1-b.a)+1;g.beginPath();g.moveTo(b.x+Math.cos(b.an)*r,b.y+Math.sin(b.an)*r);g.lineTo(b.x+Math.cos(b.an)*r2,b.y+Math.sin(b.an)*r2);g.stroke()}
  for(const b of bits){g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.r,0,TAU);g.fill()}
}
function loop(n){const dt=Math.min(.033,(n-last)/1000||0);last=n;step(dt);draw();requestAnimationFrame(loop)}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,60)});
size();ui();requestAnimationFrame(loop);
}
