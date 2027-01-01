/* Baaz FX: who hit whom, name tags, sparks, sky details */
(()=>{
const css=document.createElement('style');
css.textContent=`
#fx{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden;font-family:system-ui,sans-serif;font-weight:900}
#fx div{position:absolute;white-space:nowrap;text-shadow:0 2px 6px #000}
#fx .tag{transform:translate(-50%,-100%);font-size:13px;text-align:center}
#fx .tag i{display:block;width:64px;height:6px;margin:2px auto 0;background:#0009;border-radius:4px;overflow:hidden}
#fx .tag b{display:block;height:100%}
#fx .banner{left:50%;top:23%;transform:translateX(-50%);padding:8px 16px;border-radius:99px;font-size:17px;border:2px solid;background:#000b;animation:fxin .25s ease-out}
#fx .num{font-size:34px;transform:translate(-50%,-50%);animation:fxup .9s ease-out forwards}
#fx .x{left:50%;top:46%;font-size:54px;color:#ffd35a;transform:translate(-50%,-50%);animation:fxup .4s forwards}
#fx .hurt{inset:0;box-shadow:inset 0 0 90px 30px #ff1f1fcc;animation:fxfade .6s forwards}
@keyframes fxin{from{transform:translateX(-50%) scale(1.5);opacity:0}}
@keyframes fxup{to{margin-top:-55px;opacity:0}}
@keyframes fxfade{to{opacity:0}}
#bBack,#bTurn{font-size:15px;line-height:1.1}`;
document.head.append(css);
const layer=document.body.appendChild(Object.assign(document.createElement('div'),{id:'fx'}));
const add=(cls,text,color,life)=>{const d=document.createElement('div');d.className=cls;d.textContent=text;if(color)d.style.color=d.style.borderColor=color;layer.append(d);if(life)setTimeout(()=>d.remove(),life);return d};
const COLOR=['#4dff9a','#ff5338'];
const colorOf=i=>i===me?COLOR[0]:COLOR[1],nameOf=i=>i===me?'TUM':'DUSHMAN';
const tags=[0,1].map(()=>{const t=add('tag','');t.append(document.createElement('span'),document.createElement('i'));t.lastChild.append(document.createElement('b'));return t});
const onScreen=p=>{const s=p.clone().project(cam);return {x:(s.x+1)*innerWidth/2,y:(1-s.y)*innerHeight/2,seen:s.z<1&&Math.abs(s.x)<1&&Math.abs(s.y)<1}};

/* soft glow texture used for sparks, auras and the sun */
const glow=tex(64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.3,'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
const sprite=(color,size,opacity)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(size,size,1);scene.add(s);return s};
const sun=sprite(0xffd9a0,190,.8);
const sparks=Array.from({length:80},()=>({s:sprite(0xffffff,1,0),v:V(),life:0}));
let next=0;
function burstAt(p,color){
  for(let i=0;i<32;i++){const k=sparks[next=(next+1)%sparks.length];k.s.position.copy(p);k.s.material.color.set(color);
    k.v.set(Math.random()-.5,Math.random()-.4,Math.random()-.5).multiplyScalar(34);k.life=.7}
}
/* distant flock */
const wing=new T.MeshBasicMaterial({color:0x26313a,side:T.DoubleSide});
const flock=Array.from({length:9},(_,i)=>{const b=new T.Group();
  for(const s of[-1,1]){const w=new T.Mesh(new T.PlaneGeometry(2.4,.6),wing);w.position.x=s*1.1;const h=new T.Group();h.add(w);b.add(h)}
  b.userData={a:i*.14,r:190+i%3*9,y:110+i%4*5};scene.add(b);return b});

const damagePrev=damage;
let banner;
damage=(i,d)=>{
  const before=P[i].hp;
  damagePrev(i,d);
  const lost=Math.round(before-P[i].hp);
  if(lost<=0)return;
  const who=1-i,c=colorOf(who);
  banner?.remove();banner=add('banner',`${nameOf(who)}  ⚔️  ${nameOf(i)}   −${lost}`,c,1700);
  const at=onScreen(P[i].p),n=add('num','−'+lost,c,950);
  n.style.left=(at.seen?at.x:innerWidth/2)+'px';n.style.top=(at.seen?at.y:innerHeight*.45)+'px';
  if(i===me)add('hurt','',null,650);else add('x','✖',null,420);
  burstAt(P[i].p,c);
};

let last=performance.now();
function tick(now){
  requestAnimationFrame(tick);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  layer.style.display=mode?'':'none';
  sun.position.copy(cam.position).addScaledVector(sunDir,420);
  for(const k of sparks)if(k.life>0){k.life-=dt;k.s.position.addScaledVector(k.v,dt);k.v.y-=18*dt;k.s.material.opacity=Math.max(0,k.life/.7);const z=.5+k.life*2.5;k.s.scale.set(z,z,1)}
  for(const b of flock){const u=b.userData;u.a+=dt*.06;b.position.set(Math.cos(u.a)*u.r,u.y,Math.sin(u.a)*u.r);b.rotation.y=-u.a;
    const f=Math.sin(now*.008+u.r+u.y)*.5;b.children[0].rotation.z=-f;b.children[1].rotation.z=f}
  if(!mode)return;
  tags.forEach((t,i)=>{
    const at=onScreen(P[i].p.clone().add(V(0,2.6,0)));
    t.style.display=at.seen?'':'none';t.style.left=at.x+'px';t.style.top=at.y+'px';
    t.style.color=colorOf(i);t.firstChild.textContent=(P[i].atk>0?'⚔️ ':'')+nameOf(i);
    const bar=t.lastChild.firstChild;bar.style.width=Math.max(0,P[i].hp)+'%';bar.style.background=colorOf(i);
  });
}
requestAnimationFrame(tick);
})();

