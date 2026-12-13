'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({self:{},importScripts(){},Dynasty:{state:()=>({})}});
vm.runInContext(fs.readFileSync('auto-play-worker.js','utf8'),ctx);
const get=vm.runInContext(`(()=>{
 data={people:[{id:'initial',name:'2028 starter',ranking2028:1}],cohorts:{
  2029:[{id:'real-next',name:'2029 verified',ranking2028:1}],
  2030:[{id:'real-estimate',name:'2030 inferred',ranking2028:1}]
 }};
 function replay(entryYear,id,people){
  const season={entryYear,people,teams:{virginia:{commits:[{person:id,date:'2027-11-01'}],visits:[{person:id,date:'2027-09-01'}],offers:[]}},decisions:{[id]:'virginia'}};
  const output=[];addRecruitEvents(output,season,'virginia',new Set(),true);return output;
 }
 return JSON.stringify([replay(2029,'real-next'),replay(2030,'real-estimate'),replay(2029,'old-synthetic'),replay(2028,'initial'),replay(2029,'saved-next',[{id:'saved-next',name:'Save-local candidate',ranking2028:1}])]);
})()`,ctx);
const runs=JSON.parse(get);
for(const [index,name] of [[0,'2029 verified'],[1,'2030 inferred'],[3,'2028 starter'],[4,'Save-local candidate']]){
 const [entry,recap]=runs[index];assert.equal(entry.name,name);assert.equal(recap.top25[0].name,name);assert.equal(recap.top25[0].visits.length,1);assert.deepEqual(recap.names,[name]);
}
assert.equal(runs[2][0].name,'old-synthetic');assert.deepEqual(runs[2][1].top25,[]);
console.log('PASS: archived real/estimated cohorts use matching IDs; old unsupported archives never borrow another cohort');
