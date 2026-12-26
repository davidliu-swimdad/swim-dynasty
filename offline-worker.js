'use strict';
const CACHE='swim-dynasty-shell-v249';
const ASSETS=['./','index.html','en.html','training.zh.html','training.en.html','recruit.html','recruit-planning.js','auto-play.html','auto-play-redirect.js','auto-play.js','auto-play-worker.js','menu.css','recruit.css','bundle-import.js','ncaa-2029.js','staff-team.js','coach-strategy.js','career-gate.js','coach-team-ui.js','coach-team.html','school.html','school-office.js','school-evidence.js','school-watch.js','school-notice.js','school-office-ui.js','coach-energy.js','coach-finance.js','skills.js','dynasty-state.js','recruit-ai.js','recruit-season-ai.js','recruit-todos.js','recruit.js','offline.js','saves.html','saves.js','profile-editor.html','profile-editor.js','save-manager.js','docs/SKILLS.zh.html','docs/SKILLS.en.html','docs/design.zh.html','docs/design.en.html','docs/RECRUITING.zh.html','docs/RECRUITING.en.html','docs/PLAYTEST.zh.html','docs/PLAYTEST.en.html'];
const pack=new URL('packs/complete-16.zip',self.registration.scope).href;
async function refreshPack(cache){
 const response=await fetch(pack,{cache:'reload'});
 if(response.status!==200)throw Error('Pack unavailable');
 const bytes=new Uint8Array(await response.clone().arrayBuffer());
 if(bytes[0]!==80||bytes[1]!==75||bytes.at(-22)!==80||bytes.at(-21)!==75||bytes.at(-20)!==5||bytes.at(-19)!==6)throw Error('Incomplete ZIP');
 await cache.put(pack,response.clone());
 return response;
}
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(asset=>new Request(asset,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(refreshPack).catch(()=>{})));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('swim-dynasty-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
 if(url.href===pack){
  event.respondWith(caches.open(CACHE).then(async cache=>await cache.match(pack)||refreshPack(cache)));
  return;
 }
 event.respondWith(fetch(event.request).catch(async()=>{const cache=await caches.open(CACHE);return await cache.match(event.request,{ignoreSearch:true})||Response.error()}))});
