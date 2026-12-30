(()=>{
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const icon=(d,fill)=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const EYE='M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z';
const HEART='M12 21s-8-5-8-11a4.500 4.500 0 018-2.800A4.500 4.500 0 0120 10c0 6-8 11-8 11z';
const SEND='M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z';
const BIN='M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13';
let me=null,myName='',status='',wantVideo=false;
let watched=new Set(),online=new Set(),presence=null;
const remember=()=>{try{localStorage.setItem('seen-'+me,JSON.stringify([...watched].slice(-300)))}catch(e){}};
const dots=()=>{for(const c of document.querySelectorAll('#flicks .f[data-uid]'))c.querySelector('.ring').classList.toggle('on',c.dataset.uid===me||online.has(c.dataset.uid))};

document.head.append(make('style',{textContent:`
#flicks{display:flex!important;gap:14px;overflow-x:auto;padding:22px 2px 16px;border-bottom:1px solid #27332b;scrollbar-width:none}
#home.sub #flicks{display:none!important}
#flicks .f{flex:none;width:68px;text-align:center;font-size:12px;color:#fff;cursor:pointer}
#flicks .ring{position:relative;width:68px;height:68px;border-radius:50%;padding:3px;background:conic-gradient(#ff2d8f,#000,#ff4fd8,#000,#ff2d8f);margin-bottom:6px}
#flicks .add .ring,#flicks .ring.seen{background:#4a504c}
#flicks .pic{width:100%;height:100%;border-radius:50%;border:2px solid #000;background:#111613 center/cover;display:flex;align-items:center;justify-content:center;font-size:26px}
#flicks .on::after{content:'';position:absolute;right:1px;bottom:3px;width:13px;height:13px;border-radius:50%;background:#3dff8f;border:2px solid #000}
.fv{position:fixed!important;inset:0;max-height:none!important;border-radius:0!important;background:#000!important;padding:0!important;z-index:20!important;display:flex;flex-direction:column;overflow:hidden}
.fv .bars{display:flex;gap:4px;padding:calc(env(safe-area-inset-top) + 8px) 10px 0}
.fv .bars i{flex:1;height:3px;border-radius:3px;background:#fff4;overflow:hidden}
.fv .bars b{display:block;height:100%;width:0;background:#fff;transform-origin:left}
.fv .row{display:flex;align-items:center;gap:10px;padding:8px 12px}
.fv .row b{flex:1}
.fv button{width:auto;margin:0;padding:10px;background:none;color:#fff;box-shadow:none;display:flex;align-items:center;gap:6px}
.fv .stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.fv .stage>*{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain}
.fv .row input{flex:1;min-width:0;margin:0}
.fv .liked{color:#ff3d8f}
.fv .list{position:absolute;left:0;right:0;bottom:0;max-height:55%;overflow:auto;background:#111613;border-radius:22px 22px 0 0;padding:16px}
.fv .list p{display:flex;justify-content:space-between;color:#fff;padding:9px 2px}
.fv .list span{color:#ff3d8f}
`}));

const row=make('div',{id:'flicks'});
document.querySelector('#home .tabs').after(row);
const file=make('input',{type:'file',hidden:true});
document.body.append(file);

function setStatus(t){status=t;const c=row.querySelector('.add');if(c)c.lastChild.textContent=t||'Add Flick'}
function circle(name,pic,onclick,add){
  const inner=make('div',{className:'pic',textContent:add?'+':pic?'':(name[0]||'').toUpperCase()});
  if(pic)inner.style.backgroundImage=`url(${pic})`;
  return make('div',{className:'f'+(add?' add':''),onclick},make('div',{className:'ring'},inner),name);
}
function choose(){
  if(status)return alert('Upload chal rahi hai, app band mat karo.');
  const sheet=make('div',{className:'sheet'});
  const pick=(label,video)=>make('button',{textContent:label,onclick:()=>{
    sheet.remove();wantVideo=video;file.accept=video?'video/*':'image/*';file.multiple=true;file.click()}});
  sheet.append(pick('📷 Photos',false),pick('🎥 Videos',true),make('button',{className:'quiet',textContent:'Cancel',onclick:()=>sheet.remove()}));
  document.body.append(sheet);
}

async function load(){
  if(!me)return;
  const add=()=>circle(status||'Add Flick','',choose,true);
  if(!row.children.length)row.append(add());
  const since=new Date(Date.now()-864e5).toISOString();
  const {data,error}=await db.from('flicks').select('*').gt('created_at',since).order('created_at').limit(100);
  if(error)return console.warn(error);
  const {data:old}=await db.from('flick_views').select('flick_id').eq('user_id',me).limit(300);
  for(const v of Array.isArray(old)?old:[])watched.add(v.flick_id);
  const ids=[...new Set(data.map(f=>f.user_id))].sort((a,b)=>(b===me)-(a===me));
  const [{data:people},{data:pics}]=ids.length?await Promise.all([
    db.from('profiles').select('id,username').in('id',ids),
    db.from('avatars').select('user_id,img').in('user_id',ids)]):[{},{}];
  row.replaceChildren(add(),...ids.map(id=>{
    const name=id===me?myName:people?.find(p=>p.id===id)?.username||'user';
    const c=circle(name,pics?.find(p=>p.user_id===id)?.img,()=>view(data.filter(f=>f.user_id===id),name));
    if(id===me)c.lastChild.textContent='You';
    c.dataset.uid=id;
    if(data.every(f=>f.user_id!==id||watched.has(f.id)))c.querySelector('.ring').classList.add('seen');
    return c;
  }));
  dots();
}

/* reply goes into the normal encrypted chat */
async function reply(to,text){
  const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const idb=await req(indexedDB.open('piratto',1));
  const mine=(await req(idb.transaction('k').objectStore('k').get(me))).privateKey;
  const {data:row_,error:noKey}=await db.from('public_keys').select('pub').eq('user_id',to).single();
  if(noKey)throw noKey;
  const curve={name:'ECDH',namedCurve:'P-256'},enc=new TextEncoder();
  const pub=await crypto.subtle.importKey('jwk',row_.pub,curve,false,[]);
  const key=await crypto.subtle.deriveKey({name:'ECDH',public:pub},mine,{name:'AES-GCM',length:256},false,['encrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const out=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(me+'|'+to)},key,enc.encode('\u0001r:📸 Flick\u0001'+text));
  const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
  const {error}=await db.from('messages').insert({sender:me,recipient:to,iv:b64(iv),body:b64(out)}).select().single();
  if(error)throw error;
}

const saved=new Map();
/* download the whole video first, so it never stops to buffer */
async function whole(path,url){
  if(!saved.has(path)){
    try{const r=await fetch(url);if(!r.ok)return url;saved.set(path,URL.createObjectURL(await r.blob()))}
    catch(e){return url}
  }
  return saved.get(path);
}

function view(list,name){
  let i=0,frame,run=0,paused=false;
  const bars=make('div',{className:'bars'},...list.map(()=>make('i',{},make('b'))));
  const stage=make('div',{className:'stage'}),foot=make('div',{className:'row'});
  const close=()=>{cancelAnimationFrame(frame);run++;wrap.remove();load()};
  const head=make('div',{className:'row'},make('b',{textContent:'@'+name}),make('button',{textContent:'✕',onclick:close}));
  const wrap=make('div',{className:'sheet fv'},bars,head,stage,foot);
  document.body.append(wrap);
  const go=n=>{if(n>=list.length)return close();i=Math.max(0,n);show()};

  async function show(){
    const id=++run,f=list[i],own=f.user_id===me;
    watched.add(f.id);remember();
    cancelAnimationFrame(frame);paused=false;
    [...bars.children].forEach((bar,n)=>bar.firstChild.style.width=n<i?'100%':'0');
    wrap.querySelector('.list')?.remove();foot.replaceChildren();
    stage.replaceChildren(make('p',{textContent:'Loading…'}));
    const {data,error}=await db.storage.from('flicks').createSignedUrl(f.path,3600);
    if(id!==run||!wrap.isConnected)return;
    if(error){stage.firstChild.textContent='Flick load nahi hua: '+error.message;return}
    const video=f.kind==='video';
    const media=make(video?'video':'img');
    let ready=false,spent=0,last=0;
    media.onerror=()=>{if(id===run)stage.replaceChildren(make('p',{textContent:'Ye file is phone par nahi chal pa rahi.'}))};
    if(video){
      media.playsInline=true;media.onended=()=>{if(id===run)go(i+1)};
      media.onloadeddata=()=>{ready=true;media.play().catch(()=>{media.muted=true;media.play().catch(()=>{})})};
    }else media.onload=()=>ready=true;
    const src=video?await whole(f.path,data.signedUrl):data.signedUrl;
    if(id!==run||!wrap.isConnected)return;
    media.src=src;
    media.onclick=e=>go(e.clientX<innerWidth/3?i-1:i+1);
    stage.replaceChildren(media);
    /* animate the line without rewriting styles on every frame */
    const fill=bars.children[i].firstChild;
    fill.getAnimations().forEach(a=>a.cancel());
    [...bars.children].forEach(bar=>bar.firstChild.getAnimations().forEach(a=>a.cancel()));
    fill.style.width='100%';
    const line=fill.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:1000,fill:'both'});
    line.pause();
    const tick=now=>{
      if(id!==run||!wrap.isConnected){if(video)media.pause();return}
      if(ready&&!paused&&!video&&last)spent+=Math.min(now-last,100);
      last=now;
      const done=video?(media.duration>0&&isFinite(media.duration)?media.currentTime/media.duration:0):spent/5000;
      line.currentTime=Math.min(1,done)*999;
      if(!video&&done>=1)return go(i+1);
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    const hold=on=>{paused=on;if(video)on?media.pause():media.play().catch(()=>{})};
    own?ownerBar(f,id,hold):viewerBar(f,id,hold);
  }

  async function viewerBar(f,id,hold){
    const input=make('input',{placeholder:'Reply…',maxLength:500,onfocus:()=>hold(true),onblur:()=>{if(!input.value.trim())hold(false)}});
    const like=make('button',{innerHTML:icon(HEART)}),send=make('button',{innerHTML:icon(SEND)});
    let liked=false;
    const paint=()=>{like.className=liked?'liked':'';like.innerHTML=icon(HEART,liked)};
    foot.replaceChildren(input,like,send);
    like.onclick=async()=>{
      liked=!liked;paint();
      const {error}=await db.from('flick_views').upsert({flick_id:f.id,user_id:me,liked},{onConflict:'flick_id,user_id'});
      if(error){liked=!liked;paint();alert('Like nahi hua: '+error.message)}
    };
    send.onclick=async()=>{
      const text=input.value.trim();if(!text)return;
      send.disabled=true;
      try{await reply(f.user_id,text);input.value='';input.placeholder='Reply bhej diya ✓';input.blur();hold(false)}
      catch(e){alert('Reply nahi gaya: '+e.message)}
      send.disabled=false;
    };
    await db.from('flick_views').upsert({flick_id:f.id,user_id:me},{onConflict:'flick_id,user_id',ignoreDuplicates:true});
    const {data}=await db.from('flick_views').select('liked').eq('flick_id',f.id).eq('user_id',me).maybeSingle();
    if(id===run&&data){liked=data.liked;paint()}
  }

  async function ownerBar(f,id,hold){
    const seen=make('button',{innerHTML:icon(EYE)+'<span>…</span>'});
    const del=make('button',{innerHTML:icon(BIN),onclick:async()=>{
      hold(true);
      if(!confirm('Flick delete karein?'))return hold(false);
      const {error}=await db.from('flicks').delete().eq('id',f.id);
      if(error)return alert('Delete nahi hua: '+error.message);
      await db.storage.from('flicks').remove([f.path]);close();load();
    }});
    foot.replaceChildren(seen,make('b'),del);
    const {data,error}=await db.from('flick_views').select('user_id,liked').eq('flick_id',f.id);
    if(id!==run)return;
    seen.lastChild.textContent=error?'?':data.length;
    seen.onclick=async()=>{
      const open=wrap.querySelector('.list');
      if(open){open.remove();return hold(false)}
      hold(true);
      const {data:people}=data?.length?await db.from('profiles').select('id,username').in('id',data.map(v=>v.user_id)):{data:[]};
      if(id!==run)return;
      wrap.append(make('div',{className:'list'},make('b',{textContent:`Viewed by ${data?.length||0}`}),
        ...(data||[]).map(v=>make('p',{},'@'+(people?.find(p=>p.id===v.user_id)?.username||'user'),make('span',{textContent:v.liked?'♥':''}))),
        make('button',{textContent:'Close',onclick:()=>{wrap.querySelector('.list').remove();hold(false)}})));
    };
  }
  show();
}

/* upload */
async function shrink(f){
  const bmp=await createImageBitmap(f),k=Math.min(1,1600/Math.max(bmp.width,bmp.height));
  const c=make('canvas',{width:Math.round(bmp.width*k),height:Math.round(bmp.height*k)});
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  const blob=await new Promise(ok=>c.toBlob(ok,'image/webp',.86));
  if(!blob)throw new Error('Photo read nahi hui');
  return blob;
}
async function squeeze(f){
  const M=await import('https://cdn.jsdelivr.net/npm/mediabunny@1.40.0/+esm');
  const input=new M.Input({source:new M.BlobSource(f),formats:M.ALL_FORMATS});
  const track=await input.getPrimaryVideoTrack();
  const w=track.displayWidth,h=track.displayHeight,k=Math.min(1,1280/Math.max(w,h));
  const output=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()});
  const job=await M.Conversion.init({input,output,
    video:{codec:'avc',width:Math.round(w*k/2)*2,height:Math.round(h*k/2)*2,fit:'fill',bitrate:2.5e6,forceTranscode:true}});
  if(!job.isValid||job.discardedTracks.length)return f;
  await job.execute();
  return new Blob([output.target.buffer],{type:'video/mp4'});
}
/* direct upload: real percentage and the real server error */
async function send(path,body,type,onPercent){
  const {data:{session}}=await db.auth.getSession();
  if(!session)throw new Error('Dobara login karo');
  await new Promise((ok,no)=>{
    const x=new XMLHttpRequest();
    x.open('POST',`${db.supabaseUrl}/storage/v1/object/flicks/${path}`);
    x.setRequestHeader('apikey',db.supabaseKey);
    x.setRequestHeader('Authorization','Bearer '+session.access_token);
    x.setRequestHeader('Content-Type',type);
    x.timeout=180000;
    x.upload.onprogress=e=>e.lengthComputable&&onPercent(Math.round(e.loaded/e.total*100));
    x.onload=()=>x.status<300?ok():no(new Error(`Server ${x.status}: ${x.responseText.slice(0,150)}`));
    x.onerror=()=>no(new Error('Internet toot gaya'));
    x.ontimeout=()=>no(new Error('Upload bahut dheema hai'));
    x.send(body);
  });
}
file.onchange=async()=>{
  const files=[...file.files].slice(0,10),video=wantVideo;file.value='';
  if(!files.length||!me)return;
  let lastId=null,step='';
  try{
    for(const [n,f] of files.entries()){
      const tag=files.length>1?`${n+1}/${files.length} `:'';
      step='File padhna';setStatus(tag+'Ready…');
      let body=f,type=f.type||'video/mp4';
      if(!video){body=await shrink(f);type=body.type}
      else if(f.size>12e6){
        if(f.size>100e6)throw new Error('Video bahut badi hai');
        step='Compress';setStatus(tag+'Compress…');
        const small=await Promise.race([squeeze(f).catch(()=>f),new Promise(ok=>setTimeout(()=>ok(f),90000))]);
        if(small!==f&&small.size<f.size){body=small;type=small.type}
      }
      if(body.size>15e6)throw new Error('File 15 MB se badi hai');
      step='Upload';
      const ext=!video?type.split('/')[1]:/webm/.test(type)?'webm':'mp4';
      const path=`${me}/${Date.now()}_${n}.${ext}`;
      await send(path,body,type,p=>setStatus(tag+p+'%'));
      step='Save';setStatus(tag+'Saving…');
      const {data,error}=await db.from('flicks').insert({user_id:me,path,kind:video?'video':'image'}).select().single();
      if(error)throw error;
      lastId=data.id;
    }
    setStatus('');alert('Flick lag gayi ✓');
  }catch(e){setStatus('');alert(`Upload nahi hua (${step}): ${e.message||e}`)}
  if(lastId){load();db.functions.invoke('Push',{body:{action:'send',table:'flicks',id:lastId}})}
};

/* the app's 12s network limit is too short here */
const realFetch=window.fetch.bind(window);
window.fetch=(url,o={})=>{
  if(/\/(rest\/v1|storage\/v1\/object(\/sign)?)\/flick(s|_views)\b/.test(String(url.url||url))){const {signal,...rest}=o;return realFetch(url,rest)}
  return realFetch(url,o);
};

db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  me=id;myName=id?s.user.email.split('@')[0]:'';row.replaceChildren();
  if(presence){db.removeChannel(presence);presence=null}
  online=new Set();
  try{watched=new Set(JSON.parse(localStorage.getItem('seen-'+id))||[])}catch(e){watched=new Set()}
  if(!id)return;
  setTimeout(()=>{
    load();
    presence=db.channel('online',{config:{presence:{key:id}}});
    presence.on('presence',{event:'sync'},()=>{online=new Set(Object.keys(presence.presenceState()));dots()})
      .subscribe(st=>{if(st==='SUBSCRIBED'&&!document.hidden)presence.track({})});
  },300);
});
document.addEventListener('visibilitychange',()=>{if(presence)document.hidden?presence.untrack():presence.track({})});
setInterval(()=>{if(!document.hidden)load()},60000);
})();
