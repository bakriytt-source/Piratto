(()=>{
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const b64=b=>{const a=new Uint8Array(b);let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const enc=new TextEncoder(),curve={name:'ECDH',namedCurve:'P-256'},VOICE='\u0001v:';
let me=null,peer=null,ready,inbox,lobby,typingTimer,sentTyping=0,rec=null;

document.head.append(el('style',{textContent:`
#chat{padding:0;min-height:100dvh;display:flex;flex-direction:column}
.top{position:sticky;top:0;background:#000;padding:12px 0;border-bottom:1px solid var(--line);z-index:2}
.top button{width:auto;margin:0;padding:4px 0}
.top p{font-size:13px}
#box{flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding:12px 0}
.b{max-width:80%;margin-top:8px;padding:9px 13px;border-radius:18px;overflow-wrap:anywhere;animation:in .2s ease}
.b small{display:block;font-size:11px;opacity:.75;text-align:right}
.b audio{width:220px;max-width:100%}
.mine{align-self:flex-end;background:#1d4ed8;color:#fff;border-bottom-right-radius:4px}
.theirs{align-self:flex-start;background:#7dd3fc;color:#06202e;border-bottom-left-radius:4px}
.bar{position:sticky;bottom:0;background:#000;display:flex;gap:8px;padding:8px 0 12px}
.bar input{flex:1;min-width:0;margin:0;border-radius:24px}
.bar button{width:auto;margin:0;border-radius:24px;padding:12px 16px}
`}));

const back=el('button',{className:'quiet',textContent:'← Chats'});
const title=el('h2'),status=el('p'),code=el('p'),box=el('div',{id:'box'}),note=el('p');
const text=el('input',{placeholder:'Message',maxLength:1000});
const mic=el('button',{textContent:'🎤'}),send=el('button',{textContent:'Send'});
const view=el('section',{id:'chat',hidden:true},el('div',{className:'top'},back,title,status,code),box,note,el('div',{className:'bar'},text,mic,send));
const recent=el('ul');
document.body.append(view);
$('home').append(el('h2',{textContent:'Chats'}),recent);

const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function setup(id){
  const o=indexedDB.open('piratto',1);
  o.onupgradeneeded=()=>o.result.createObjectStore('k');
  const idb=await req(o),store=m=>idb.transaction('k',m).objectStore('k');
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

async function presence(){
  const p=peer;if(!p)return;
  if(lobby&&lobby.presenceState()[p.id]){status.textContent='online';return}
  const {data}=await db.from('profiles').select('last_seen').eq('id',p.id).single();
  if(p===peer&&data)status.textContent='last seen '+new Date(data.last_seen).toLocaleString([], {dateStyle:'short',timeStyle:'short'});
}
const beat=async()=>{if(me&&!document.hidden)await db.from('profiles').update({last_seen:new Date().toISOString()}).eq('id',me)};
setInterval(beat,60000);

async function open(id,name){
  note.textContent='';box.innerHTML='';code.textContent='';status.textContent='';
  title.textContent='@'+name;peer=null;send.disabled=mic.disabled=true;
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
    peer={id,key};send.disabled=mic.disabled=false;
    presence();
    await load();
  }catch(e){note.textContent='Could not open chat. Check internet and retry.'}
}

const state=m=>m.sender!==me?'':m.read_at?' · Read ✓✓':m.delivered_at?' · Delivered ✓✓':' · Sent ✓';
const stamp=m=>new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+state(m);

async function show(m){
  const p=peer;
  if(!p||![m.sender,m.recipient].includes(p.id))return;
  const find=()=>box.querySelector(`[data-id="${m.id}"]`);
  if(find()){find().querySelector('small').textContent=stamp(m);return}
  let body;
  try{
    const out=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw(m.iv),additionalData:enc.encode(m.sender+'|'+m.recipient)},p.key,raw(m.body));
    const t=new TextDecoder().decode(out);
    if(t.startsWith(VOICE)){
      const [type,data]=t.slice(VOICE.length).split('|');
      body=el('audio',{controls:true,src:URL.createObjectURL(new Blob([raw(data)],{type}))});
    }else body=el('span',{textContent:t});
  }catch(e){body=el('span',{textContent:'🔒 Cannot decrypt (key changed)'})}
  if(p!==peer||find())return;
  const b=el('div',{className:'b '+(m.sender===me?'mine':'theirs')},body,el('small',{textContent:stamp(m)}));
  b.dataset.id=m.id;
  box.insertBefore(b,[...box.children].find(c=>+c.dataset.id>m.id)||null);
  b.scrollIntoView({block:'end'});
}

async function markRead(){
  if(!peer||document.hidden)return;
  const now=new Date().toISOString();
  await db.from('messages').update({read_at:now,delivered_at:now}).eq('recipient',me).eq('sender',peer.id).is('read_at',null);
}

async function load(){
  const p=peer;if(!p)return;
  const {data,error}=await db.from('messages').select('*')
    .or(`and(sender.eq.${me},recipient.eq.${p.id}),and(sender.eq.${p.id},recipient.eq.${me})`)
    .order('id',{ascending:false}).limit(30);
  if(error){note.textContent='Could not load messages.';return}
  for(const m of data.reverse())await show(m);
  await markRead();
}

async function chats(){
  await db.from('messages').update({delivered_at:new Date().toISOString()}).eq('recipient',me).is('delivered_at',null);
  const {data}=await db.from('messages').select('sender,recipient').order('id',{ascending:false}).limit(100);
  const ids=[...new Set((data||[]).map(m=>m.sender===me?m.recipient:m.sender))];
  const {data:people}=await db.from('profiles').select('id,username').in('id',ids);
  recent.innerHTML='';
  for(const id of ids){
    const p=(people||[]).find(x=>x.id===id);
    if(p)recent.append(el('li',{textContent:'💬 @'+p.username,onclick:()=>open(p.id,p.username)}));
  }
}

async function post(p,plain){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const out=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(me+'|'+p.id)},p.key,enc.encode(plain));
  const {data,error}=await db.from('messages').insert({sender:me,recipient:p.id,iv:b64(iv),body:b64(out)}).select().single();
  note.textContent=error?'Not sent. Try again.':'';
  if(!error)await show(data);
  return !error;
}

