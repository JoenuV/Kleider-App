const C='npd-c9d07b36c8',F=['./','manifest.webmanifest','icon-180.png','icon-512.png'];
// cache:'reload' umgeht den Browser-Zwischenspeicher, sonst landet die alte Seite im neuen Paket
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
// 'nightpass-' sind Pakete von früher, deren Seite veraltet sein kann: einmal neu laden
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=await caches.keys(),old=k.filter(n=>n.startsWith('nightpass-'));await Promise.all([...old,...k.filter(n=>n.startsWith('npd-')&&n!==C)].map(n=>caches.delete(n)));await self.clients.claim();if(old.length)for(const w of await self.clients.matchAll({type:'window'}))w.navigate(w.url).catch(()=>{})})()));
// Seite: zuerst das Netz (höchstens 3 s), sonst die gespeicherte. Alles andere direkt aus dem Speicher.
const page=async()=>{const c=await caches.open(C),old=await c.match('./');const net=fetch('./',{cache:'no-cache'}).then(async r=>{if(!r.ok||r.redirected)throw 0;await c.put('./',r.clone());return r});if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(f=>setTimeout(f,3000,old))]).then(r=>r.clone())};
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;if(e.request.mode==='navigate')e.respondWith(page());else e.respondWith(caches.open(C).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))});
