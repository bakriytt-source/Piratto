(()=>{
const DUR=2600,c=document.createElement('canvas'),g=c.getContext('2d');
if(!g)return;
c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999;background:#030604;touch-action:none;transition:opacity .45s';
document.documentElement.append(c); /* works from <head>, before the app is drawn */
let W,H,done=false;
const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0)};
size();addEventListener('resize',size);
const end=()=>{if(done)return;done=true;c.style.opacity=0;setTimeout(()=>{c.remove();removeEventListener('resize',size)},480)};
setTimeout(end,DUR+600); /* safety: can never stay stuck */

/* one feather, length 100, built once and reused */
const F=new Path2D('M0 -7C30 -15 75 -12 96 -4Q104 1 95 6C70 13 30 12 0 7Z'),S=new Path2D('M2 0Q50 -2 94 1');
const grad=(a,b,d)=>{const x=g.createLinearGradient(0,-12,100,12);x.addColorStop(0,a);x.addColorStop(.55,b);x.addColorStop(1,d);return x};
const dark=grad('#3a2414','#22150c','#0c0805'),mid=grad('#5c3b20','#3b2413','#1a1009'),light=grad('#8a5c32','#5a381d','#2c1b0e'),white=grad('#ffffff','#eef0ea','#b9bdb2');
function feather(x,y,angle,len,wide,fill,rim){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(len/100,wide);
  g.fillStyle=fill;g.fill(F);
  g.lineWidth=.9;g.strokeStyle=rim?'rgba(110,255,160,.38)':'rgba(255,220,170,.16)';g.stroke(F);
  g.strokeStyle='rgba(255,225,185,.22)';g.stroke(S);
  g.restore();
}
const lerp=(a,b,t)=>a+(b-a)*t;

function wing(phase){
  const up=Math.sin(phase),lag=Math.sin(phase-.9);
  const a1=-.18-up*.55,a2=a1+.12-lag*.45;
  const s=[18,-6],e=[s[0]+Math.cos(a1)*62,s[1]+Math.sin(a1)*62],w=[e[0]+Math.cos(a2)*66,e[1]+Math.sin(a2)*66];
  const at=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
  /* primaries: spread "fingers" at the wing tip */
  for(let i=9;i>=0;i--){
    const t=i/9,p=at(e,w,.65+t*.35);
    feather(p[0],p[1],lerp(1.35,a2-.12-lag*.12,t),lerp(66,100,Math.sin(t*2.3)),lerp(1.05,.75,t),dark,i>6);
  }
  /* secondaries */
  for(let i=0;i<13;i++){
    const t=i/12,p=t<.5?at(s,e,t*2):at(e,w,(t-.5)*1.6);
    feather(p[0],p[1],lerp(1.85,1.25,t)+up*.05+Math.sin(phase*2+i)*.02,66,1.15,i%2?dark:mid);
  }
  /* coverts: three overlapping rows */
  [[46,mid],[31,light],[18,mid]].forEach(([len,col],row)=>{
    for(let i=0;i<17;i++){
      const t=i/16,p=t<.5?at(s,e,t*2):at(e,w,(t-.5)*2);
      feather(p[0],p[1]+row,lerp(1.8,.55,t*t),len*(1-t*.25),1,col,row===2);
    }
  });
  g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(...s);g.lineTo(...e);g.lineTo(...w);
  g.strokeStyle='#4a2e18';g.lineWidth=11;g.stroke();
  g.strokeStyle='rgba(120,255,170,.75)';g.lineWidth=1.4;g.translate(0,-6);g.stroke();g.translate(0,6);
}

