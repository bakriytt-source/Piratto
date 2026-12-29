(()=>{
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
let me=null,group=null,replyTo='';
const P='\u0001p:',R='\u0001r:';

document.head.append(make('style',{textContent:`
body{background:radial-gradient(circle at 50% -10%,#0f2a1c,#000 55%) fixed}
h1{background:linear-gradient(90deg,#8ef0a8,#7dd3fc);-webkit-background-clip:text;color:transparent;text-shadow:none}
#home li{border-radius:20px;border:1px solid #2a3a30;background-color:#111614;position:relative;transition:transform .15s;animation:in .3s ease}
#home li:active{transform:scale(.96)}
#home li[data-info]::after{content:attr(data-info);position:absolute;right:14px;top:14px;font-size:12px;color:var(--g)}
button{border-radius:999px;transition:transform .12s}button:active{transform:scale(.95)}
.mine{background:linear-gradient(135deg,#2563eb,#7c3aed)!important}
.b img{display:block;max-width:220px;width:100%;border-radius:12px}
.quote{border-left:3px solid #fff9;background:#0003;border-radius:8px;padding:4px 8px;font-size:13px;margin-bottom:4px}
.react{font-size:14px;margin-top:2px}
.tabs{display:flex;gap:8px}.tabs button.off{background:#151817;color:var(--m);box-shadow:none}
.wait::before{content:'';align-self:center;width:34px;height:34px;border-radius:50%;border:4px solid #2a3a30;border-top-color:var(--g);animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.sheet{position:fixed;left:0;right:0;bottom:0;max-height:80dvh;overflow:auto;background:#111614;border-radius:24px 24px 0 0;padding:20px;z-index:8;animation:in .2s ease}
`}));

const chatBox=$('box'),chatBar=document.querySelector('#chat .bar');
const gview=[...document.querySelectorAll('body>section')].find(s=>!s.id&&s.querySelector('.bar'));
const gbox=gview.querySelector('h2').nextElementSibling,gtitle=gview.querySelector('h2');

/* separate pages */
let tab='';
const tc=make('button',{textContent:'💬 Chats'}),tg=make('button',{textContent:'👥 Groups'});
const tabs=make('div',{className:'tabs'},tc,tg);
const backHome=make('button',{className:'quiet',textContent:'← Back'});
$('me').after(tabs);$('home').prepend(backHome);
function showTab(){
  let side='';
  for(const e of $('home').children){
    if(e.tagName==='H2')side=e.textContent==='Groups'?'g':'c';
    const onMain=!side||e.textContent.startsWith('🔔')||e.textContent.startsWith('Notifications');
    const show=e===backHome?!!tab:tab?side===tab&&!e.textContent.startsWith('🔔')&&!e.textContent.startsWith('Notifications'):onMain;
    e.style.display=show?'':'none';
  }
}
const go=t=>{tab=t;showTab();scrollTo(0,0)};
tc.onclick=()=>go('c');tg.onclick=()=>go('g');backHome.onclick=()=>go('');showTab();

/* time + unread */
async function info(li){
  const {data:p}=await db.from('profiles').select('id').eq('username',li.textContent.replace('💬 @','')).single();
  if(!p)return;
  const {data:last}=await db.from('messages').select('created_at')
    .or(`and(sender.eq.${me},recipient.eq.${p.id}),and(sender.eq.${p.id},recipient.eq.${me})`).order('id',{ascending:false}).limit(1);
  const {count}=await db.from('messages').select('id',{count:'exact',head:true}).eq('sender',p.id).eq('recipient',me).is('read_at',null);
  if(last?.[0])li.dataset.info=(count?`● ${count}  `:'')+new Date(last[0].created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}

/* photo and reply rendering */
function render(){
  for(const li of $('home').querySelectorAll('li'))if(me&&li.textContent.startsWith('💬 ')&&!li.dataset.seen){li.dataset.seen=1;info(li)}
  for(const b of document.querySelectorAll('.b[data-id]')){
    if(b.dataset.done)continue;b.dataset.done=1;
    const node=b.closest('#chat')?b.querySelector('span'):b.firstChild;
    if(!node)continue;
    let t=node.textContent;const i=t.indexOf('\u0001');
    if(i<0)continue;
    const head=t.slice(0,i);t=t.slice(i);
    const out=make('span',{},head);
    if(t.startsWith(R)){
      const [q,...rest]=t.slice(R.length).split('\u0001');
      out.append(make('div',{className:'quote',textContent:q}),rest.join(''));
    }else if(t.startsWith(P+'data:image/jpeg;base64,'))out.append(make('img',{src:t.slice(P.length)}));
    else continue;
    node.replaceWith(out);
  }
}
new MutationObserver(()=>{render();for(const x of [chatBox,gbox])if(x.querySelector('.b'))x.classList.remove('wait')})
  .observe(document.body,{childList:true,subtree:true});
const spin=x=>{x.classList.add('wait');setTimeout(()=>x.classList.remove('wait'),3000)};
new MutationObserver(()=>spin(chatBox)).observe(document.querySelector('#chat h2'),{childList:true});

/* composer: reply + photo (both views) */
function composer(bar){
  const input=bar.querySelector('input'),send=bar.lastElementChild,orig=send.onclick;
  send.onclick=async()=>{
    const t=input.value.trim();
    if(t&&replyTo&&!t.startsWith('\u0001'))input.value=R+replyTo+'\u0001'+t;
    replyTo='';input.placeholder='Message';
    await orig();
  };
  const file=make('input',{type:'file',accept:'image/*',hidden:true});
  const clip=make('button',{textContent:'📎',onclick:()=>file.click()});
  file.onchange=async()=>{
    const f=file.files[0];file.value='';if(!f||send.disabled)return;
    const bmp=await createImageBitmap(f),k=Math.min(1,640/Math.max(bmp.width,bmp.height));
    const c=make('canvas',{width:bmp.width*k,height:bmp.height*k});
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    const old=input.value;replyTo='';input.value=P+c.toDataURL('image/jpeg',.65);
    await send.onclick();input.value=old;
  };
  bar.prepend(clip,file);
}
composer(chatBar);composer(gview.querySelector('.bar'));

/* swipe right = reply, double tap = react */
let start=null,lastTap=0;
document.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
document.addEventListener('touchend',e=>{
  const b=e.target.closest('.b[data-id]');if(!b||!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=Math.abs(e.changedTouches[0].clientY-start.clientY);
  if(dx>60&&dy<40){
    const s=b.cloneNode(true);s.querySelectorAll('small,.quote,.react').forEach(n=>n.remove());
    replyTo=s.textContent.slice(0,60)||(b.querySelector('img')?'📷 Photo':'🎤 Voice');
    const input=(b.closest('#chat')?chatBar:gview).querySelector('input:not([type=file])');
    input.placeholder='↩ '+replyTo;input.focus();
  }else if(Math.abs(dx)<10&&dy<10){
    if(Date.now()-lastTap<300)picker(b);
    lastTap=Date.now();
  }
});
const kind=b=>b.closest('#chat')?'dm':'group';
function sheet(...kids){
  const s=make('div',{className:'sheet'},...kids,make('button',{className:'quiet',textContent:'Close',onclick:()=>s.remove()}));
  document.body.append(s);return s;
}
function picker(b){
  const s=sheet(...['❤️','😂','👍','😮','😢','🙏'].map(emoji=>make('button',{className:'quiet',textContent:emoji,onclick:async()=>{
    s.remove();
    const {error}=await db.from('reactions').upsert({kind:kind(b),msg_id:+b.dataset.id,user_id:me,emoji});
    if(error)alert('Reaction ke liye SQL wala step karo.');else reactions();
  }})));
}
async function reactions(){
  const all=[...document.querySelectorAll('.b[data-id]')].filter(b=>b.offsetParent);
  if(!me||!all.length)return;
  const {data}=await db.from('reactions').select('kind,msg_id,emoji').in('msg_id',all.map(b=>+b.dataset.id));
  for(const b of all){
    const t=(data||[]).filter(r=>r.msg_id===+b.dataset.id&&r.kind===kind(b)).map(r=>r.emoji).join('');
    let el=b.querySelector('.react');
    if(!t)continue;
    if(!el){el=make('div',{className:'react'});b.append(el)}
    if(el.textContent!==t)el.textContent=t;
  }
}
setInterval(reactions,4000);

/* group members, add, leave */
document.addEventListener('click',async e=>{
  const li=e.target.closest('#home li');
  if(!li||!li.textContent.startsWith('👥'))return;
  const i=[...li.parentNode.children].indexOf(li);
  group=null;spin(gbox);
  const {data}=await db.from('groups').select('id,name,owner').order('id',{ascending:false});
  group=data?.[i]||null;
},true);

async function wrapFor(uid){
  const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const idb=await req(indexedDB.open('piratto',1));
  const mine=(await req(idb.transaction('k').objectStore('k').get(me))).privateKey;
  const curve={name:'ECDH',namedCurve:'P-256'},raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
  const key=async id=>{
    const {data}=await db.from('public_keys').select('pub').eq('user_id',id).single();
    const pub=await crypto.subtle.importKey('jwk',data.pub,curve,false,[]);
    return crypto.subtle.deriveKey({name:'ECDH',public:pub},mine,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  };
  const {data:row}=await db.from('group_members').select('wrapped,iv').eq('group_id',group.id).eq('user_id',me).single();
  const secret=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw(row.iv)},await key(group.owner),raw(row.wrapped));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const out=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(uid),secret);
  return {wrapped:b64(out),iv:b64(iv)};
}

async function members(){
  if(!group)return;
  const {data,error}=await db.rpc('group_list_members',{gid:group.id});
  if(error)return alert('Members ke liye SQL wala step karo.');
  const list=make('ul',{},...data.map(m=>make('li',{textContent:'@'+m.username+(m.id===group.owner?' 👑':'')})));
  const found=make('ul'),q=make('input',{placeholder:'Username search karke add karo',autocapitalize:'none'});
  q.oninput=async()=>{
    const v=q.value.toLowerCase().replace(/[^a-z0-9_]/g,'');found.innerHTML='';if(!v)return;
    const {data:people}=await db.from('profiles').select('id,username').ilike('username',v+'%').limit(5);
    found.replaceChildren(...(people||[]).filter(p=>!data.some(m=>m.id===p.id)).map(p=>make('li',{textContent:'➕ @'+p.username,onclick:async()=>{
      try{
        const w=await wrapFor(p.id);
        const {error}=await db.rpc('group_add_member',{gid:group.id,uid:p.id,w:w.wrapped,v:w.iv});
        if(error)throw error;
        s.remove();members();
      }catch(e){alert('Add nahi hua. Us user ko app ek baar kholna hoga.')}
    }})));
  };
  const leave=make('button',{textContent:'🚪 Leave group',onclick:async()=>{
    if(!confirm('Group chhodna hai?'))return;
    const {error}=await db.rpc('group_leave',{gid:group.id});
    if(error)return alert('Leave nahi hua.');
    location.reload();
  }});
  const s=sheet(make('h2',{textContent:`Members: ${data.length}`}),list,...(group.owner===me?[q,found]:[]),leave);
}
gtitle.after(make('button',{className:'quiet',textContent:'👥 Members / Add / Leave',onclick:members}));
// keep the message box right after the title for other scripts
gview.insertBefore(gtitle.nextElementSibling,gbox.nextSibling);

/* notification with sender name */
if(window.ServiceWorkerRegistration){
  const show=ServiceWorkerRegistration.prototype.showNotification;
  ServiceWorkerRegistration.prototype.showNotification=async function(title,opt={}){
    if(opt.body==='New message')try{
      const latest=t=>{let q=db.from(t).select('sender,created_at').neq('sender',me);if(t==='messages')q=q.eq('recipient',me);return q.order('id',{ascending:false}).limit(1)};
      const [a,b]=await Promise.all([latest('messages'),latest('group_messages')]);
      const m=[a.data?.[0],b.data?.[0]].filter(Boolean).sort((x,y)=>new Date(y.created_at)-new Date(x.created_at))[0];
      const {data:p}=await db.from('profiles').select('username').eq('id',m.sender).single();
      title='@'+p.username;opt={...opt,body:'Naya message bheja'};
    }catch(e){}
    return show.call(this,title,opt);
  };
}

db.auth.onAuthStateChange((_,s)=>{const id=s?.user.id||null;if(id!==me)go('');me=id;group=null;replyTo=''});
})();