/* ===== Solid bodies + hit impact ===== */
(()=>{
const R_BODY=5;
/* each eagle gets its own materials so only the one that is hit flashes */
for(const e of P){const own=new Map();e.m.traverse(o=>{if(o.isMesh){if(!own.has(o.material)){const m=o.material.clone();m.userData={glow:m.emissive.clone()};own.set(o.material,m)}o.material=own.get(o.material)}});e.mats=[...own.values()];e.kick=V();e.stun=0}

/* solid bodies: no bounce, no side slide. Block only while closing in; moving away is free */
let prevRel=null;
function separate(){
  const a=P[0],b=P[1],rel=b.p.clone().sub(a.p);
  if(prevRel){
    const step=rel.clone().sub(prevRel),len2=step.dot(step);
    const k=len2?Math.max(0,Math.min(1,-prevRel.dot(step)/len2)):0;
    if(step.dot(prevRel)<0&&prevRel.clone().addScaledVector(step,k).length()<R_BODY){
      const n=(prevRel.length()>.1?prevRel.clone():V(0,1,0)).normalize();
      const fix=n.multiplyScalar(R_BODY).sub(rel);
      if(mode==='bot'){a.p.addScaledVector(fix,-.5);b.p.addScaledVector(fix,.5)}
      else P[me].p.addScaledVector(fix,me?1:-1);
      rel.copy(b.p).sub(a.p);
    }
  }
  prevRel=rel;
}

const animateHit=animate;
animate=(e,dt)=>{
  if(e===P[0]&&mode&&!over)separate();
  animateHit(e,dt);
  e.stun=Math.max(0,e.stun-dt);e.kick.multiplyScalar(Math.max(0,1-dt*9));
  const k=e.stun/.35;
  e.m.position.add(e.kick);
  e.m.rotation.x+=Math.sin(k*18)*k*.5;e.m.rotation.z+=Math.sin(k*23)*k*.7;
  const f=Math.max(0,(e.stun-.2)/.15);
  for(const m of e.mats){const g=m.userData.glow;m.emissive.setRGB(g.r+f,g.g+f*.55,g.b+f*.35)}
};

let ac,buf;
addEventListener('pointerdown',()=>{
  if(ac)return ac.resume();
  try{ac=new AudioContext()}catch(e){return}
  buf=ac.createBuffer(1,ac.sampleRate*.2|0,ac.sampleRate);
  const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);
});
function smack(){
  if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),g=ac.createGain();
  s.buffer=buf;g.gain.value=.9;s.connect(g).connect(ac.destination);s.start(t);
  const o=ac.createOscillator(),v=ac.createGain();o.type='triangle';
  o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(45,t+.18);
  v.gain.setValueAtTime(.7,t);v.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+.22);
}
const star=new T.Sprite(new T.SpriteMaterial({map:tex(64,g=>{g.translate(32,32);g.fillStyle='#fff';g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?7:31;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill()}),color:0xfff0b0,transparent:true,depthTest:false,blending:T.AdditiveBlending}));
star.visible=false;scene.add(star);let starLife=0;

const damageHit=damage;
damage=(i,d)=>{
  const before=P[i].hp;damageHit(i,d);if(P[i].hp>=before)return;
  const v=P[i],a=P[1-i],dir=v.p.clone().sub(a.p).normalize();
  v.stun=.35;v.kick.copy(dir).multiplyScalar(3.5);a.kick.copy(dir).multiplyScalar(-1.8);
  star.position.copy(a.p).lerp(v.p,.7);starLife=.16;star.material.rotation=Math.random()*3;
  cam.fov-=i===me?6:10;smack();
};
let last=performance.now();
(function tick(now){
  requestAnimationFrame(tick);
  const dt=Math.max(0,Math.min(.05,((now||last)-last)/1000));last=now||last;
  starLife-=dt;star.visible=starLife>0;
  if(star.visible){const z=4+(.16-starLife)*50;star.scale.set(z,z,1);star.material.opacity=starLife/.16}
})();
})();
