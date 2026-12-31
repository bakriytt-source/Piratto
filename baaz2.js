const T=THREE,$=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const R=new T.WebGLRenderer({powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
document.body.prepend(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.5,2500),time={value:0};
const sunDir=V(.45,.55,.7).normalize();
scene.fog=new T.FogExp2(0x9fc4dd,.0022);
scene.add(new T.HemisphereLight(0xbfdcff,0x3d4a22,.8));
const sun=new T.DirectionalLight(0xffdfa8,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:400});sun.shadow.bias=-.0008;
scene.add(sun,sun.target);
const flash=new T.PointLight(0xffc060,0,60);scene.add(flash);

// Sky + sun
const sky=new T.Mesh(new T.SphereGeometry(1800,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{s:{value:sunDir},t:time},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 s;uniform float t;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),a=max(dot(v,s),0.);
vec3 c=mix(vec3(.55,.7,.8),vec3(.04,.17,.48),pow(y,.6));
c+=vec3(1.,.6,.25)*pow(a,8.)*.4+vec3(1.,.9,.7)*(pow(a,700.)*8.+pow(a,80.)*.5);
vec2 p=v.xz/(v.y+.12)*2.+t*.01;float k=n(p)*.6+n(p*2.7)*.3+n(p*7.)*.1;
c=mix(c,vec3(1.,.93,.85),smoothstep(.52,.8,k)*smoothstep(0.,.2,v.y)*.85);
gl_FragColor=vec4(c,1.);}`}));scene.add(sky);

// Heightfield terrain
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5;return s-Math.floor(s)};
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b),l=T.MathUtils.lerp;
return l(l(hash(i,j),hash(i+1,j),u),l(hash(i,j+1),hash(i+1,j+1),u),v)}
function height(x,z){let h=0,a=1,f=.006;for(let i=0;i<5;i++){h+=noise(x*f,z*f)*a;a*=.5;f*=2.1}
return Math.pow(h/1.9,2.6)*170-16+Math.min(60,Math.max(0,Math.hypot(x,z)-260)*.25)}
function tex(n,draw){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);return new T.CanvasTexture(c)}
const grain=tex(128,(g,n)=>{for(let i=0;i<n*n;i++){const v=110+Math.random()*145|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i%n,i/n|0,1,1)}});
grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(90,90);
const tg=new T.PlaneGeometry(1100,1100,180,180);tg.rotateX(-Math.PI/2);
const tp=tg.attributes.position,col=[],C=new T.Color();
for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),h=height(x,z);tp.setY(i,h);
C.set(h<2?0xb8a168:h<30?0x2f6b24:h<52?0x66604f:0xeef4ff).multiplyScalar(.8+noise(x*.08,z*.08)*.4);col.push(C.r,C.g,C.b)}
tg.setAttribute('color',new T.Float32BufferAttribute(col,3));tg.computeVertexNormals();
const land=new T.Mesh(tg,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,roughnessMap:grain,bumpMap:grain,bumpScale:.8}));
land.receiveShadow=true;scene.add(land);

// Jungle with vertex wind
const leaf=new T.MeshStandardMaterial({color:0x1f5a22,roughness:.85,flatShading:true});
leaf.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',
`#include <begin_vertex>
float w=max(position.y,0.)*.09;transformed.x+=sin(uT*2.+instanceMatrix[3].x*.1)*w;transformed.z+=cos(uT*1.6+instanceMatrix[3].z*.1)*w;`)};
const cone=new T.ConeGeometry(2.6,8,7,3);cone.translate(0,4,0);
const trees=new T.InstancedMesh(cone,leaf,2600),M=new T.Object3D();let n=0;
for(let i=0;i<14000&&n<2600;i++){const x=(Math.random()-.5)*800,z=(Math.random()-.5)*800,h=height(x,z);
if(h<2||h>32)continue;M.position.set(x,h-.5,z);M.scale.setScalar(.6+Math.random()*.9);M.updateMatrix();trees.setMatrixAt(n++,M.matrix)}
trees.count=n;trees.receiveShadow=true;scene.add(trees);

// Fresnel water
const water=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.ShaderMaterial({uniforms:{t:time,s:{value:sunDir}},
vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
fragmentShader:`uniform float t;uniform vec3 s;varying vec3 w;void main(){
vec3 N=normalize(vec3(sin(w.x*.12+t*1.5)*.06+sin(w.z*.31+t*2.)*.04,1.,cos(w.z*.15+t)*.06+sin(w.x*.27-t)*.04));
vec3 V=normalize(cameraPosition-w);float f=.03+.97*pow(1.-max(dot(N,V),0.),5.);
vec3 c=mix(vec3(.01,.12,.15),vec3(.45,.65,.85),f);c+=vec3(1.,.8,.45)*pow(max(dot(reflect(-s,N),V),0.),180.)*4.;
gl_FragColor=vec4(c,1.);}`}));water.rotation.x=-Math.PI/2;scene.add(water);

// Procedural eagle with alpha cutout feathers
const feather=tex(128,(g,n)=>{g.fillStyle='#fff';g.beginPath();g.moveTo(64,2);g.bezierCurveTo(112,30,100,100,66,126);g.bezierCurveTo(30,100,18,30,64,2);g.fill();
g.globalCompositeOperation='destination-out';g.lineWidth=2;for(let y=30;y<100;y+=17){g.beginPath();g.moveTo(12,y-14);g.lineTo(55,y+8);g.moveTo(116,y-8);g.lineTo(76,y+12);g.stroke()}
g.globalCompositeOperation='source-atop';g.strokeStyle='#777';g.lineWidth=3;g.beginPath();g.moveTo(64,0);g.lineTo(65,128);g.stroke()});
const std=(color,o={})=>new T.MeshStandardMaterial(Object.assign({color,roughness:.65,metalness:.08},o));
const fm=c=>std(c,{map:feather,alphaTest:.5,side:T.DoubleSide});
function quill(parent,m,w,l,x,y,z,ry=0){const g=new T.PlaneGeometry(w,l);g.rotateX(-Math.PI/2);g.translate(0,0,-l/2);
const q=new T.Mesh(g,m);q.position.set(x,y,z);q.rotation.y=ry;q.castShadow=true;parent.add(q)}
function part(p,g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;p.add(o);return o}
function eagle(accent){
const g=new T.Group(),body=std(0x3a2314,{roughnessMap:grain}),white=std(0xf4efe2),gold=std(0xffb014,{roughness:.3,metalness:.3});
const dark=fm(0x2b190e),mid=fm(0x5a371c),tip=fm(accent),ball=new T.SphereGeometry(1,20,14);
part(g,ball,body,0,0,0,.75,.7,1.7);part(g,ball,white,0,.35,1.6,.48,.48,.65);
part(g,new T.ConeGeometry(.22,.75,10),gold,0,.28,2.4).rotation.x=1.85;
for(const s of[-1,1]){part(g,ball,std(0xffd000,{emissive:0xaa6600}),s*.34,.48,1.95,.09,.09,.09);
part(g,new T.ConeGeometry(.16,.8,6),gold,s*.35,-.75,-.4).rotation.x=2.6}
for(let i=-4;i<=4;i++)quill(g,fm(0xeee8d8),.55,2,i*.08,0,-1.2,-i*.12);
g.wings=[-1,1].map(s=>{const a=new T.Group(),b=new T.Group();a.position.set(s*.5,.2,.3);b.position.x=s*2.2;a.add(b);g.add(a);
part(a,ball,body,s*1.1,0,0,1.3,.14,.45);part(b,ball,body,s*.9,0,0,1,.09,.28);
for(let i=0;i<9;i++){quill(a,dark,.55,1.9,s*i*.27,0,0);quill(a,mid,.5,1,s*i*.27,.08,.15);
quill(b,i>5?tip:dark,.5,2+i*.08,s*i*.22,-.01*i,0,-s*i*.11)}
return[a,b]});
scene.add(g);return g}

// Fighters
const mk=(c,z,yaw)=>({m:eagle(c),p:V(0,75,z),yaw,pitch:0,roll:0,hp:100,cd:0,atk:0,dodge:0,speed:28,st:1,flap:0});
const P=[mk(0x4fc8ff,-60,0),mk(0xff4a2e,60,Math.PI)];
let me=0,mode=null,conn=null,slow=0,over=false,clock=0,sendT=0,shake=0,txtT=0;
const fwd=e=>V(Math.sin(e.yaw)*Math.cos(e.pitch),Math.sin(e.pitch),Math.cos(e.yaw)*Math.cos(e.pitch));
const say=(t,s=1.2)=>{$('msg').textContent=t;txtT=s};
const bits=[],bitG=new T.PlaneGeometry(.25,.9);
function burst(p){for(let i=0;i<40;i++){const b=new T.Mesh(bitG,fm(i%3?0x6a4120:0xffffff));b.position.copy(p);
b.v=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(18);b.life=1.5;scene.add(b);bits.push(b)}}
function damage(i,d){const e=P[i];e.hp=Math.max(0,e.hp-d);$(i===me?'hp0':'hp1').style.width=e.hp+'%';
slow=1.3;shake=1;flash.position.copy(e.p);flash.intensity=12;burst(e.p);say(d>15?'CRITICAL STRIKE!':'TALON HIT!');
if(!e.hp){over=true;say(i===me?'Haar gaye':'Jeet gaye!',99);setTimeout(()=>location.reload(),5000)}}
function attack(i){const e=P[i];if(e.cd>0||over)return;e.cd=1.1;e.atk=.5}
function strike(i){const a=P[i],j=1-i,b=P[j],to=b.p.clone().sub(a.p),dist=to.length();
if(dist>13||fwd(a).dot(to.normalize())<.45)return false;
const d=10+Math.random()*9|0;
if(mode==='bot'){if(b.dodge>0){say('Dodge!');return true}damage(j,d)}else conn.send({t:'hit',d});
return true}

// Input
const inp={x:0,y:0,boost:0,brake:0},keys={},st=$('stick'),kn=$('knob');let sid=null;
function move(e){const r=st.getBoundingClientRect();let x=(e.clientX-r.x-65)/50,y=(e.clientY-r.y-65)/50;const l=Math.max(1,Math.hypot(x,y));
inp.x=x/l;inp.y=y/l;kn.style.transform=`translate(${inp.x*40}px,${inp.y*40}px)`}
st.onpointerdown=e=>{sid=e.pointerId;st.setPointerCapture(sid);move(e)};
st.onpointermove=e=>{if(e.pointerId===sid)move(e)};
st.onpointerup=st.onpointercancel=()=>{sid=null;inp.x=inp.y=0;kn.style.transform=''};
function hold(id,k){const b=$(id);b.onpointerdown=()=>inp[k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>inp[k]=0}
hold('bBoost','boost');hold('bBrake','brake');
const dodge=()=>{const e=P[me];if(e.st>.3&&e.dodge<=0){e.st-=.3;e.dodge=.6}};
$('bHit').onpointerdown=()=>attack(me);$('bDodge').onpointerdown=dodge;
onkeydown=e=>{keys[e.code]=1;if(e.code==='Space')attack(me);if(e.code==='KeyE')dodge()};onkeyup=e=>keys[e.code]=0;

function fly(e,x,y,boost,brake,dt){
e.yaw-=x*3.6*dt;e.pitch=T.MathUtils.clamp(e.pitch-y*2.6*dt,-1.3,1.3);
if((e.uT||0)>0){e.yaw-=dt*Math.PI/.5;e.uT-=dt}
if(!x&&!y)e.pitch*=1-dt*.6;
const b=boost&&e.st>0;e.st=T.MathUtils.clamp(e.st+(b?-.3:.15)*dt,0,1);
e.speed+=((b?58:brake?14:30)+(e.atk>0?35:0)-e.speed)*Math.min(1,dt*4);
e.p.addScaledVector(fwd(e),e.speed*dt);e.roll+=(x*.8-e.roll)*Math.min(1,dt*6);
const floor=Math.max(height(e.p.x,e.p.z),0)+4;if(e.p.y<floor){e.p.y=floor;e.pitch=Math.max(e.pitch,.3)}
if(e.p.y>170){e.p.y=170;e.pitch=Math.min(e.pitch,0)}
if(Math.hypot(e.p.x,e.p.z)>260){const w=Math.atan2(-e.p.x,-e.p.z);e.yaw+=Math.atan2(Math.sin(w-e.yaw),Math.cos(w-e.yaw))*dt*2}}
function bot(dt){const e=P[1],t=P[0],d=t.p.clone().sub(e.p),len=d.length(),w=Math.atan2(d.x,d.z);
const dy=Math.atan2(Math.sin(w-e.yaw),Math.cos(w-e.yaw)),dp=Math.asin(d.y/(len||1))-e.pitch;
fly(e,T.MathUtils.clamp(-dy*1.5,-.75,.75),T.MathUtils.clamp(-dp*2,-1,1),len>50,len<8,dt);
if(len<11&&Math.random()<dt*1.6)attack(1);if(t.atk>0&&len<18&&Math.random()<dt*1.5&&e.dodge<=0)e.dodge=.6}
function animate(e,dt){
e.cd-=dt;e.dodge-=dt;e.flap+=dt*(e.speed>40?11:6);
const i=P.indexOf(e);if(e.atk>0){e.atk-=dt;if((mode==='bot'||i===me)&&!e.done&&strike(i))e.done=1}else e.done=0;
e.m.position.copy(e.p);e.m.rotation.set(-e.pitch+(e.atk>0?-.7:0),e.yaw,e.roll+(e.dodge>0?e.dodge/.6*Math.PI*2:0),'YXZ');
const f=Math.sin(e.flap);e.m.wings.forEach(([a,b],k)=>{const s=k?1:-1;a.rotation.z=s*f*.5;b.rotation.z=s*Math.sin(e.flap-.9)*.4})}

// Cinematic post: ACES, grading, speed lines, impact frame
const rt=new(R.capabilities.isWebGL2?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget)(1,1,{type:T.HalfFloatType});
const U={m:{value:rt.texture},t:time,sp:{value:0},hit:{value:0}};
const post=new T.Scene(),pc=new T.OrthographicCamera(-1,1,1,-1,0,1);
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position,1.);}',
fragmentShader:`uniform sampler2D m;uniform float t,sp,hit;varying vec2 u;
void main(){vec2 d=u-.5;float r=length(d);
vec3 c=vec3(texture2D(m,u-d*hit*.025).r,texture2D(m,u).g,texture2D(m,u+d*hit*.025).b);
c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(.4545));
float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.2-hit*.6);c*=mix(vec3(.9,.98,1.1),vec3(1.08,1.02,.92),l);
float a=atan(d.y,d.x),k=fract(sin(floor(a*90.)+floor(t*24.)*7.)*4375.);
c+=step(.93,k)*smoothstep(.3,.65,r)*max(sp,hit)*.7;
c*=1.-r*r*.7;if(abs(d.y)>.5-hit*.09)c=vec3(0.);
gl_FragColor=vec4(c,1.);}`})));
function size(){const w=innerWidth,h=innerHeight,p=R.getPixelRatio();R.setSize(w,h);rt.setSize(w*p,h*p);cam.aspect=w/h;cam.updateProjectionMatrix()}
onresize=size;size();

// Start + online (PeerJS)
function start(m){mode=m;$('menu').style.display='none';$('hud').style.display='block';say('FIGHT!');
const e=P[me],f=fwd(e);cam.position.copy(e.p).addScaledVector(f,-12).add(V(0,4,0))}
function link(c){conn=c;c.on('open',()=>start('net'));
c.on('data',d=>{const o=P[1-me];
if(d.t==='s'){o.net=d;o.speed=d.v;if(d.a&&o.atk<=0)o.atk=.5;o.dodge=d.g}
if(d.t==='hit'){if(P[me].dodge>0)say('Dodge!');else{damage(me,d.d);c.send({t:'ok',d:d.d})}}
if(d.t==='ok')damage(1-me,d.d)});
c.on('close',()=>{if(!over){over=true;say('Opponent chala gaya',99);setTimeout(()=>location.reload(),3000)}})}
const info=t=>$('info').textContent=t,ID='baaz-duel-';
function host(code=String(1000+Math.random()*9000|0)){me=0;const p=new Peer(ID+code);info('Connect ho raha hai...');
p.on('open',()=>info('Room code: '+code+'. Dost ko bhejo, wait karo.'));p.on('connection',c=>{if(!conn)link(c)});p.on('error',e=>info('Error: '+e.type+'. Dobara try karo.'))}
function join(code){me=1;const p=new Peer();info('Join ho raha hai...');p.on('open',()=>link(p.connect(ID+code)));p.on('error',e=>info('Room nahi mila ya net issue ('+e.type+')'))}
$('bot').onclick=()=>start('bot');$('host').onclick=()=>host();$('join').onclick=()=>join($('code').value.trim());
// Apne app se: index.html?host=1234 ya ?join=1234
const q=new URLSearchParams(location.search);if(q.get('host'))host(q.get('host'));if(q.get('join'))join(q.get('join'));

let last=performance.now();
R.setAnimationLoop(now=>{
const real=Math.min((now-last)/1000,.05);last=now;
const dt=real*(slow>0?.25:1);slow-=real;clock+=dt;time.value=clock;
const e=P[me],o=P[1-me];
if(mode){
if(!over)fly(e,inp.x||(keys.KeyD|0)-(keys.KeyA|0),inp.y||(keys.KeyS|0)-(keys.KeyW|0),inp.boost||keys.ShiftLeft,inp.brake||keys.KeyQ,dt);
if(mode==='bot'&&!over)bot(dt);
if(o.net){const s=o.net,k=Math.min(1,dt*10);o.p.lerp(V(...s.p),k);o.yaw+=Math.atan2(Math.sin(s.y-o.yaw),Math.cos(s.y-o.yaw))*k;o.pitch=s.x;o.roll=s.r}
sendT-=real;if(conn&&conn.open&&sendT<0){sendT=.05;conn.send({t:'s',p:e.p.toArray(),y:e.yaw,x:e.pitch,r:e.roll,v:e.speed,a:e.atk>0,g:e.dodge})}
}
P.forEach(x=>animate(x,dt));
for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.life-=dt;b.position.addScaledVector(b.v,dt);b.v.multiplyScalar(1-dt);b.v.y-=4*dt;b.rotation.x+=dt*8;b.rotation.z+=dt*5;
if(b.life<0){scene.remove(b);b.material.dispose();bits.splice(i,1)}}
if(!mode){const a=clock*.25;cam.position.set(e.p.x+Math.sin(a)*13,e.p.y+3,e.p.z+Math.cos(a)*13);cam.lookAt(e.p)}
else{const f=fwd(e).multiplyScalar(window.lookSign||1),side=V(f.z,0,-f.x).normalize();const cd=Math.abs(orbit.a)>.01?V(Math.sin(e.yaw+orbit.a),0,Math.cos(e.yaw+orbit.a)):f;
const goal=e.p.clone().addScaledVector(cd,slow>0?-4:-11).add(V(0,3.2,0));if(slow>0)goal.addScaledVector(side,9);
cam.position.lerp(goal,Math.min(1,real*8));
shake=Math.max(0,shake-real*2);cam.position.x+=(Math.random()-.5)*shake;cam.position.y+=(Math.random()-.5)*shake;
cam.lookAt(slow>0?e.p.clone().lerp(o.p,.5):e.p.clone().addScaledVector(f,10))}
cam.fov+=((slow>0?52:62+(e.speed-28)*.75)-cam.fov)*Math.min(1,real*5);cam.updateProjectionMatrix();
U.sp.value=mode?T.MathUtils.clamp((e.speed-34)/24,0,1):0;U.hit.value=T.MathUtils.clamp(slow,0,1);
flash.intensity*=1-real*3;$('stm').style.width=e.st*100+'%';
txtT-=real;if(txtT<0)$('msg').textContent='';
sky.position.copy(cam.position);sun.target.position.copy(e.p);sun.position.copy(e.p).addScaledVector(sunDir,150);
R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(post,pc);
});
