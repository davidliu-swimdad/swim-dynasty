'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const ctx=vm.createContext({window:{},localStorage,Date,URLSearchParams});
for(const file of ['staff-team.js','coach-energy.js','recruit-season-ai.js','dynasty-state.js']){vm.runInContext(fs.readFileSync(file,'utf8'),ctx);Object.assign(ctx,ctx.window)}
const {Dynasty:d,RecruitSeasonAI:ai}=ctx.window;
d.register({id:'virginia',roster:[{id:'senior',name:'Senior',year:'Senior',discipline:'swimming'},{id:'junior',name:'Junior',year:'Junior',discipline:'swimming'},{id:'freshman',name:'Freshman',year:'Freshman',discipline:'swimming'}],history:[{id:'senior',event:'100 Free',seconds:48,date:'2026-01-01'},{id:'junior',event:'100 Free',seconds:49,date:'2026-01-01'},{id:'freshman',event:'100 Free',seconds:56,date:'2026-01-01'}]});
const data={schools:[{id:'virginia',name:'Virginia'}],schoolCosts:{Virginia:{nonresident:70000}},people:[{id:'one',name:'Real person',ranking2028:1,marks:[{event:'100 Free',date:'2026-01-01',seconds:50,course:'SCY'}]}]};
const base={virginia:{remaining26:200000,remaining27:300000,years:{2028:300000,2029:400000,2030:400000,2031:400000},pool:100000,gaps:{'100 Free':[51]},capacity:100}};
let payroll=140000;ctx.window.AssistantTeam.annualPayroll=()=>payroll;ctx.window.SchoolOffice={budget:()=>2000000,headAt:()=>null};
d.configureRecruitAI(ai.init(data,base,{seed:17,player:'virginia'}));payroll=70000;
while(d.state().date<'2027-06-14')assert(d.advance().ok);
const rollover=JSON.parse(storage.get(d.key));
const previous=rollover.recruitAI.teams.virginia;
for(const y of Object.keys(previous.years))previous.years[y]-=12500;
previous.offers.push({person:'one',amount:12500,status:'pending'});
storage.set(d.key,JSON.stringify(rollover));
while(d.state().date<'2027-06-28')assert(d.advance().ok);
const world=d.state();assert.equal(world.recruitAI.entryYear,2029);assert.equal(world.recruitAI.people[0].synthetic,true);assert.equal(world.recruitAI.people[0].name.includes('Real person'),false);assert.equal(world.recruitAI.archive[0].entryYear,2028);assert.equal(world.recruitAI.archive[0].teams.virginia.offers[0].status,'expired');assert(world.recruitAI.teams.virginia.gaps['100 Free'].length>0);assert.equal(world.recruitAI.teams.virginia.years[2029],470000,'rollover reflects the reduction in assistant pay exactly once');
assert.equal(world.recruitAI.teams.virginia.remaining26,370000);
ctx.window.SchoolOffice.budget=(_id,y)=>y===2027?2025000:2000000;
assert(d.advance().ok);
assert.equal(d.state().recruitAI.teams.virginia.remaining26,395000);
assert(d.advance().ok);
assert.equal(d.state().recruitAI.teams.virginia.remaining26,395000,'signed budget is posted once');
const before=JSON.stringify(world.recruitAI.people);storage.set(d.key,storage.get(d.key));assert.equal(JSON.stringify(d.state().recruitAI.people),before,'cohort survives save and reload');
while(d.state().date<'2028-06-19')assert(d.advance().ok);assert.equal(d.state().recruitAI.teams.virginia.years[2030],470000,'the payroll adjustment is not applied twice in later rollovers');
console.log('PASS 2029 simulated class, roster gaps, budget rollover and unified-save reload');
const later=world.recruitAI.people[0];assert.equal(later.entryYear,2029);assert.equal(later.marks[0].kind,'simulated');assert.equal(later.marks[0].date,'2027-06-01');
const hypothetical={...world,commitments:{virginia:{[later.id]:{id:'recruit-'+later.id,personId:later.id,name:later.name,entryYear:2029,entryDate:'2029-09-01',committedOn:'2027-10-01',marks:later.marks}}}};
ctx.window.SchoolOffice={};
const depth=d.futureDepth(hypothetical,'virginia','2027-11-01',2029,{});assert(Number.isFinite(depth.continuity));


// A pre-fix archive retained a pending offer in both the archive and current budget.
const legacy=JSON.parse(storage.get(d.key));
legacy.recruitAI.archive[0].teams.virginia.offers[0].status='pending';
for(const y of Object.keys(legacy.recruitAI.teams.virginia.years))legacy.recruitAI.teams.virginia.years[y]-=12500;
storage.set(d.key,JSON.stringify(legacy));
assert.equal(d.state().recruitAI.teams.virginia.years[2030],470000);
assert.equal(d.state().recruitAI.teams.virginia.years[2030],470000,'second read does not refund twice');
ctx.window.SchoolOffice={budget:()=>2000000,headAt:()=>null};
assert(d.advance().ok);
assert.equal(d.state().recruitAI.archive[0].teams.virginia.offers[0].status,'expired');
assert.equal(d.state().recruitAI.teams.virginia.years[2030],470000);
