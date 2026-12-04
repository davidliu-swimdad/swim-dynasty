'use strict';
const CACHE='swim-dynasty-shell-v15';
const ASSETS=['./','index.html','en.html','training.zh.html','training.en.html','recruit.html','menu.css','recruit.css','bundle-import.js','coach-energy.js','coach-finance.js','dynasty-state.js','recruit-ai.js','recruit-season-ai.js','recruit.js','offline.js','saves.html','saves.js','save-manager.js','docs/design.zh.html','docs/design.en.html','docs/RECRUITING.zh.md','docs/RECRUITING.en.md','docs/PLAYTEST.zh.md','docs/PLAYTEST.en.md'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('swim-dynasty-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;event.respondWith(fetch(event.request).catch(async()=>{const cache=await caches.open(CACHE);return await cache.match(event.request,{ignoreSearch:true})||Response.error()}))});
