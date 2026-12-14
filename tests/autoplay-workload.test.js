'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const repo=process.cwd(),bundle=await require(repo+'/bundle-import.js').read(new Blob([fs.readFileSync(repo+'/packs/complete-16.zip')]));
 const weeks=[];let result,error;const c={WorkerGlobalScope:function(){},structuredClone,console,performance,postMessage:m=>{if(m.diagnostics)weeks.push(...m.diagnostics.filter(d=>d.kind==='coach-week'));if(m.type==='result')result=m.result;if(m.type==='error')error=m.message}};c.self=c;vm.createContext(c);
 c.importScripts=(...files)=>files.forEach(load);function load(f){vm.runInContext(fs.readFileSync(path.join(repo,f),'utf8'),c,{filename:f})}load('auto-play-worker.js');
 c.onmessage({data:{bundle,focus:'stanford',strategy:{recruit:'baseline',training:'balanced',management:'retain',research:'rotate'},seed:2829452680,targetWeek:3}});
 assert.equal(error,undefined);assert.equal(result.count,3);assert.equal(weeks.length,48);
 for(const w of weeks){assert.equal(new Set(weeks.map(x=>x.team)).size,16);assert.ok(w.coaches.length>0);for(const coach of w.coaches){assert.ok(coach.id);assert.ok(['recorded','scheduled'].includes(coach.trainingSource));assert.equal(coach.total,coach.training+coach.recruitingCalls+coach.visits+Object.values(coach.otherActions).reduce((a,b)=>a+b,0));assert.ok(coach.total>=0&&coach.total<=coach.capacity);assert.equal(coach.training,24);assert.equal(coach.otherActions.unclassified,0)}}
 assert.ok(weeks.flatMap(w=>w.coaches).some(c=>c.recruitingCalls>0),'real weekly recruiting is included');
 console.log('PASS autoplay weekly coach workload accounting and diagnostics');
})().catch(error=>{console.error(error);process.exit(1)});
