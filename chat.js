(()=>{
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const enc=new TextEncoder(),curve={name:'ECDH',namedCurve:'P-256'};
let me=null,peer=null,ready,channel;

const back=el('button',{className:'quiet',textContent:'← Back'});
const title=el('h2'),code=el('p'),box=el('div'),note=el('p');
const text=el('input',{placeholder:'Message',maxLength:1000});
const send=el('button',{textContent:'Send'});
const view=el('section',{hidden:true},back,title,code,box,text,send,note);
const recent=el('ul');
document.body.append(view);
$('home').append(recent);

const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function setup(id){
  const open=indexedDB.open('piratto',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('k');
  const idb=await req(open),store=m=>idb.transaction('k',m).objectStore('k');
  let pair=await req(store('readonly').get(id));
  if(!pair){
    pair=await crypto.subtle.generateKey(curve,false,['deriveKey']);
    await req(store('readwrite').put(pair,id));
  }
  const pub=await crypto.subtle.exportKey('jwk',pair.publicKey);
  const {error}=await db.from('public_keys').upsert({user_id:id,pub});
  if(error)throw error;
  return {pair,pub};
}

async function open(id,name){
  note.textContent='';box.innerHTML='';code.textContent='';
  title.textContent='@'+name;peer=null;send.disabled=true;
  $('home').hidden=true;view.hidden=false;
  try{
    const mine=await ready;
    const {data}=await db.from('public_keys').select('pub').eq('user_id',id).maybeSingle();
    if(!data){note.textContent='This user must open the updated app once.';return}
    const theirs=await crypto.subtle.importKey('jwk',data.pub,curve,false,[]);
    const key=await crypto.subtle.deriveKey({name:'ECDH',public:theirs},mine.pair.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const both=[mine.pub,data.pub].map(k=>k.x+k.y).sort().join();
    const hash=await crypto.subtle.digest('SHA-256',enc.encode(both));
    code.textContent='Safety code: '+[...new Uint8Array(hash,0,6)].map(n=>n.toString(16).padStart(2,'0')).join(' ');
    peer={id,key};send.disabled=false;
    await load();
  }catch(e){note.textContent='Could not open chat. Check internet and retry.'}
}

async function show(m){
  const p=peer;
  if(!p||![m.sender,m.recipient].includes(p.id))return;
  let t;
  try{
    const out=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw(m.iv),additionalData:enc.encode(m.sender+'|'+m.recipient)},p.key,raw(m.body));
    t=new TextDecoder().decode(out);
  }catch(e){t='🔒 Cannot decrypt (key changed)'}
  if(p!==peer||box.querySelector(`[data-id="${m.id}"]`))return;
  const li=el('li',{textContent:(m.sender===me?'You: ':'')+t});
  li.dataset.id=m.id;
  box.insertBefore(li,[...box.children].find(c=>+c.dataset.id>m.id)||null);
  li.scrollIntoView({block:'nearest'});
}

async function load(){
  const p=peer;if(!p)return;
  const {data,error}=await db.from('messages').select('*')
    .or(`and(sender.eq.${me},recipient.eq.${p.id}),and(sender.eq.${p.id},recipient.eq.${me})`)
    .order('id',{ascending:false}).limit(50);
  if(error){note.textContent='Could not load messages.';return}
  for(const m of data.reverse())await show(m);
}

async function chats(){
  const {data}=await db.from('messages').select('sender,recipient').order('id',{ascending:false}).limit(100);
  const ids=[...new Set((data||[]).map(m=>m.sender===me?m.recipient:m.sender))];
  const {data:people}=await db.from('profiles').select('id,username').in('id',ids);
  recent.innerHTML='';
  for(const id of ids){
    const p=(people||[]).find(x=>x.id===id);
    if(p)recent.append(el('li',{textContent:'💬 @'+p.username,onclick:()=>open(p.id,p.username)}));
  }
}

send.onclick=async()=>{
  const t=text.value.trim(),p=peer;
  if(!t||!p)return;
  send.disabled=true;note.textContent='';
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const out=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(me+'|'+p.id)},p.key,enc.encode(t));
  const {data,error}=await db.from('messages').insert({sender:me,recipient:p.id,iv:b64(iv),body:b64(out)}).select().single();
  if(error)note.textContent='Not sent. Try again.';
  else{text.value='';await show(data)}
  send.disabled=false;
};

back.onclick=()=>{peer=null;view.hidden=true;$('home').hidden=false;chats()};
$('list').onclick=async e=>{
  const name=e.target.textContent.slice(1);
  if(!name)return;
  const {data}=await db.from('profiles').select('id').eq('username',name).single();
  if(data)open(data.id,name);
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&me)peer?load():chats()});

db.auth.onAuthStateChange((_,session)=>{
  const id=session?.user.id||null;
  if(id===me)return;
  me=id;peer=null;view.hidden=true;recent.innerHTML='';box.innerHTML='';text.value='';
  if(channel){db.removeChannel(channel);channel=null}
  if(!id)return;
  setTimeout(()=>{
    ready=setup(id);
    ready.then(chats).catch(()=>$('note').textContent='Chat setup failed. Reload the app.');
    channel=db.channel('in-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'recipient=eq.'+id},
      p=>peer?.id===p.new.sender?show(p.new):chats()).subscribe();
  },0);
});
})();
