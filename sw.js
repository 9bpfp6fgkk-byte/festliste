// Offline-Speicher der App. Bei jeder Änderung die Nummer erhöhen (auch VERSION in app.js), sonst zeigt das Gerät die alte Version.
const C='festliste-1';
const F=['./','index.html','style.css','app.js','speicher.js','gabarito.woff2','figtree.woff2','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',...['obst','fleisch','kuehl','tk','brot','vorrat','snack','drink','haus','sonst'].map(c=>c+'.webp')];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('festliste-')&&k!==C)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(C).then(c=>c.match(q,{ignoreSearch:true}).then(r=>r||(q.mode==='navigate'?c.match('index.html'):null))).then(r=>r||fetch(q)))});
