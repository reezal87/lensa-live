const BASE=self.registration.scope,PREFIX=`lensa-${BASE}-`,CACHE=PREFIX+'camera-fix-v2';
const relative=['./','index.html','app.css','app.mjs','capture.mjs','metrics.mjs','manifest.webmanifest','assets/icon-192.png','assets/icon-512.png'];
const models=['assets/vision_bundle.mjs','assets/face_landmarker.task','assets/pose_landmarker_lite.task','assets/wasm/vision_wasm_internal.js','assets/wasm/vision_wasm_internal.wasm','assets/wasm/vision_wasm_nosimd_internal.js','assets/wasm/vision_wasm_nosimd_internal.wasm'];
const core=relative.map(p=>new URL(p,BASE).href),allowed=new Set([...relative,...models].map(p=>new URL(p,BASE).pathname));
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(core);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!allowed.has(u.pathname))return;e.respondWith((async()=>{const c=await caches.open(CACHE),cached=await c.match(e.request);if(cached)return cached;const res=await fetch(e.request);if(res.ok&&new URL(res.url).origin===u.origin)await c.put(e.request,res.clone());return res})())});
