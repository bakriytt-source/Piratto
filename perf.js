(()=>{
const make=(tag,props={})=>Object.assign(document.createElement(tag),props);

/* smooth, transitions, skeletons */
document.head.append(make('style',{textContent:`
html{scroll-behavior:smooth}
button,li,input{touch-action:manipulation;transition:transform .15s,opacity .15s,box-shadow .2s}
section:not([hidden]){animation:slide .25s cubic-bezier(.2,.8,.2,1)}
@keyframes slide{from{opacity:0;transform:translateX(18px)}}
@keyframes shine{to{background-position:-200% 0}}
#box.wait::before,#home ul.skel:empty::before{content:'';display:block;align-self:stretch;width:auto;height:230px;border:0;border-radius:0;animation:shine 1.2s linear infinite;
 background:linear-gradient(100deg,#111613 30%,#23302a 50%,#111613 70%) 0 0/200% 100%;
 -webkit-mask:repeating-linear-gradient(#000 0 58px,#0000 58px 72px);mask:repeating-linear-gradient(#000 0 58px,#0000 58px 72px)}
`}));
const recent=[...$('home').querySelectorAll('h2')].find(h=>h.textContent==='Chats')?.parentNode
  .querySelectorAll('h2');
const chatList=[...(recent||[])].find(h=>h.textContent==='Chats')?.nextElementSibling;
$('home').addEventListener('click',e=>{
  if(!chatList||!e.target.closest('.tabs button'))return;
  chatList.classList.add('skel');setTimeout(()=>chatList.classList.remove('skel'),2500);
});

/* cache: names and photos */
const cache=new Map(),realFetch=window.fetch.bind(window);
window.fetch=async(url,o={})=>{
  const u=String(url.url||url),method=(o.method||'GET').toUpperCase();
  const table=/\/rest\/v1\/(profiles|avatars)\b/.exec(u);
  if(!table)return realFetch(url,o);
  if(method!=='GET'){cache.clear();return realFetch(url,o)}
  if(u.includes('last_seen'))return realFetch(url,o);
  const h=new Headers(o.headers),key=u+h.get('authorization')+h.get('accept');
  const hit=cache.get(key);
  if(hit&&Date.now()-hit.at<60000)return hit.res.clone();
  const res=await realFetch(url,o);
  if(res.ok)cache.set(key,{at:Date.now(),res:res.clone()});
  return res;
};

/* WebP */
const toURL=HTMLCanvasElement.prototype.toDataURL;
HTMLCanvasElement.prototype.toDataURL=function(type,q){
  return toURL.call(this,type==='image/jpeg'?'image/webp':type,q);
};
function webp(){
  for(const b of document.querySelectorAll('.b[data-id]')){
    const node=b.closest('#chat')?b.querySelector('span'):b.firstChild;
    const t=node?.textContent||'',i=t.indexOf('\u0001p:data:image/webp;base64,');
    if(i<0)continue;
    const out=make('span',{textContent:t.slice(0,i)});
    out.append(make('img',{src:t.slice(i+3)}));
    node.replaceWith(out);
  }
}

/* pop sound */
let ctx,opened=Date.now();
document.addEventListener('pointerdown',()=>{ctx=ctx||new AudioContext();ctx.resume()});
function pop(){
  if(!ctx)return;
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
  o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(900,t+.08);
  g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.13);
}
document.addEventListener('click',e=>{if(e.target.closest('#home li'))opened=Date.now()},true);
const seen=new WeakSet();
new MutationObserver(changes=>{
  webp();
  for(const c of changes)for(const n of c.addedNodes)
    if(n.classList?.contains('b')&&!seen.has(n)){seen.add(n);if(Date.now()-opened>3000)pop()}
}).observe(document.body,{childList:true,subtree:true});
})();
