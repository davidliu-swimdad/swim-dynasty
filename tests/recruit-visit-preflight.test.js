'use strict';
const assert=require('node:assert/strict'),ai=require('../recruit-season-ai.js');
const people=['a','b'].map((id,i)=>({id,name:id,ranking2028:i+1,marks:[{event:'100 Free',seconds:48,date:'2026-01-01',course:'SCY'}]})),data={schools:[{id:'cal',name:'California'}],people,schoolCosts:{California:{nonresident:80000}}},baseline={cal:{remaining26:10000,remaining27:100000,pool:200000,years:{2028:200000,2029:200000,2030:200000,2031:200000},gaps:{'100 Free':[50]},capacity:80}};
function scenario(pool,seconds=48){data.people.forEach(p=>p.marks[0].seconds=seconds);let b=structuredClone(baseline);b.cal.pool=pool;let w={recruitAI:ai.init(data,b,{seed:12,player:null}),commitments:{}};w.recruitAI.teams.cal.calls={a:2,b:2};ai.step(w,'2026-08-31');return w.recruitAI.teams.cal}
let noMoney=scenario(1000);assert.equal(noMoney.visits.length,0);assert.equal(noMoney.remaining26,10000);assert.equal(noMoney.offers.length,0);
let oneNeed=scenario(200000);assert.equal(oneNeed.visits.length,1);assert.equal(oneNeed.offers.length,1);assert.equal(oneNeed.remaining26,8500);assert.equal(oneNeed.offers[0].percent,100);
let acceptable=scenario(200000,52);assert.equal(acceptable.visits.length,1);assert.equal(acceptable.offers.length,1);let tooSlow=scenario(200000,53);assert.equal(tooSlow.visits.length,0);assert.equal(tooSlow.remaining26,10000);
console.log('PASS: visits require available need and plausible scholarship before travel is charged');
