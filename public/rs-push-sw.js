/* RotaSmart Beta 5.1 — push only; no cache, fetch interception or offline data. */
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data={};try{data=event.data?event.data.json():{};}catch{}
 const title=typeof data.title==='string'?data.title.slice(0,80):'Nova atualização';
 const id=typeof data.id==='string'&&/^[a-f0-9-]{36}$/i.test(data.id)?data.id:undefined;
 event.waitUntil(self.registration.showNotification('RotaSmart · '+title,{body:'Abra o RotaSmart para consultar.',icon:'/rs-icon-192.png',tag:id?'rs-'+id:'rs-update',data:{type:'RS_PUSH_OPEN'},renotify:false}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();event.waitUntil((async()=>{const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});const client=all.find(c=>new URL(c.url).origin===self.location.origin);if(client){await client.focus();client.postMessage({type:'RS_PUSH_OPEN'});return;}await self.clients.openWindow('/?rs_push=1');})());
});
