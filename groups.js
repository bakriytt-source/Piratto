(()=>{
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const enc=new TextEncoder(),dec=new TextDecoder();
let me=null,cur=null,channel,names={};

const newBtn=el('button',{className:'quiet',textContent:'+ New group'}),list=el('ul');
$('home').append(el('h2',{textContent:'Groups'}),newBtn,list);

const gName=el('input',{placeholder:'Group name',maxLength:40});
const gUsers=el('input',{placeholder:'Usernames: ravi, aman',autocapitalize:'none'});
const create=el('button',{textContent:'Create group'}),cancel=el('button',{className:'quiet',textContent:'Cancel'}),warn=el('p');
const form=el('section',{hidden:true},el('h2',{textContent:'New group'}),gName,gUsers,create,cancel,warn);

const back=el('button',{className:'quiet',textContent:'← Back'}),title=el('h2'),box=el('div'),note=el('p');
const text=el('input',{placeholder:'Message',maxLength:1000}),send=el('button',{textContent:'Send'});
const view=el('section',{hidden:true},back,title,box,note,el('div',{className:'bar'},text,send));
box.style.cssText='display:flex;flex-direction:column;min-height:55vh;justify-content:flex-end';
document.body.append(form,view);

const home=()=>{cur=null;form.hidden=view.hidden=true;$('home').hidden=false;groups()};

async function myPrivate(){
  const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const o=indexedDB.open('piratto',1);
  o.onupgradeneeded=()=>o.result.createObjectStore('k');
  const idb=await req(o);
  const pair=await req(idb.transaction('k').objectStore('k').get(me));
  return pair.privateKey;
}
async function pairKey(jwk){
  const curve={name:'ECDH',namedCurve:'P-256'};
  const pub=await crypto.subtle.importKey('jwk',jwk,curve,false,[]);
  return crypto.subtle.deriveKey({name:'ECDH',public:pub},await myPrivate(),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function lock(key,bytes){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const out=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);
  return {iv:b64(iv),data:b64(out)};
}
const unlock=(key,iv,data)=>crypto.subtle.decrypt({name:'AES-GCM',iv:raw(iv)},key,raw(data));

async function groups(){
  if(!me)return;
  const {data,error}=await db.from('groups').select('id,name,owner').order('id',{ascending:false});
  if(error)return;
  list.innerHTML='';
  for(const g of data)list.append(el('li',{textContent:'👥 '+g.name,onclick:()=>open(g)}));
}

create.onclick=async()=>{
  const name=gName.value.trim();
  const wanted=[...new Set(gUsers.value.toLowerCase().split(/[\s,@]+/).filter(Boolean))];
  if(!name||!wanted.length)return warn.textContent='Enter a name and at least one username.';
  create.disabled=true;warn.textContent='Creating…';
  try{
    const {data:people}=await db.from('profiles').select('id,username').in('username',wanted);
    const missing=wanted.filter(w=>!people.some(p=>p.username===w));
    if(missing.length)throw new Error('Not found: '+missing.join(', '));
    const ids=[...new Set([me,...people.map(p=>p.id)])];
    const {data:keys}=await db.from('public_keys').select('user_id,pub').in('user_id',ids);
    if(keys.length!==ids.length)throw new Error('Every member must open the app once first.');
    const secret=crypto.getRandomValues(new Uint8Array(32));
    const members=[];
    for(const k of keys){
      const w=await lock(await pairKey(k.pub),secret);
      members.push({user_id:k.user_id,wrapped:w.data,iv:w.iv});
    }
    const {error}=await db.rpc('create_group',{g_name:name,g_members:members});
    if(error)throw error;
    gName.value=gUsers.value=warn.textContent='';home();
  }catch(e){warn.textContent=e.message||'Could not create group.'}
  create.disabled=false;
};

async function open(g){
  $('home').hidden=true;view.hidden=false;title.textContent=g.name;
  box.innerHTML='';note.textContent='Loading…';send.disabled=true;cur=null;
  try{
    const {data:row}=await db.from('group_members').select('wrapped,iv').eq('group_id',g.id).eq('user_id',me).single();
    const {data:owner}=await db.from('public_keys').select('pub').eq('user_id',g.owner).single();
    const secret=await unlock(await pairKey(owner.pub),row.iv,row.wrapped);
    const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt']);
    cur={id:g.id,key};
    const {data}=await db.from('group_messages').select('*').eq('group_id',g.id).order('id',{ascending:false}).limit(30);
    for(const m of data.reverse())await show(m);
    note.textContent='';send.disabled=false;
  }catch(e){note.textContent='Could not open group on this device.'}
}

async function show(m){
  const g=cur;if(!g||m.group_id!==g.id)return;
  if(!names[m.sender]){
    const {data}=await db.from('profiles').select('username').eq('id',m.sender).single();
    names[m.sender]=data?.username||'user';
  }
  let t;
  try{
    const [from,body]=JSON.parse(dec.decode(await unlock(g.key,m.iv,m.body)));
    t=from===m.sender?body:'⚠️ Sender mismatch';
  }catch(e){t='🔒 Cannot decrypt'}
  if(g!==cur||box.querySelector(`[data-id="${m.id}"]`))return;
  const b=el('div',{className:'b '+(m.sender===me?'mine':'theirs'),textContent:(m.sender===me?'':'@'+names[m.sender]+': ')+t});
  b.dataset.id=m.id;
  box.insertBefore(b,[...box.children].find(c=>+c.dataset.id>m.id)||null);
  b.scrollIntoView({block:'nearest'});
}

send.onclick=async()=>{
  const t=text.value.trim(),g=cur;if(!t||!g)return;
  send.disabled=true;
  const w=await lock(g.key,enc.encode(JSON.stringify([me,t])));
  const {data,error}=await db.from('group_messages').insert({group_id:g.id,sender:me,iv:w.iv,body:w.data}).select().single();
  note.textContent=error?'Not sent. Try again.':'';
  if(!error){text.value='';await show(data)}
  send.disabled=false;
};

newBtn.onclick=()=>{$('home').hidden=true;form.hidden=false;warn.textContent=''};
cancel.onclick=back.onclick=home;

db.auth.onAuthStateChange((_,session)=>{
  const id=session?.user.id||null;
  if(id===me)return;
  me=id;cur=null;names={};list.innerHTML=box.innerHTML='';form.hidden=view.hidden=true;
  if(channel){db.removeChannel(channel);channel=null}
  if(!id)return;
  setTimeout(()=>{
    groups();
    channel=db.channel('groups-'+id)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'group_messages'},p=>show(p.new))
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'group_members',filter:'user_id=eq.'+id},groups)
      .subscribe();
  },0);
});
})();

