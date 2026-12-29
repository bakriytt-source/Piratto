(()=>{
let me=null;
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));

async function subscribe(){
  if(!me||!('PushManager' in window)||Notification.permission!=='granted')return;
  try{
    await navigator.serviceWorker.register('sw.js');
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub){
      const {data,error}=await db.functions.invoke('Push',{body:{action:'key'}});
      if(error)throw error;
      sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(data.key)});
    }
    const {error}=await db.functions.invoke('Push',{body:{action:'save',sub:sub.toJSON()}});
    if(error)throw error;
  }catch(e){console.warn('Push setup failed',e)}
}

/* ask permission on a tap */
document.addEventListener('click',async()=>{
  if(me&&'Notification' in window&&Notification.permission==='default'){
    await Notification.requestPermission();subscribe();
  }
});

/* after a message is sent, tell the server */
const realFetch=window.fetch.bind(window);
window.fetch=async(url,o={})=>{
  const res=await realFetch(url,o);
  const m=/\/rest\/v1\/(messages|group_messages)\b/.exec(String(url.url||url));
  if(m&&o.method==='POST'&&res.ok)res.clone().json().then(d=>{
    const id=(Array.isArray(d)?d[0]:d)?.id;
    if(id)db.functions.invoke('Push',{body:{action:'send',table:m[1],id}});
  }).catch(()=>{});
  return res;
};

db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  if(me&&!id)navigator.serviceWorker?.ready.then(r=>r.pushManager.getSubscription()).then(x=>x?.unsubscribe());
  me=id;
  if(id)setTimeout(subscribe,1000);
});
})();
