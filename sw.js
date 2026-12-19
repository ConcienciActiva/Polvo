const CACHE='polvo-v342';
const CORE=['./','index.html','fonts/fredoka-latin.woff2','manifest.webmanifest','icon-192.png','icon-512.png','https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  const lib=r.url.includes('cdn.jsdelivr.net/npm/three@');
  /* lo de otros sitios (el servidor de cuentas y notas) no se toca: si falla, que falle de verdad y no devuelva la página */
  if(!lib&&new URL(r.url).origin!==location.origin)return;
  if(lib){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res;})));return;}
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok&&new URL(r.url).origin===location.origin){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));});