/* NOTIFY */
(()=>{
let me=null,ch=null;
const btn=document.createElement('button');
btn.className='quiet';btn.textContent='🔔 Turn on notifications';
$('home').append(btn);
const sync=()=>btn.hidden=!('Notification' in window)||Notification.permission==='granted';
sync();
btn.onclick=async()=>{
  const p=await Notification.requestPermission();
  if(p!=='granted')btn.textContent='Notifications blocked. Allow them in site settings.';
  sync();
};
async function alertNew(){
  if(!document.hidden||!('Notification' in window)||Notification.permission!=='granted')return;
  try{
    if(!await navigator.serviceWorker.getRegistration())await navigator.serviceWorker.register('sw.js');
    const reg=await navigator.serviceWorker.ready;
    await reg.showNotification('PIRATTO',{body:'New message',tag:'piratto',renotify:true,icon:'icon-192.png',vibrate:[100,50,100]});
  }catch(e){console.warn('Notification failed',e)}
}
db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  me=id;
  if(ch){db.removeChannel(ch);ch=null}
  if(!id)return;
  setTimeout(()=>{
    ch=db.channel('notify-'+id)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'recipient=eq.'+id},alertNew)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'group_messages'},p=>{if(p.new.sender!==id)alertNew()})
      .subscribe();
  },0);
});
})();
