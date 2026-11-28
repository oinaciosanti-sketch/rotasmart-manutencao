/* RotaSmart Beta 5.1.2 — push only; no offline cache. */
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data={};try{data=event.data?event.data.json():{};}catch{}
 const title=typeof data.title==='string'?data.title.slice(0,120):'Nova atualização';
 const body=typeof data.body==='string'?data.body.slice(0,260):'Abra o RotaSmart para consultar.';
 const id=typeof data.id==='string'&&/^[a-f0-9-]{36}$/i.test(data.id)?data.id:undefined;
 event.waitUntil(self.registration.showNotification(title,{body,icon:'/rs-icon-192.png',tag:id?'rs-'+id:'rs-update',data:{type:'RS_PUSH_OPEN',id},renotify:false}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();event.waitUntil((async()=>{const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});const client=all.find(c=>new URL(c.url).origin===self.location.origin);const id=event.notification.data?.id; if(client){await client.focus();client.postMessage({type:'RS_PUSH_OPEN',id});return;}await self.clients.openWindow('/?rs_push=1'+(id?'&rs_notice='+encodeURIComponent(id):''));})());
});
