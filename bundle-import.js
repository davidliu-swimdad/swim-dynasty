'use strict';
// Read a bounded ZIP without external dependencies. Full bundles contain stored
// or deflated nested school ZIPs and one recruiting ZIP, all hash-verified.
(function(root){
 function checkIds(schools,recruiting){
  const unique=items=>Array.isArray(items)&&items.every(x=>x?.id)&&new Set(items.map(x=>String(x.id))).size===items.length;
  const ids=new Set(schools.map(item=>item.pack?.id));
  if(schools.length!==16||ids.size!==16||!unique(recruiting.schools)||recruiting.schools.length!==16||
     !recruiting.schools.every(team=>ids.has(team.id))||!unique(recruiting.people))
   throw Error('Invalid or duplicate recruiting IDs / 招募编号无效或重复');
 }
 const MAX=64*1024*1024, decoder=new TextDecoder('utf-8',{fatal:true});
 async function unzip(bytes){
  if(bytes.length>MAX)throw Error('Archive too large');let v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),off=0,out=new Map(),total=0;
  while(off+30<=bytes.length&&v.getUint32(off,true)===0x04034b50){
   let flags=v.getUint16(off+6,true),method=v.getUint16(off+8,true),size=v.getUint32(off+18,true),plain=v.getUint32(off+22,true),n=v.getUint16(off+26,true),e=v.getUint16(off+28,true),start=off+30+n+e;
   if((flags&9)||![0,8].includes(method)||plain>MAX||start+size>bytes.length)throw Error('Unsupported or invalid ZIP entry');
   let name=decoder.decode(bytes.slice(off+30,off+30+n));if(!name||name.includes('/')||name.includes('\\')||out.has(name))throw Error('Invalid ZIP entry name');
   let value=bytes.slice(start,start+size);
   if(method===8){let reader=new Blob([value]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[],length=0;for(;;){let {value:chunk,done}=await reader.read();if(done)break;length+=chunk.length;if(length>MAX){await reader.cancel();throw Error('Expanded archive too large')}parts.push(chunk)}value=new Uint8Array(await new Blob(parts).arrayBuffer())}
   if(value.length!==plain||(total+=plain)>MAX)throw Error('Corrupt or oversized ZIP');out.set(name,value);off=start+size;
  }
  if(!out.size)throw Error('Empty ZIP');return out;
 }
 async function read(file){
  if(file.size>MAX)throw Error('Bundle too large');let outer=await unzip(new Uint8Array(await file.arrayBuffer())),manifest=JSON.parse(decoder.decode(outer.get('manifest.json')||new Uint8Array()));
  let entries=manifest.sha256;if(!entries||Object.keys(entries).length!==17||!entries['recruiting-2028.zip'])throw Error('Invalid bundle manifest');
  let schools=[],recruiting;
  for(const [name,hash] of Object.entries(entries)){
   let content=outer.get(name);if(!content||!/^[a-f0-9]{64}$/.test(hash))throw Error('Missing bundle member');let digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',content)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==hash)throw Error('Bundle checksum mismatch');
   let nested=await unzip(content),member=name==='recruiting-2028.zip'?'recruiting.json':'season.json';if(nested.size!==1||!nested.has(member))throw Error('Invalid nested pack');let data=JSON.parse(decoder.decode(nested.get(member)));
   if(member==='recruiting.json'){if(!Array.isArray(data.people)||!Array.isArray(data.schools)||data.schools.length!==16)throw Error('Invalid recruiting data');recruiting=data}else schools.push({member,pack:data,file:name});
  }
  if(schools.length!==16||!recruiting)throw Error('Incomplete bundle');checkIds(schools,recruiting);return {schools,recruiting};
 }
 async function recruitingDatabase(){
  return new Promise((resolve,reject)=>{
   const q=indexedDB.open('swim-dynasty-recruit-data',1);
   q.onupgradeneeded=()=>q.result.createObjectStore('data');
   q.onsuccess=()=>resolve(q.result);
   q.onerror=()=>reject(q.error);
  });
 }
 async function loadRecruiting(){
  const db=await recruitingDatabase();
  try{
   return await new Promise((resolve,reject)=>{
    const q=db.transaction('data').objectStore('data').get('swim-dynasty-recruit-data-v2');
    q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
   });
  }finally{db.close()}
 }
 async function saveRecruiting(value){
  const db=await recruitingDatabase();
  try{
   await new Promise((resolve,reject)=>{
    const tx=db.transaction('data','readwrite');
    tx.objectStore('data').put(value,'swim-dynasty-recruit-data-v2');
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
   });
  }finally{db.close()}
 }
 async function loadComplete(){
  try{
   const recruiting=await loadRecruiting();
   if(recruiting?.schools?.length===16){
    const schools=await new Promise((resolve,reject)=>{
     const request=indexedDB.open('swim-dynasty-season-db',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('seasons');
     request.onerror=()=>reject(request.error);
     request.onsuccess=()=>{
      const db=request.result;
      try{
       const catalog=db.transaction('seasons').objectStore('seasons').get('swim-dynasty-pack-catalog-v1');
       catalog.onsuccess=()=>resolve((catalog.result||[]).filter(item=>item.member==='season.json'));
       catalog.onerror=()=>reject(catalog.error);
      }catch(error){reject(error)}
      finally{db.close()}
     };
    });
    checkIds(schools,recruiting);
    return {schools,recruiting};
   }
  }catch{}
  const response=await fetch('packs/complete-16.zip');
  if(!response.ok)throw Error('HTTP '+response.status);
  const bundle=await read(await response.blob());
  if(response.headers.get('X-Swim-Dynasty-Pack-Fallback')==='1')bundle.cachedFallback=true;
  return bundle;
 }
 root.BundleImport={read,loadComplete,loadRecruiting,saveRecruiting};if(typeof module!=='undefined')module.exports=root.BundleImport;
})(typeof window==='undefined'?globalThis:window);
