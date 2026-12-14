'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const test=require('node:test');
test('all teams use staff routines, extra hours consume actual capacity and survive takeover',async()=>{
 const bundle=await require('../bundle-import.js').read(new Blob([fs.readFileSync('packs/complete-16.zip')]));
 function run(experiment,takeover){
  const rows=[],events=[];
  let save;
  const c={WorkerGlobalScope:function(){},structuredClone,performance,console,postMessage(m){
   if(m.type==='error')throw Error(m.message);
   if(m.type==='fork')save=m.result;
   events.push(...(m.events||[]));
   rows.push(...(m.diagnostics||[]).filter(d=>d.kind==='coach-week'));
  }};
  c.self=c;vm.createContext(c);
  c.importScripts=(...files)=>files.forEach(file=>vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file}));
  c.importScripts('auto-play-worker.js');
  c.onmessage({data:{bundle:structuredClone(bundle),focus:'stanford',strategy:c.CoachStrategy.opening(),experiment,seed:11,targetWeek:34,takeover}});
  return {rows,events,save};
 }
 const {rows,events}=run('mix');
 const own=rows.filter(r=>r.team==='stanford');
 assert.equal(own.length,34);
 assert.ok(own.some(r=>r.extra.calls===4&&r.extra.study===3&&r.extra.prep===3));
 for(const r of rows){
  const sum=k=>r.coaches.reduce((a,c)=>a+(c.otherActions[k]||0),0);
  assert.equal(sum('preparation'),r.rest?0:r.team==='stanford'?5:2);
  assert.ok(r.coaches.every(c=>c.total<=c.capacity));
  if(r.team!=='stanford')assert.equal(Object.values(r.extra).reduce((a,b)=>a+b,0),0);
  if(r.rest)assert.equal(sum('research'),0);
 }
 for(const k of ['roster','research','transfer'])assert.ok(rows.some(r=>r.team!=='stanford'&&r.coaches.some(c=>c.otherActions[k]>0)),k);
 const study=own.flatMap(r=>r.coaches).reduce((a,c)=>a+(c.otherActions.research||0),0);
 assert.equal(Object.values(events.find(e=>e.kind==='research').hours).reduce((a,b)=>a+b,0),study);
 const {save}=run('mix','stanford');
 const book=JSON.parse(save.local['swim-dynasty-coach-hours-v3']);
 for(const r of rows)for(const c of r.coaches)assert.equal(book.teams[r.team].used[r.date][c.id],c.total);
});
