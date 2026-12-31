/* Baaz Pro: controls, camera, AI, water reflection, effects */
(()=>{
const clamp=T.MathUtils.clamp,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const me_=()=>P[me];
const flyBase=fly,animateBase=animate,damageBase=damage;
const look={pitch:0,id:null,y:0};

/* 1. flight: hard turn with Brake, lunge at a close enemy */
const uturn=e=>{if(!(e.uT>0))e.uT=.5};
fly=(e,x,y,boost,brake,dt)=>{
  if(e===me_()&&brake)x*=1.35;
  flyBase(e,x,y,boost,brake,dt);
  if(e===me_()&&e.atk>0){
    const o=P[1-me],d=o.p.clone().sub(e.p),len=d.length();
    if(len<24){e.yaw+=wrapA(Math.atan2(d.x,d.z)-e.yaw)*Math.min(1,dt*5);e.pitch+=(Math.asin(clamp(d.y/(len||1),-1,1))-e.pitch)*Math.min(1,dt*5)}
  }
};
const css=document.createElement('style');
css.textContent='#foe{position:fixed;color:#ff6a45;font-size:30px;pointer-events:none;text-shadow:0 0 6px #000;z-index:2}';
document.head.append(css);

/* 2. camera: drag empty screen to look anywhere, release to return */
const view=R.domElement;
view.addEventListener('pointerdown',e=>{look.id=e.pointerId;look.y=e.clientY});
view.addEventListener('pointermove',e=>{if(e.pointerId!==look.id)return;look.pitch=clamp(look.pitch+(e.clientY-look.y)*.007,-1.1,1.2);look.y=e.clientY});
addEventListener('pointerup',e=>{if(e.pointerId===look.id)look.id=null});addEventListener('pointercancel',()=>look.id=null);

const mark=document.createElement('div');mark.id='foe';$('hud').append(mark);
const eye=V(),aim=V();let ready=false,prev=performance.now(),punch=0;
function moveCamera(dt){
  if(look.id===null)look.pitch*=Math.max(0,1-dt*5);
  if(!mode||slow>0){ready=false;return}
  const e=me_(),yaw=e.yaw+orbit.a,p=clamp(e.pitch*.7+look.pitch,-1.25,1.25);
  const dir=V(Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p));
  const goal=e.p.clone().addScaledVector(dir,-12);goal.y+=3.2;
  goal.y=Math.max(goal.y,height(goal.x,goal.z)+2,2);
  if(!ready){eye.copy(goal);ready=true}
  eye.lerp(goal,Math.min(1,dt*14));
  cam.position.copy(eye);
  punch=Math.max(0,punch-dt*3);
  cam.position.x+=(Math.random()-.5)*punch;cam.position.y+=(Math.random()-.5)*punch;
  cam.lookAt(aim.copy(e.p).addScaledVector(dir,8));
  sky.position.copy(cam.position);
  /* enemy marker */
  cam.updateMatrixWorld();
  const o=P[1-me],s=o.p.clone().project(cam),seen=s.z<1&&Math.abs(s.x)<.9&&Math.abs(s.y)<.8;
  const sx=seen?s.x:clamp(s.z<1?s.x:-s.x,-.9,.9),sy=seen?s.y+.14:clamp(s.z<1?s.y:-.6,-.7,.7);
  mark.textContent=(seen?'▼ ':'◆ ')+Math.round(o.p.distanceTo(e.p))+'m';
  mark.style.left=(sx+1)*innerWidth/2-30+'px';mark.style.top=(1-sy)*innerHeight/2-15+'px';
}

/* 3. water reflection (small buffer, every second frame) */
const mirror=new T.WebGLRenderTarget(384,384),mcam=new T.PerspectiveCamera(),matrix=new T.Matrix4();
const clip=[new T.Plane(V(0,1,0),0)];
water.material=new T.ShaderMaterial({uniforms:{t:time,s:{value:sunDir},r:{value:mirror.texture},m:{value:matrix}},
  vertexShader:'uniform mat4 m;varying vec3 w;varying vec4 q;void main(){w=(modelMatrix*vec4(position,1.)).xyz;q=m*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`uniform float t;uniform vec3 s;uniform sampler2D r;varying vec3 w;varying vec4 q;void main(){
  vec3 N=normalize(vec3(sin(w.x*.12+t*1.5)*.05+sin(w.z*.31+t*2.)*.035,1.,cos(w.z*.15+t)*.05+sin(w.x*.27-t)*.035));
  vec3 V=normalize(cameraPosition-w);float f=.12+.88*pow(1.-max(dot(N,V),0.),4.);
  vec3 ref=texture2D(r,q.xy/q.w+N.xz*.35).rgb;
  vec3 c=mix(vec3(.01,.11,.14),ref,clamp(f,0.,.9));c+=vec3(1.,.8,.45)*pow(max(dot(reflect(-s,N),V),0.),180.)*4.;
  gl_FragColor=vec4(c,1.);}`});
let odd=0;
function reflect(renderer){
  if(odd^=1)return;
  const d=cam.getWorldDirection(V());
  mcam.position.set(cam.position.x,-cam.position.y,cam.position.z);
  mcam.up.set(0,-1,0);mcam.lookAt(mcam.position.x+d.x,mcam.position.y-d.y,mcam.position.z+d.z);
  mcam.projectionMatrix.copy(cam.projectionMatrix);mcam.updateMatrixWorld();
  matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
  water.visible=false;renderer.clippingPlanes=clip;
  const sp=sky.position.clone();sky.position.copy(mcam.position);
  renderer.setRenderTarget(mirror);renderer.render(scene,mcam);
  renderer.setRenderTarget(rt);renderer.clippingPlanes=[];water.visible=true;sky.position.copy(sp);
}
const renderBase=R.render.bind(R);let busy=false;
R.render=(s,c)=>{
  if(s===scene&&c===cam&&!busy){
    busy=true;const now=performance.now(),dt=Math.min(.05,(now-prev)/1000);prev=now;
    moveCamera(dt);reflect({set clippingPlanes(v){R.clippingPlanes=v},setRenderTarget:t=>R.setRenderTarget(t),render:renderBase});
    effects(dt);busy=false;
  }
  renderBase(s,c);
};

/* clouds */
const puff=tex(128,(g)=>{for(let i=0;i<14;i++){const x=30+Math.random()*68,y=50+Math.random()*30,q=g.createRadialGradient(x,y,0,x,y,30);
  q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}});
const clouds=Array.from({length:26},()=>{const c=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false,opacity:.75}));
  c.position.set((Math.random()-.5)*700,105+Math.random()*90,(Math.random()-.5)*700);const k=40+Math.random()*60;c.scale.set(k,k*.55,1);scene.add(c);return c});

/* impact ring */
const rings=[];
damage=(i,d)=>{
  damageBase(i,d);punch=i===me?2.2:1.2;
  const ring=new T.Mesh(new T.RingGeometry(.8,1.1,32),new T.MeshBasicMaterial({color:i===me?0xff4a2e:0xffd060,transparent:true,side:T.DoubleSide,depthWrite:false}));
  ring.position.copy(P[i].p);scene.add(ring);rings.push(ring);
};
function effects(dt){
  for(const c of clouds){c.position.x+=dt*3;if(c.position.x>360)c.position.x=-360}
  for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.scale.addScalar(dt*22);r.material.opacity-=dt*2;r.lookAt(cam.position);
    if(r.material.opacity<=0){scene.remove(r);r.geometry.dispose();r.material.dispose();rings.splice(i,1)}}
}
/* wings fold in a dive and on a strike */
animate=(e,dt)=>{
  animateBase(e,dt);
  const goal=e.atk>0?.75:e.pitch<-.35?.55:0;e.fold=(e.fold||0)+(goal-(e.fold||0))*Math.min(1,dt*8);
  e.m.wings.forEach(([a,b],k)=>{const s=k?1:-1;a.rotation.y=s*e.fold*.6;b.rotation.y=s*e.fold});
};

/* 4. smarter enemy */
let think=0,style='chase',side=1;
bot=dt=>{
  const e=P[1],t=P[0],d=t.p.clone().sub(e.p),len=d.length();
  think-=dt;
  const behindMe=fwd(t).dot(d.clone().negate().normalize())>.8&&len<30;
  if(think<=0){
    side=Math.random()<.5?-1:1;think=1+Math.random()*1.5;
    style=behindMe&&Math.random()<.7?'evade':e.p.y>t.p.y+15?'dive':Math.random()<.2?'climb':'chase';
    if(style==='evade'&&Math.random()<.5)uturn(e);
  }
  const aimAt=t.p.clone().addScaledVector(fwd(t),Math.min(1,len/45)*t.speed*.5).sub(e.p);
  if(style==='evade')aimAt.set(Math.sin(e.yaw+side*1.6),.3,Math.cos(e.yaw+side*1.6)).multiplyScalar(30);
  if(style==='climb')aimAt.y+=30;
  const l=aimAt.length()||1,dy=wrapA(Math.atan2(aimAt.x,aimAt.z)-e.yaw),dp=Math.asin(clamp(aimAt.y/l,-1,1))-e.pitch;
  fly(e,clamp(-dy*2.2,-1,1),clamp(-dp*2.4,-1,1),style!=='chase'||len>40,len<9&&style==='chase',dt);
  if(len<13&&fwd(e).dot(d.normalize())>.5&&Math.random()<dt*2.2)attack(1);
  if(t.atk>0&&len<20&&e.dodge<=0&&Math.random()<dt*2.5){e.dodge=.6}
};
})();
