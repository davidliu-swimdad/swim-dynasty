'use strict';
// Use the same full manifest, member hash and identity checks as the player.
importScripts('bundle-import.js');
const CACHE='swim-dynasty-shell-v274';
const SHELL_PREFIX='swim-dynasty-shell-';
const ASSETS=['./','index.html','en.html','training.zh.html','training.en.html','recruit.html','recruit-planning.js','auto-play.html','auto-play-redirect.js','auto-play.js','auto-play-worker.js','menu.css','recruit.css','bundle-import.js','ncaa-2029.js','staff-team.js','coach-strategy.js','career-gate.js','coach-team-ui.js','coach-team.html','school.html','school-office.js','school-evidence.js','school-watch.js','school-notice.js','school-office-ui.js','coach-energy.js','coach-finance.js','skills.js','dynasty-state.js','recruit-ai.js','recruit-season-ai.js','recruit-todos.js','recruit.js','offline.js','saves.html','saves.js','profile-editor.html','profile-editor.js','save-manager.js','docs/SKILLS.zh.html','docs/SKILLS.en.html','docs/design.zh.html','docs/design.en.html','docs/RECRUITING.zh.html','docs/RECRUITING.en.html','docs/PLAYTEST.zh.html','docs/PLAYTEST.en.html'];
const pack=new URL('packs/complete-16.zip',self.registration.scope).href;
async function validPack(response){
 if(!response||response.status!==200)return false;
 try{
  const blob=await response.clone().blob();
  await BundleImport.read(blob);
  return true;
 }catch{return false}
}
async function refreshPack(cache){
 const response=await fetch(pack,{cache:'reload'});
 if(response.status!==200)throw Error('Pack unavailable');
 if(!await validPack(response))throw Error('Invalid complete bundle');
 await cache.put(pack,response.clone());
 return response;
}
async function previousKeys(){return (await caches.keys()).filter(k=>k.startsWith(SHELL_PREFIX)&&k!==CACHE)}
async function previousPack(keys){
 // CacheStorage.keys() returns creation order: prefer the most recent cache.
 for(const name of [...keys].reverse()){
  const response=await caches.match(pack,{cacheName:name});
  if(await validPack(response))return {name,response};
 }
}
async function pruneOldCaches(cache){
 const keys=await previousKeys();
 // A shell-only upgrade must not destroy the only previously downloaded pack.
 // Keeping the previous cache avoids copying the ZIP under a storage quota.
 // Non-pack fetches still use only the current shell.
 const keep=await validPack(await cache.match(pack))?null:(await previousPack(keys))?.name;
 await Promise.all(keys.filter(k=>k!==keep).map(k=>caches.delete(k)));
}
async function cachedOrRefreshedPack(cache){
 const current=await cache.match(pack);
 if(await validPack(current))return current;
 try{
  const response=await refreshPack(cache);
  await pruneOldCaches(cache).catch(()=>{});
  return response;
 }catch(error){
  const concurrent=await cache.match(pack);
  if(await validPack(concurrent))return concurrent;
  const previous=await previousPack(await previousKeys());
  if(!previous)throw error;
  const headers=new Headers(previous.response.headers);
  headers.set('X-Swim-Dynasty-Pack-Fallback','1');
  // The fallback is never inserted into the new cache: the next request can
  // retry the fresh pack. BundleImport still verifies the manifest and IDs.
  return new Response(previous.response.body,{status:200,headers});
 }
}
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(asset=>new Request(asset,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(refreshPack).catch(()=>{})));
self.addEventListener('activate',event=>event.waitUntil(caches.open(CACHE).then(pruneOldCaches).catch(()=>{}).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
 if(url.href===pack){
  event.respondWith(caches.open(CACHE).then(cachedOrRefreshedPack));
  return;
 }
 event.respondWith(fetch(event.request).catch(async()=>{const cache=await caches.open(CACHE);return await cache.match(event.request,{ignoreSearch:true})||Response.error()}))});
