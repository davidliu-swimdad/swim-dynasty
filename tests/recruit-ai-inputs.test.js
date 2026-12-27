'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('recruit.js','utf8');
test('preview validates budget and both AI actions validate seed before touching state',()=>{
 const start=src.indexOf('function aiInputs(preview)'),end=src.indexOf("el('ai-start').onclick=",start);
 for(const zh of [true,false]){
  let focus;
  const status={textContent:''},budget={valueAsNumber:2000000,focus(){focus='budget'}},seed={valueAsNumber:20261201,focus(){focus='seed'}};
  const ctx={Number,el:id=>({'ai-budget':budget,'ai-seed':seed,'ai-input-status':status})[id],T:(a,b)=>zh?a:b};vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
  for(const amount of [NaN,0,-1,499999,500000.5,Infinity,Number.MAX_SAFE_INTEGER+1]){
   budget.valueAsNumber=amount;assert.equal(ctx.aiInputs(true),null);assert.equal(focus,'budget');assert.match(status.textContent,zh?/预算须为/:/whole-dollar budget/);
   assert.equal(ctx.aiInputs(false).seed,20261201,'live mode does not use preview budget');
  }
  budget.valueAsNumber=500000;for(const value of [NaN,0,-1,.5,4294967296,Infinity]){
   seed.valueAsNumber=value;for(const preview of [true,false]){assert.equal(ctx.aiInputs(preview),null);assert.equal(focus,'seed');assert.match(status.textContent,zh?/种子须为/:/whole number from 1/);}
  }
  seed.valueAsNumber=4294967295;assert.equal(ctx.aiInputs(true).budget,500000);assert.equal(ctx.aiInputs(false).seed,4294967295);assert.equal(status.textContent,'');
 }
});
