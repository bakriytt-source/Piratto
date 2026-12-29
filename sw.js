const C='piratto-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(C).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)));
});
self.addEventListener('push',e=>{
  const d=e.data?e.data.json():{};
  e.waitUntil(clients.matchAll({type:'window'}).then(w=>{
    if(w.some(c=>c.visibilityState==='visible'))return;
    return self.registration.showNotification(d.title||'PIRATTO',{body:d.body||'Naya message',icon:'icon-192.png',tag:'piratto',renotify:true});
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(w=>w[0]?w[0].focus():clients.openWindow('./')));
});
