'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const lines=fs.readFileSync('recruit-planning.js','utf8').split('\n'),pick=['const years=','function initialAid()','function ms(','function memberAid(','function buffer(','function recruit2027Aid(','function releasedBudget()','function yearBudget()','function reserved()','function aidFor(','function annualReserved(','function budgetFor('];
const roster=Array.from({length:30},(_,i)=>({id:'p'+i,name:'Swimmer '+i,discipline:'swimming',year:i===0?'5th Year':i===1?'Senior':'Junior'}));const data={schools:[{id:'demo',name:'Demo',roster,history:roster.map((a,i)=>({id:a.id,event:'100 Free',seconds:50+i,date:'2026-01-01',course:'SCY'})),recruits2027:[]}],schoolCosts:{Demo:{nonresident:100000}}},state={school:'demo',members:{},people:{},buffers:{}};
const localStorage={getItem:()=>null,setItem:()=>{}};const ctx=vm.createContext({window:{},localStorage,data,state});vm.runInContext(fs.readFileSync('coach-finance.js','utf8'),ctx);ctx.CoachFinance=ctx.window.CoachFinance;ctx.CoachEnergy={assistantCount:()=>2};vm.runInContext('const school=()=>data.schools.find(s=>s.id===state.school);\n'+lines.filter(l=>pick.some(k=>l.startsWith(k))&&!l.startsWith('function annualReserved(')).join('\n')+'\n'+fs.readFileSync('recruit-planning.js','utf8').slice(fs.readFileSync('recruit-planning.js','utf8').indexOf('function annualReserved('),fs.readFileSync('recruit-planning.js','utf8').indexOf('function budgetFor(')),ctx);
const init=vm.runInContext('initialAid()',ctx),sum=Object.values(init).reduce((a,b)=>a+b,0);assert(sum>1200000,'athlete estimates must not be truncated at $1.2m');assert.equal(init.p0,100000);assert.equal(vm.runInContext('aidFor(2026)',ctx),sum);assert.equal(vm.runInContext('aidFor(2027)',ctx),sum-200000);const withoutReturn=vm.runInContext('yearBudget()',ctx);state.members.demo.p1.retention='retain';assert.equal(vm.runInContext('yearBudget()',ctx),withoutReturn,'a 2026 senior returning in 2027 still departs before 2028');assert.equal(vm.runInContext('aidFor(2027)',ctx),sum-100000);assert.equal(vm.runInContext('aidFor(2028)',ctx),0);assert.equal(vm.runInContext('budgetFor(2026).spent',ctx),105000);console.log('PASS uncapped allocations, existing fifth year and retention budget');
data.schoolCosts.Demo.state='CA';data.schoolCosts.Demo.resident=60000;data.schools[0].recruits2027.push({name:'Local',ranking2027:10,locationState:'CA'},{name:'Other',ranking2027:10,locationState:'NY'});assert.equal(vm.runInContext('aidFor(2027)',ctx),sum-100000+160000);assert.equal(vm.runInContext('aidFor(2026)',ctx),sum);console.log('PASS 2027 home-state cost estimate');
ctx.Dynasty={state:()=>({commitments:{demo:{a:{entryYear:2028,aid:20000},b:{entryYear:2029,aid:30000}}}})};
state.people.demo={a:{committed:true,cost:40000,percent:50},b:{committed:true,cost:60000,percent:50},pending:{offered:true,entryYear:2029,cost:20000,percent:50}};
assert.equal(vm.runInContext('annualReserved(2028)',ctx),20000);
assert.equal(vm.runInContext('annualReserved(2029)',ctx),60000,'saved commitments and pending offers are charged once in their relevant years');
assert.equal(vm.runInContext('annualReserved(2032)',ctx),40000,'earlier class expires after four years');

state.date='2026-10-05';
ctx.window.SchoolOffice={budget:(_school,year,date)=>year===2026&&date>='2026-09-01'?2030000:2000000};
assert.equal(vm.runInContext('budgetFor(2026).budget',ctx),2030000,'the recruiting screen uses the agreement effective on the current date');
assert.equal(vm.runInContext('budgetFor(2027).budget',ctx),2000000);

const f=ctx.CoachFinance;
const pending={offered:true,entryYear:2028,cost:83286,percent:25};
const newOffer={offered:true,entryYear:2029,cost:60000,percent:50};
const signedLegacy={committed:true,entryYear:2028,cost:80000,percent:50};
const oldState={date:'2026-06-15',people:{demo:{pending,newOffer,signedLegacy}}};
assert.equal(f.scholarshipReserve('demo',2028,oldState,{date:'2027-06-14'}),60821.5);
assert.equal(f.scholarshipReserve('demo',2028,oldState,{date:'2027-06-15'}),40000);
assert.equal(f.scholarshipReserve('demo',2029,oldState,{date:'2027-06-21'}),70000);
assert.equal(f.scholarshipReserve('demo',2029,oldState,{date:'2028-06-19'}),40000);
assert.equal(f.scholarshipReserve('demo',2028,oldState,{date:'2026-09-14',commitments:{demo:{pending:{entryYear:2028,aid:30000}}}}),70000);
const [local,hometownOnly,wrongState,sourceless]=roster;
local.tuitionResidency={status:'verified-resident',state:'CA',source:'https://example.edu/tuition/confirmed'};
hometownOnly.tuitionResidency={status:'hometown-only',hometown:'Berkeley, CA',hometownState:'CA',source:'https://example.edu/roster'};
wrongState.tuitionResidency={status:'verified-resident',state:'AZ',source:'https://example.edu/tuition/confirmed'};
sourceless.tuitionResidency={status:'verified-resident',state:'CA'};
for(const a of [local,hometownOnly,wrongState,sourceless]){
 const e=f.rosterAid(data.schools[0],data.schoolCosts.Demo)[a.id];
 assert.equal(e.fraction,init[a.id]/100000,'retain the opening scholarship percentage');
 assert.equal(e.amount,(a===local?60000:100000)*e.fraction);
}
const estimate=f.rosterAid(data.schools[0],data.schoolCosts.Demo)[local.id];
assert.equal(f.rosterAidAmount(estimate,{aid:estimate.legacyAmount}),estimate.amount);
assert.equal(f.rosterAidAmount(estimate,{aid:estimate.legacyAmount,aidSource:'manual'}),estimate.legacyAmount);
assert.equal(f.rosterAidAmount(estimate,{aid:12345}),12345);
