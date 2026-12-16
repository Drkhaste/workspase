// PairDesk PWA — caches only app-shell files hosted by this GitHub Pages site.
const CACHE_PREFIX='pairdesk-';
const V='pairdesk-v12';
const SHELL=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','pairdesk-mark-light.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const netFirst=async r=>{const c=await caches.open(V);try{const res=await Promise.race([fetch(r.url,{cache:'no-cache'}),new Promise((_,j)=>setTimeout(()=>j(0),4000))]);if(res&&res.ok){c.put(r,res.clone());return res}throw 0}catch(_){return (await c.match(r,{ignoreSearch:true}))||(await c.match('index.html'))||Response.error()}};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html')){e.respondWith(netFirst(r));return}e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}).catch(()=>null);return hit||(await net)||Response.error()}))});
