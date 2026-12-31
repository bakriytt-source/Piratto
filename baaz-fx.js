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
const sparks=Array.from({length:40},()=>({s:sprite(0xffffff,1,0),v:V(),life:0}));
let next=0;
function burstAt(p,color){
  for(let i=0;i<18;i++){const k=sparks[next=(next+1)%sparks.length];k.s.position.copy(p);k.s.material.color.set(color);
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
