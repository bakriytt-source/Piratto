(()=>{
const box=$('box'),title=document.querySelector('#chat h2');
const gview=[...document.querySelectorAll('body>section')].find(s=>!s.id&&s.querySelector('.bar'));
const gbox=[...gview.children].find(e=>e.tagName==='DIV'&&!e.classList.contains('bar'));
const when=new Map();
let limit=30,quiet=0;

document.head.append(Object.assign(document.createElement('style'),{textContent:`
.day{align-self:center;margin:12px 0 4px;padding:3px 14px;border-radius:99px;background:#111613;border:1px solid #27332b;font-size:12px;color:#8ef0a8}
.older{display:block;width:auto;margin:10px auto 0;padding:8px 18px;font-size:13px}
`}));

/* remember message dates, load more when asked */
const realFetch=window.fetch.bind(window);
window.fetch=async(url,o={})=>{
  let u=String(url.url||url);
  const m=/\/rest\/v1\/(messages|group_messages)\?/.exec(u);
  if(!m)return realFetch(url,o);
  if((o.method||'GET')==='GET'&&u.includes('select=*'))
    u=u.replace('limit=30','limit='+(m[1]==='messages'?limit:100));
  const res=await realFetch(u,o);
  if(res.ok)await res.clone().json().then(d=>{
    for(const r of [].concat(d))if(r?.created_at)when.set(m[1]+r.id,r.created_at);
  }).catch(()=>{});
  return res;
};

/* Today / Yesterday */
function label(date){
  const d=new Date(date),y=new Date();y.setDate(y.getDate()-1);
  if(d.toDateString()===new Date().toDateString())return 'Today';
  if(d.toDateString()===y.toDateString())return 'Yesterday';
  return d.toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'});
}
function days(el,table){
  let last='';const keep=new Set();
  for(const b of el.querySelectorAll('.b[data-id]')){
    if(b.style.display==='none')continue;
    const t=label(when.get(table+b.dataset.id)||Date.now());
    if(t===last)continue;last=t;
    let d=b.previousElementSibling;
    if(!d?.classList.contains('day')){d=document.createElement('div');d.className='day';b.before(d)}
    if(d.textContent!==t)d.textContent=t;
    keep.add(d);
  }
  for(const d of el.querySelectorAll('.day'))if(!keep.has(d))d.remove();
}

/* older messages */
const older=Object.assign(document.createElement('button'),{className:'quiet older',textContent:'⬆ Purane messages',hidden:true});
box.before(older);
const connect=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(to,...a){
  return Date.now()<quiet&&to instanceof AudioDestinationNode?to:connect.call(this,to,...a);
};
older.onclick=()=>{
  const first=box.querySelector('.b'),count=box.querySelectorAll('.b').length;
  limit+=30;quiet=Date.now()+5000;older.disabled=true;older.textContent='Loading…';
  document.dispatchEvent(new Event('visibilitychange'));
  setTimeout(()=>{
    older.disabled=false;older.textContent='⬆ Purane messages';
    first?.scrollIntoView({block:'center'});
    if(box.querySelectorAll('.b').length===count)older.hidden=true;
  },3500);
};
new MutationObserver(()=>{limit=30;older.hidden=true;setTimeout(()=>{older.hidden=box.querySelectorAll('.b').length<30},2500)})
  .observe(title,{childList:true});

const watch=()=>{days(box,'messages');days(gbox,'group_messages')};
for(const el of [box,gbox])new MutationObserver(watch).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['style']});

/* full screen photo */
document.addEventListener('click',e=>{
  if(!e.target.matches('.b img'))return;
  const view=document.createElement('div');
  view.className='sheet';
  view.style.cssText='position:fixed;inset:0;max-height:none;border-radius:0;background:#000;display:flex;align-items:center;justify-content:center;padding:0;z-index:20';
  const img=document.createElement('img');img.src=e.target.src;
  img.style.cssText='max-width:100%;max-height:100%;width:100%;object-fit:contain';
  view.append(img);view.onclick=()=>view.remove();
  document.body.append(view);
});
})();
