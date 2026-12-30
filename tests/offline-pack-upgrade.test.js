'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('offline-worker.js','utf8'),current=/const CACHE='([^']+)'/.exec(src)[1];
const scope='https://qa.example/game/',pack=new URL('packs/complete-16.zip',scope).href,shell=new URL('index.html',scope).href;
const old='swim-dynasty-shell-v1',unrelated='other-app-cache';
// Two independently valid, tiny synthetic ZIP archives; no player or athlete data.
const oldZip=Buffer.from('UEsDBBQAAAAAAAAAIVzl1F0/AwAAAAMAAAALAAAAZml4dHVyZS50eHRvbGRQSwECFAMUAAAAAAAAACFc5dRdPwMAAAADAAAACwAAAAAAAAAAAAAAgAEAAAAAZml4dHVyZS50eHRQSwUGAAAAAAEAAQA5AAAALAAAAAAA','base64');
const newZip=Buffer.from('UEsDBBQAAAAAAAAAIVxFRONrAwAAAAMAAAALAAAAZml4dHVyZS50eHRuZXdQSwECFAMUAAAAAAAAACFcRUTjawMAAAADAAAACwAAAAAAAAAAAAAAgAEAAAAAZml4dHVyZS50eHRQSwUGAAAAAAEAAQA5AAAALAAAAAAA','base64');
const key=r=>typeof r==='string'?new URL(r,scope).href:r.url;
function harness(){
 let network='unavailable',listeners={},stores=new Map(),packRequests=0;
 const fetch=async(req)=>{
  if(key(req)===pack){packRequests++;
   if(network==='offline')throw Error('offline');
   if(network==='unavailable')return new Response('unavailable',{status:503});
   if(network==='malformed')return new Response('truncated');
   return new Response(newZip);
  }
  if(network==='offline')throw Error('offline');
  return new Response('new shell');
 };
 const caches={
  keys:async()=>[...stores.keys()],
  open:async name=>{
   if(!stores.has(name))stores.set(name,new Map());
   const data=stores.get(name);
   return {addAll:async requests=>{for(const r of requests)data.set(key(r),await fetch(r))},
    put:async(r,v)=>{data.set(key(r),v.clone())},match:async r=>data.get(key(r))?.clone()};
  },
  match:async(r,{cacheName}={})=>stores.get(cacheName)?.get(key(r))?.clone(),
  delete:async k=>stores.delete(k)
 };
 const self={registration:{scope},location:{origin:new URL(scope).origin},
  addEventListener:(k,f)=>(listeners[k]??=[]).push(f),skipWaiting:async()=>{},clients:{claim:async()=>{}}};
 vm.runInNewContext(src,{URL,Response,Headers,Uint8Array,Request:class{constructor(url,opts){this.url=key(url);this.method=opts?.method||'GET'}},self,caches,fetch});
 const phase=async k=>{let promises=[];for(const cb of listeners[k])cb({waitUntil:p=>promises.push(p)});await Promise.all(promises)};
 const request=async url=>{let promise;for(const cb of listeners.fetch)cb({request:{url,method:'GET'},respondWith:p=>promise=p});return promise};
 return {caches,stores,setNetwork:v=>network=v,requests:()=>packRequests,
  install:async()=>{await phase('install');await phase('activate')},request,
  seed:async(name=old,bytes=oldZip)=>{const c=await caches.open(name);await c.put(pack,new Response(bytes));await c.put(shell,new Response('old shell'))}};
}
const bytes=async r=>Buffer.from(await r.arrayBuffer());
test('failed pack refresh during shell upgrade preserves the previous pack, but not old shell content',async()=>{
 const h=harness();await h.seed();await h.caches.open(unrelated);await h.install();
 h.setNetwork('offline');
 const fallback=await h.request(pack);
 assert.deepEqual(await bytes(fallback),oldZip);assert.equal(fallback.headers.get('X-Swim-Dynasty-Pack-Fallback'),'1');
 assert.equal(await (await h.request(shell)).text(),'new shell');
 assert.ok(h.stores.has(current));assert.ok(h.stores.has(unrelated));
 h.setNetwork('available');
 const fresh=await h.request(pack);assert.deepEqual(await bytes(fresh),newZip);
 assert.equal(fresh.headers.get('X-Swim-Dynasty-Pack-Fallback'),null);
 assert.ok(!h.stores.has(old));assert.ok(h.stores.has(unrelated));
 h.setNetwork('offline');assert.deepEqual(await bytes(await h.request(pack)),newZip);
});
test('successful refresh does not retain an old shell cache',async()=>{
 const h=harness();await h.seed();await h.caches.open(unrelated);h.setNetwork('available');await h.install();
 assert.ok(!h.stores.has(old));assert.ok(h.stores.has(unrelated));h.setNetwork('offline');
 assert.deepEqual(await bytes(await h.request(pack)),newZip);
});
test('first installation with no pack still serves the cached demo shell and retries later',async()=>{
 const h=harness();await h.install();h.setNetwork('offline');
 assert.equal(await (await h.request(shell)).text(),'new shell');
 await assert.rejects(h.request(pack));
 h.setNetwork('available');assert.deepEqual(await bytes(await h.request(pack)),newZip);
});
test('malformed new ZIP is not cached and the previous bundle remains a fallback',async()=>{
 const h=harness();await h.seed();h.setNetwork('malformed');await h.install();
 const fallback=await h.request(pack);assert.deepEqual(await bytes(fallback),oldZip);
 assert.equal(fallback.headers.get('X-Swim-Dynasty-Pack-Fallback'),'1');
 h.setNetwork('available');assert.deepEqual(await bytes(await h.request(pack)),newZip);
});
test('on repeated failed upgrades retain only the newest previous cache containing a pack',async()=>{
 const h=harness();await h.seed('swim-dynasty-shell-v0',newZip);await h.seed(old,oldZip);
 await h.caches.open('swim-dynasty-shell-v2');await h.caches.open(unrelated);await h.install();h.setNetwork('offline');
 assert.deepEqual(await bytes(await h.request(pack)),oldZip);
 assert.ok(h.stores.has(old));assert.ok(!h.stores.has('swim-dynasty-shell-v0'));assert.ok(!h.stores.has('swim-dynasty-shell-v2'));assert.ok(h.stores.has(unrelated));
});

test('fallback marker survives normal 16-school manifest and identity validation',async()=>{
 const data=fs.readFileSync('packs/complete-16.zip'),source=fs.readFileSync('bundle-import.js','utf8');
 let fallback=true,body=data;
 const ctx=vm.createContext({TextDecoder,Uint8Array,DataView,Blob,DecompressionStream,crypto:require('node:crypto').webcrypto,
  fetch:async()=>new Response(body,{headers:fallback?{'X-Swim-Dynasty-Pack-Fallback':'1'}:{}})});
 vm.runInContext(source,ctx);
 const previous=await ctx.BundleImport.loadComplete();
 assert.equal(previous.cachedFallback,true);assert.equal(previous.schools.length,16);
 fallback=false;assert.equal((await ctx.BundleImport.loadComplete()).cachedFallback,undefined);
 fallback=true;body=Buffer.from('invalid');await assert.rejects(ctx.BundleImport.loadComplete());
});
for(const en of [true,false])test('autoplay shows localized fallback status '+(en?'EN':'ZH'),async()=>{
 const source=fs.readFileSync('auto-play.js','utf8');
 const fragment=source.slice(source.indexOf('function demoDeparture()'),source.indexOf('const teamName=')).replace('loadBundle();','initialLoad=loadBundle();');
 const els={'career-status':{textContent:''}},schoolPicker={replaceChildren(...options){this.options=options}},watchPicker={replaceChildren(){}};
 const context=vm.createContext({initialLoad:null,tr:(zh,english)=>en?english:zh,el:id=>els[id],status:{},schoolPicker,watchPicker,
  localStorage:{getItem:()=>null},SchoolOffice:{departure:()=>null},
  BundleImport:{loadComplete:async()=>({cachedFallback:true,recruiting:{schools:[{id:'demo',name:'Demo'}]}})},
  Option:function(name,id){this.name=name;this.id=id},selectDefaults(){},setRunControls(){},runButton:{}});
 vm.runInContext(fragment,context);await context.initialLoad;
 assert.match(context.status.textContent,en?/previously downloaded.*Reconnect and reload/:/以前下载.*联网后刷新/);
 assert.equal(schoolPicker.options[0].id,'demo');
});
