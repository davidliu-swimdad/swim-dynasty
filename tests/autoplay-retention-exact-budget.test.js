'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('autoplay attempts exact-funded cent offer but skips one cent short',()=>{
 const world={window:{},localStorage:{}};vm.runInNewContext(read('dynasty-state.js'),world);
 const source=read('auto-play-worker.js'), fragment=source.slice(source.indexOf('function manageRoster('),source.indexOf('\nfunction run('));
 for(const room of [.01,0]){
  const candidate={id:'p',base:40000,bonus:1000,award:41000,fullCost:40000.01,contribution:7,years:2},calls=[],output=[];
  const ctx=vm.createContext({Dynasty:{currency:world.window.Dynasty.currency,state:()=>({recruitAI:{teams:{demo:{remaining26:room}}}}),retentionCandidates:()=>[candidate],visitReserve:()=>0,rest:()=>false,negotiateRetention:(...args)=>{calls.push(args);return {accepted:true,hours:2,increase:.01}}},
   CoachFinance:{period:()=>2027},CoachEnergy:{trainingHours:24,hours:()=>[{remaining:26}]},state:{members:{demo:{}}},budgetFor:()=>({remaining:room}),select:()=>{}});
  vm.runInContext(fragment,ctx);
  ctx.manageRoster('demo','2027-07-12',{},output);
  assert.equal(calls.length,room?1:0);
  assert.equal(output.length,room?1:0);
  if(room)assert.deepEqual(calls[0].slice(2,5),['2027-07-12',40000.01,1000]);
 }
});
