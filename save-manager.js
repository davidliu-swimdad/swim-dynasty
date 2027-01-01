'use strict';
// A portable archive contains all pieces of one local game, including imported packs.
window.SaveManager=(()=>{
 const prefix='swim-dynasty-',format='swim-dynasty-save',version=1;
 const dbs=[{db:'swim-dynasty-season-db',store:'seasons',keys:['swim-dynasty-active-season-v1','swim-dynasty-pack-catalog-v1']},{db:'swim-dynasty-recruit-data',store:'data',keys:['swim-dynasty-recruit-data-v2']}];
 function open(spec){return new Promise((resolve,reject)=>{const q=indexedDB.open(spec.db,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(spec.store))q.result.createObjectStore(spec.store)};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
 async function keys(spec){const db=await open(spec);try{return await new Promise((resolve,reject)=>{let q=db.transaction(spec.store,'readonly').objectStore(spec.store).getAllKeys();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}finally{db.close()}}
 async function read(spec,key){const db=await open(spec);try{return await new Promise((resolve,reject)=>{let tx=db.transaction(spec.store,'readonly'),q=tx.objectStore(spec.store).get(key);q.onsuccess=()=>resolve(q.result??null);q.onerror=()=>reject(q.error)})}finally{db.close()}}
 async function write(spec,key,value){const db=await open(spec);try{await new Promise((resolve,reject)=>{let tx=db.transaction(spec.store,'readwrite'),s=tx.objectStore(spec.store);value===null?s.delete(key):s.put(value,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
 async function capture(){const local={};for(let i=0;i<localStorage.length;i++){let k=localStorage.key(i);if(k.startsWith(prefix))local[k]=localStorage.getItem(k)}const records={};for(const spec of dbs)for(const key of spec.keys)records[key]=await read(spec,key);if(!records['swim-dynasty-pack-catalog-v1']){try{records['swim-dynasty-pack-catalog-v1']=JSON.parse(sessionStorage.getItem('swim-dynasty-pack-catalog')||'null')}catch{}}const training={};for(const key of await keys(dbs[0]))if(typeof key==='string'&&key.startsWith('swim-dynasty-training-p0-v1'))training[key]=await read(dbs[0],key);return {format,version,exportedAt:new Date().toISOString(),local,records,training}}
 function validate(a){if(!a||a.format!==format||a.version!==version||!a.local||typeof a.local!=='object'||Array.isArray(a.local)||!a.records||typeof a.records!=='object'||Array.isArray(a.records))throw Error('Invalid or unsupported save file');for(const [k,v] of Object.entries(a.local)){if(!k.startsWith(prefix)||typeof v!=='string')throw Error('Invalid save entry')}for(const k of Object.keys(a.records))if(!dbs.some(s=>s.keys.includes(k)))throw Error('Invalid data entry');if(!a.local['swim-dynasty-unified-v1'])throw Error('Missing shared calendar');if(a.training!==undefined&&(!a.training||typeof a.training!=='object'||Array.isArray(a.training)||Object.keys(a.training).some(k=>!k.startsWith('swim-dynasty-training-p0-v1'))))throw Error('Invalid training saves');let w=JSON.parse(a.local['swim-dynasty-unified-v1']);if(w.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(w.date)||!w.schools||typeof w.schools!=='object')throw Error('Invalid shared calendar');return a}
 // Restore needs a stronger preflight than export. Keep legacy archives exportable
 // so players can repair their embedded recruiting data without losing progress.
 function validateRestore(a){
  validate(a);
  const date=JSON.parse(a.local['swim-dynasty-unified-v1']).date;
  const parsed=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date){const error=Error('Invalid game calendar date');error.code='invalid_calendar_date';throw error}
  const data=a.records['swim-dynasty-recruit-data-v2'];
  if(data==null)return a;
  const fail=(code,message)=>{const error=Error(message);error.code=code;throw error};
  if(!data||!Array.isArray(data.schools)||!data.schools.length||!Array.isArray(data.people)||!data.schools.every(s=>s?.id&&s.name&&Array.isArray(s.roster)&&Array.isArray(s.history))||!data.people.every(p=>p?.id&&p.name&&Array.isArray(p.marks)))fail('invalid_recruit_data','Unsupported embedded recruiting data');
  const unique=items=>new Set(items.map(item=>String(item.id))).size===items.length;
  if(!unique(data.schools))fail('duplicate_recruit_school','Duplicate embedded recruiting school IDs');
  if(!unique(data.people))fail('duplicate_recruit_candidate','Duplicate embedded recruiting candidate IDs');
  return a;
 }
 async function apply(a){for(const key of await keys(dbs[0]))if(typeof key==='string'&&key.startsWith('swim-dynasty-training-p0-v1'))await write(dbs[0],key,null);for(const [key,value] of Object.entries(a.training||{}))await write(dbs[0],key,value);for(const spec of dbs)for(const key of spec.keys)await write(spec,key,a.records[key]??null);const remove=[];for(let i=0;i<localStorage.length;i++){let k=localStorage.key(i);if(k.startsWith(prefix))remove.push(k)}for(const k of remove)localStorage.removeItem(k);for(const [k,v] of Object.entries(a.local))localStorage.setItem(k,v);sessionStorage.removeItem('swim-dynasty-pack-catalog')}
 async function restore(a){
  validateRestore(a);
  if(typeof navigator==='undefined'||!navigator.locks)return restoreUnlocked(a);
  return navigator.locks.request('swim-training-write',async()=>{
   localStorage.setItem('training-write-revision',crypto.randomUUID());
   return restoreUnlocked(a);
  });
 }
 async function restoreUnlocked(a){validateRestore(a);const backup=await capture();try{await apply(a)}catch(e){try{await apply(backup)}catch(rollback){throw Error('Restore failed and rollback failed: '+rollback.message)}throw e}}
 const branchPrefix='swim-dynasty-before-takeover-v1:';
 async function activateBranch(archive){
  validateRestore(archive);
  const backup=await capture();
  if(backup.local['swim-dynasty-unified-v1'])await write(dbs[0],branchPrefix+backup.exportedAt,backup);
  await restore(archive);
 }
 async function previousBranches(){
  return (await keys(dbs[0])).filter(key=>typeof key==='string'&&key.startsWith(branchPrefix)).sort().reverse();
 }
 async function previousBranch(key){if(!key?.startsWith(branchPrefix))throw Error('Invalid branch key');return read(dbs[0],key)}
 return {capture,restore,validate,validateRestore,activateBranch,previousBranches,previousBranch};
})();