send.onclick=async()=>{
  const t=text.value.trim(),p=peer;
  if(!t||!p)return;
  send.disabled=true;
  if(await post(p,t))text.value='';
  send.disabled=false;
};

const stop=()=>{if(rec&&rec.state==='recording')rec.stop()};
mic.onclick=async()=>{
  if(rec){stop();return}
  const p=peer;if(!p)return;
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const parts=[],r=new MediaRecorder(stream,{audioBitsPerSecond:12000});
    rec=r;mic.textContent='⏹';note.textContent='Recording… tap ⏹ to send (max 30s)';
    const limit=setTimeout(stop,30000);
    r.ondataavailable=e=>parts.push(e.data);
    r.onstop=async()=>{
      clearTimeout(limit);stream.getTracks().forEach(t=>t.stop());
      rec=null;mic.textContent='🎤';note.textContent='';
      if(p!==peer)return;
      note.textContent='Sending…';
      const blob=new Blob(parts,{type:r.mimeType});
      await post(p,VOICE+blob.type+'|'+b64(await blob.arrayBuffer()));
    };
    r.start();
  }catch(e){note.textContent='Microphone permission needed.'}
};

text.oninput=()=>{
  if(!peer||!lobby||Date.now()-sentTyping<2000)return;
  sentTyping=Date.now();
  lobby.send({type:'broadcast',event:'typing',payload:{from:me,to:peer.id}});
};

back.onclick=()=>{peer=null;stop();view.hidden=true;$('home').hidden=false;chats()};
$('list').onclick=async e=>{
  const name=e.target.textContent.slice(1);
  if(!name)return;
  const {data}=await db.from('profiles').select('id').eq('username',name).single();
  if(data)open(data.id,name);
};
document.addEventListener('visibilitychange',()=>{
  if(!me)return;
  if(document.hidden){lobby?.untrack();return}
  lobby?.track({});beat();peer?load():chats();
});

db.auth.onAuthStateChange((_,session)=>{
  const id=session?.user.id||null;
  if(id===me)return;
  me=id;peer=null;stop();view.hidden=true;recent.innerHTML='';box.innerHTML='';text.value='';
  if(inbox){db.removeChannel(inbox);db.removeChannel(lobby);inbox=lobby=null}
  if(!id)return;
  setTimeout(()=>{
    ready=setup(id);
    ready.then(chats).catch(()=>$('note').textContent='Chat setup failed. Reload the app.');
    inbox=db.channel('in-'+id)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'recipient=eq.'+id},async p=>{
        if(peer?.id===p.new.sender){await show(p.new);await markRead()}else chats();
      })
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages',filter:'sender=eq.'+id},p=>show(p.new))
      .subscribe();
    lobby=db.channel('lobby',{config:{presence:{key:id}}})
      .on('presence',{event:'sync'},presence)
      .on('broadcast',{event:'typing'},({payload})=>{
        if(payload.to!==me||payload.from!==peer?.id)return;
        status.textContent='typing…';clearTimeout(typingTimer);typingTimer=setTimeout(presence,3000);
      })
      .subscribe(s=>{if(s==='SUBSCRIBED')lobby.track({})});
  },0);
});
})();
