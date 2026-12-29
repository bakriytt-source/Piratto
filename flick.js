(()=>{
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
let me=null,myName='',status='';
const setStatus=t=>{status=t;const c=document.querySelector('#flicks .add');if(c)c.lastChild.textContent=t||'Add Flick'};

document.head.append(make('style',{textContent:`
#flicks{display:flex!important;gap:14px;overflow-x:auto;padding:22px 2px 16px;border-bottom:1px solid #27332b;scrollbar-width:none}
#home.sub #flicks{display:none!important}
#flicks .f{flex:none;width:68px;text-align:center;font-size:12px;color:#fff;cursor:pointer}
#flicks .ring{position:relative;width:68px;height:68px;border-radius:50%;padding:3px;background:conic-gradient(#ff2d8f,#000,#ff4fd8,#000,#ff2d8f);margin-bottom:6px}
#flicks .add .ring{background:#444}
#flicks .pic{width:100%;height:100%;border-radius:50%;border:2px solid #000;background:#111613 center/cover;display:flex;align-items:center;justify-content:center;font-size:26px}
#flicks .on::after{content:'';position:absolute;right:1px;bottom:3px;width:13px;height:13px;border-radius:50%;background:#3dff8f;border:2px solid #000}
`}));

const row=make('div',{id:'flicks'});
document.querySelector('#home .tabs').after(row);
const file=make('input',{type:'file',accept:'image/*,video/*',hidden:true});
document.body.append(file);

function circle(name,pic,onclick,add){
  const inner=make('div',{className:'pic',textContent:add?'+':pic?'':name[0].toUpperCase()});
  if(pic)inner.style.backgroundImage=`url(${pic})`;
  return make('div',{className:'f'+(add?' add':''),onclick},make('div',{className:'ring'+(add?'':' on')},inner),name);
}

function choose(){
  const sheet=make('div',{className:'sheet'});
  const pick=(label,type)=>make('button',{textContent:label,onclick:()=>{sheet.remove();file.accept=type;file.click()}});
  sheet.append(pick('📷 Photo','image/*'),pick('🎥 Video','video/*'),make('button',{className:'quiet',textContent:'Cancel',onclick:()=>sheet.remove()}));
  document.body.append(sheet);
}

async function load(){
  if(!me)return;
  const add=circle(status||'Add Flick','',()=>status?alert('Upload chal rahi hai, app band mat karo.'):choose(),true);
  const since=new Date(Date.now()-864e5).toISOString();
  const {data,error}=await db.from('flicks').select('*').gt('created_at',since).order('created_at').limit(100);
  if(error){if(!row.children.length)row.replaceChildren(add);console.warn(error);return setTimeout(load,8000)}
  if(!data.length)return row.replaceChildren(add);
  const ids=[...new Set(data.map(f=>f.user_id))].sort((a,b)=>(b===me)-(a===me));
  const [{data:people},{data:pics}]=await Promise.all([
    db.from('profiles').select('id,username').in('id',ids),
    db.from('avatars').select('user_id,img').in('user_id',ids)]);
  row.replaceChildren(add,...ids.map(id=>{
    const name=id===me?myName:people?.find(p=>p.id===id)?.username||'user';
    const c=circle(name,pics?.find(p=>p.user_id===id)?.img,()=>view(data.filter(f=>f.user_id===id),name,0));
    if(id===me)c.lastChild.textContent='You';
    return c;
  }));
}

/* viewer: loads one file only when opened */
async function view(list,name,i){
  const f=list[i];if(!f)return;
  const {data,error}=await db.storage.from('flicks').createSignedUrl(f.path,3600);
  if(error)return alert('Flick load nahi hua.');
  const wrap=make('div',{className:'sheet'});
  wrap.style.cssText='position:fixed;inset:0;max-height:none;border-radius:0;background:#000;padding:0;z-index:20;display:flex;align-items:center;justify-content:center';
  let timer;
  const next=()=>{clearTimeout(timer);if(!wrap.isConnected)return;wrap.remove();view(list,name,i+1)};
  const video=f.kind==='video';
  const media=make(video?'video':'img',{src:data.signedUrl});
  media.style.cssText='width:100%;height:100%;object-fit:contain';
  if(video){
    media.controls=true;media.playsInline=true;media.onended=next;
    media.onloadeddata=()=>media.play().catch(()=>{media.muted=true;media.play().catch(()=>{})});
    media.onerror=()=>{if(wrap.isConnected)alert('Ye video is phone par nahi chal pa rahi.')};
  }else{media.onclick=next;media.onload=()=>timer=setTimeout(next,6000)}
  const bar=make('div',{},make('b',{textContent:'@'+name}),make('button',{className:'quiet',textContent:'✕',onclick:()=>{clearTimeout(timer);wrap.remove()}}));
  bar.style.cssText='position:absolute;top:8px;left:14px;right:8px;display:flex;justify-content:space-between;align-items:center';
  bar.lastChild.style.cssText='width:auto;margin:0;font-size:22px';
  wrap.append(media,bar);
  if(f.user_id===me){
    const del=make('button',{textContent:'🗑 Delete Flick',onclick:async()=>{
      clearTimeout(timer);wrap.remove();
      await db.storage.from('flicks').remove([f.path]);
      await db.from('flicks').delete().eq('id',f.id);load();
    }});
    del.style.cssText='position:absolute;bottom:20px;width:auto';
    wrap.append(del);
  }
  document.body.append(wrap);
}

/* upload: photos are resized, videos stay original */
async function shrink(f){
  const bmp=await createImageBitmap(f),k=Math.min(1,1600/Math.max(bmp.width,bmp.height));
  const c=make('canvas',{width:Math.round(bmp.width*k),height:Math.round(bmp.height*k)});
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return new Promise(ok=>c.toBlob(ok,'image/webp',.86));
}
/* re-encode video to 720p; keeps the original if that fails or is not smaller */
async function squeeze(f,label){
  try{
    const M=await import('https://cdn.jsdelivr.net/npm/mediabunny@1.40.0/+esm');
    const input=new M.Input({source:new M.BlobSource(f),formats:M.ALL_FORMATS});
    const track=await input.getPrimaryVideoTrack();
    const w=track.displayWidth,h=track.displayHeight,k=Math.min(1,1280/Math.max(w,h));
    const output=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()});
    const job=await M.Conversion.init({input,output,
      video:{codec:'avc',width:Math.round(w*k/2)*2,height:Math.round(h*k/2)*2,fit:'fill',bitrate:2.5e6,forceTranscode:true}});
    if(!job.isValid||job.discardedTracks.length)return f;
    job.onProgress=p=>label.textContent=Math.round(p*100)+'%';
    await job.execute();
    const small=new Blob([output.target.buffer],{type:'video/mp4'});
    return small.size<f.size?small:f;
  }catch(e){console.warn('Video compress failed',e);return f}
}
file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f||!me)return;
  const video=f.type.startsWith('video/');
  if(video&&f.size>100e6)return alert('Video bahut badi hai, chhoti chuno.');
  const label={set textContent(t){setStatus(t)}};label.textContent=video?'Compress…':'Uploading…';
  try{
    const body=video?await Promise.race([squeeze(f,label),new Promise(ok=>setTimeout(()=>ok(f),90000))]):await shrink(f);
    if(body.size>15e6)throw new Error('Video 15 MB se badi hai, chhoti chuno.');
    label.textContent='Upload '+(body.size/1e6).toFixed(1)+'MB';
    const path=`${me}/${Date.now()}.${video?'mp4':'webp'}`;
    const up=await db.storage.from('flicks').upload(path,body,{contentType:body.type});
    if(up.error)throw up.error;
    const {data:saved,error}=await db.from('flicks').insert({user_id:me,path,kind:video?'video':'image'}).select().single();
    if(error)throw error;
    setStatus('');
    alert('Flick lag gayi ✓');
    load();
    db.functions.invoke('Push',{body:{action:'send',table:'flicks',id:saved.id}});
  }catch(e){setStatus('');alert('Upload nahi hua: '+(e.message||'internet check karo'))}
};

/* the app's 12s network limit is too short for uploads */
const realFetch=window.fetch.bind(window);
window.fetch=(url,o={})=>{
  if(/\/(rest\/v1|storage\/v1\/object(\/sign)?)\/flicks\b/.test(String(url.url||url))){const {signal,...rest}=o;return realFetch(url,rest)}
  return realFetch(url,o);
};

db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  me=id;myName=id?s.user.email.split('@')[0]:'';row.replaceChildren();
  if(id)setTimeout(load,300);
});
setInterval(()=>{if(!document.hidden)load()},60000);
})();
