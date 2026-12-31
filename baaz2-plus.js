/* Baaz extras: sounds, more feathers, combos, U-turn, look back */
(()=>{
window.lookSign=1;
let ac,wind,windGain,noiseBuf,lastFlap=0;
function audio(){
  if(ac)return ac.resume();
  try{ac=new AudioContext()}catch(e){return}
  noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const src=ac.createBufferSource();src.buffer=noiseBuf;src.loop=true;
  wind=ac.createBiquadFilter();wind.type='lowpass';windGain=ac.createGain();windGain.gain.value=0;
  src.connect(wind).connect(windGain).connect(ac.destination);src.start();
}
addEventListener('pointerdown',audio);
function env(node,vol,len){
  const g=ac.createGain(),t=ac.currentTime;
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+len);
  node.connect(g).connect(ac.destination);node.start(t);node.stop(t+len+.05);
}
function noise(freq,vol,len){
  if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter();
  s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=freq;s.connect(f);
  env({connect:x=>f.connect(x),start:t=>s.start(t),stop:t=>s.stop(t)},vol,len);
}
function screech(){
  if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),v=ac.createOscillator(),depth=ac.createGain(),f=ac.createBiquadFilter();
  o.type='sawtooth';o.frequency.setValueAtTime(2600,t);o.frequency.exponentialRampToValueAtTime(3300,t+.08);o.frequency.exponentialRampToValueAtTime(1500,t+.6);
  v.frequency.value=38;depth.gain.value=180;v.connect(depth).connect(o.frequency);v.start(t);v.stop(t+.7);
  f.type='bandpass';f.frequency.value=2800;f.Q.value=2.5;o.connect(f);
  env({connect:x=>f.connect(x),start:s=>o.start(s),stop:s=>o.stop(s)},.22,.65);
}
function thump(){
  if(!ac)return;const o=ac.createOscillator(),t=ac.currentTime;
  o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(40,t+.25);env(o,.6,.3);noise(900,.5,.18);
}

/* extra feather layers, finger tips and talons */
const under=fm(0x6e4520),edge=fm(0x1d1007),chest=fm(0x4a2c14),claw=std(0x15100a,{roughness:.25,metalness:.4});
for(const e of P){
  e.m.wings.forEach(([a,b],k)=>{
    const s=k?1:-1;
    for(let i=0;i<10;i++){quill(a,under,.34,.62,s*i*.23,.15,.34);quill(b,under,.3,.6,s*i*.2,.11,.26,-s*i*.06)}
    for(let i=0;i<5;i++)quill(b,edge,.22,1.7+i*.22,s*(1.7+i*.14),-.03,.05-i*.04,-s*(.55+i*.2));
  });
  for(let i=-3;i<=3;i++){quill(e.m,chest,.34,.8,i*.17,.66,.4+Math.abs(i)*.04,-i*.06);quill(e.m,under,.4,1.1,i*.11,.14,-1,-i*.09)}
  for(const s of[-1,1])for(const t of[-.14,0,.14])part(e.m,new T.ConeGeometry(.045,.34,6),claw,s*.35+t,-1.12,-.58).rotation.x=2.9;
}

/* sounds + combo */
const attackBase=attack,damageBase=damage,hits=[{n:0,at:0},{n:0,at:0}];
attack=i=>{if(P[i].cd<=0&&!over){screech();noise(500,.3,.35)}attackBase(i)};
damage=(i,d)=>{
  const h=hits[i],now=performance.now();
  h.n=now-h.at<3500?h.n+1:1;h.at=now;
  const bonus=Math.min(h.n-1,3)*3;
  damageBase(i,d+bonus);thump();navigator.vibrate?.(h.n>2?[60,40,90]:50);
  if(h.n>1&&!over){say(h.n>2?'TALON STORM x'+h.n:'COMBO x2');screech();if(h.n>2)burst(P[i].p)}
};
setInterval(()=>{
  if(!ac||!mode)return;
  const e=P[me],fast=Math.max(0,Math.min(1,(e.speed-14)/44));
  windGain.gain.setTargetAtTime(.06+fast*.25,ac.currentTime,.15);
  wind.frequency.setTargetAtTime(300+fast*1800,ac.currentTime,.15);
  const beat=Math.floor(e.flap/(Math.PI*2));
  if(beat!==lastFlap){lastFlap=beat;noise(260,.18,.22)}
},80);
})();

/* ===== Flight, camera and AI upgrades ===== */
let orbit={a:0,target:0,hold:false,t:0},drag=null,lx=0;
const ptr=e=>e.target.closest&&e.target.closest('#stick,#btns,#menu,button');
addEventListener('pointerdown',e=>{if(!mode||ptr(e))return;drag=e.pointerId;lx=e.clientX;orbit.t=Date.now()});
addEventListener('pointermove',e=>{if(drag!==e.pointerId)return;orbit.target=Math.max(-Math.PI,Math.min(Math.PI,orbit.target-(e.clientX-lx)*.012));lx=e.clientX;orbit.t=Date.now()});
addEventListener('pointerup',e=>{if(drag===e.pointerId)drag=null});
addEventListener('pointercancel',()=>drag=null);
/* camera eases back behind the eagle after 1.5s without touch */
setInterval(()=>{
  if(!drag&&!orbit.hold&&Date.now()-orbit.t>1500)orbit.target*=.94;
  const goal=orbit.hold?Math.PI:orbit.target;
  orbit.a+=(goal-orbit.a)*.22;
},16);
const turnBtn=document.getElementById('bTurn'),backBtn=document.getElementById('bBack');
turnBtn.onpointerdown=()=>{if(mode&&!(P[me].uT>0))P[me].uT=.5};
backBtn.onpointerdown=()=>orbit.hold=true;
backBtn.onpointerup=backBtn.onpointerleave=backBtn.onpointercancel=()=>orbit.hold=false;