function eagle(phase){
  for(const side of [-1,1]){g.save();g.scale(side,1);wing(phase);g.restore()}
  for(let i=-4;i<=4;i++)feather(i*4,48,Math.PI/2-i*.11,62-Math.abs(i)*2,1.25,white);
  /* legs tucked, yellow talons */
  g.strokeStyle='#e9a91c';g.lineWidth=4;g.lineCap='round';
  for(const x of [-12,12])for(const t of [-5,0,5]){g.beginPath();g.moveTo(x,58);g.quadraticCurveTo(x+t,70,x+t*1.4,74);g.stroke()}
  const body=g.createRadialGradient(-8,0,4,0,18,56);
  body.addColorStop(0,'#70482a');body.addColorStop(.6,'#3a2414');body.addColorStop(1,'#150d07');
  g.fillStyle=body;g.beginPath();g.ellipse(0,18,30,50,0,0,7);g.fill();
  for(let r=0;r<6;r++)for(let i=-3;i<=3;i++)if(Math.abs(i)*9<30-Math.abs(r-2)*4)
    feather(i*9+(r%2)*4,-2+r*10,Math.PI/2+i*.07,18,.65,r%2?light:mid);
  /* white head */
  for(let i=-6;i<=6;i++)feather(i*2.4,-30,Math.PI/2-i*.13,31-Math.abs(i),.8,white);
  const head=g.createRadialGradient(-5,-45,2,0,-36,22);
  head.addColorStop(0,'#fff');head.addColorStop(.7,'#e8ebe4');head.addColorStop(1,'#a9afa4');
  g.fillStyle=head;g.beginPath();g.ellipse(0,-37,17,20,0,0,7);g.fill();
  for(const x of [-1,1]){
    g.fillStyle='#ffc423';g.beginPath();g.ellipse(x*8,-40,4.2,3.4,x*.25,0,7);g.fill();
    g.fillStyle='#090909';g.beginPath();g.arc(x*7.6,-40,2,0,7);g.fill();
    g.fillStyle='#fff';g.beginPath();g.arc(x*7.6-1,-41,.8,0,7);g.fill();
    g.strokeStyle='#6d5a3c';g.lineWidth=2.4;g.beginPath();g.moveTo(x*2,-43);g.lineTo(x*15,-47);g.stroke();
  }
  const beak=g.createLinearGradient(-7,-38,8,-16);
  beak.addColorStop(0,'#ffe27a');beak.addColorStop(.5,'#f5b21f');beak.addColorStop(1,'#a86a08');
  g.fillStyle=beak;g.beginPath();g.moveTo(-7,-36);g.quadraticCurveTo(0,-42,7,-36);g.quadraticCurveTo(8,-24,0,-15);g.quadraticCurveTo(-8,-24,-7,-36);g.fill();
  g.strokeStyle='rgba(80,45,0,.6)';g.lineWidth=1;g.beginPath();g.moveTo(-6,-27);g.quadraticCurveTo(0,-23,6,-27);g.stroke();
}

const wind=Array.from({length:46},()=>({x:Math.random(),y:Math.random(),v:.4+Math.random(),l:30+Math.random()*90}));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let start=null;
function frame(now){
  if(done)return;
  start??=now;
  const ms=now-start,p=Math.min(1,ms/DUR),sec=ms/1000;
  g.fillStyle='#030604';g.fillRect(0,0,W,H);
  const glow=g.createRadialGradient(W/2,H*.42,0,W/2,H*.42,H*.5);
  glow.addColorStop(0,'rgba(61,255,143,.17)');glow.addColorStop(1,'rgba(61,255,143,0)');
  g.fillStyle=glow;g.fillRect(0,0,W,H);
  g.lineWidth=1.2;
  for(const s of wind){
    const k=(s.y+sec*s.v*.7)%1,x=W/2+(s.x-.5)*W*(.5+k*1.6),y=k*H;
    g.strokeStyle=`rgba(170,255,205,${.22*Math.sin(k*Math.PI)})`;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(s.x-.5)*30,y+s.l/2,x+(s.x-.5)*70,y+s.l);g.stroke();
  }
  /* approach, glide, then lift away */
  const come=ease(Math.min(1,p/.55)),leave=ease(Math.max(0,(p-.82)/.18));
  const scale=W/445*(lerp(.6,1,come)+leave*.55),phase=sec*6.6;
  g.globalAlpha=1-leave;g.save();
  g.translate(W/2+Math.sin(sec*1.7)*6,lerp(H*.62,H*.4,come)+Math.sin(phase-1.4)*7*scale-leave*H*.75);
  g.scale(scale,scale);eagle(phase);g.restore();g.globalAlpha=1;
  /* title with moving shine */
  const a=Math.min(1,Math.max(0,(p-.12)/.2));
  if(a){
    g.globalAlpha=a*(1-leave);g.textAlign='center';g.font=`800 ${W*.11}px system-ui,sans-serif`;
    const x=-W*.3+((p-.45)*3)*W,shine=g.createLinearGradient(x,0,x+W*.3,0);
    shine.addColorStop(0,'#dfffe9');shine.addColorStop(.5,'#3dff8f');shine.addColorStop(1,'#dfffe9');
    g.fillStyle=shine;g.fillText('P I R A T T O',W/2,H*.73);g.globalAlpha=1;
  }
  if(p<1)requestAnimationFrame(frame);else end();
}
requestAnimationFrame(t=>{try{frame(t)}catch(e){console.warn(e);end()}});
})();
