'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');const mem=new Map(),localStorage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)},ctx=vm.createContext({window:{},localStorage,Date,CoachEnergy:{spend:()=>true}});for(const f of ['coach-energy.js','recruit-season-ai.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);const {Dynasty:d,RecruitSeasonAI:ai}=ctx.window;
const ids=['alabama','cal','florida','georgia','indiana','louisville','michigan','minnesota','nc-state','ohio-state','stanford','tennessee','texas','usc','virginia','wisconsin'];let schools=ids.map(id=>({id,name:id==='virginia'?'Virginia':id==='stanford'?'Stanford':id})),people=Array.from({length:120},(_,i)=>({id:'p'+i,name:'P'+i,ranking2028:i+1,marks:[{event:'100 Free',seconds:48+i/100,date:'2026-01-01',course:'SCY'}]})),base=Object.fromEntries(ids.map(id=>[id,{remaining26:100000,remaining27:id==='cal'?-1:100000,years:{2028:500000,2029:500000,2030:500000,2031:500000},pool:500000,gaps:{'100 Free':[55,55,55,55]},capacity:190}]));let start=ai.init({schools,people,schoolCosts:{}},base,{seed:12,player:'stanford'});d.configureRecruitAI(start);assert.throws(()=>d.configureRecruitAI(start));while(d.state().date<'2026-11-30')d.advance();let state=d.state();assert(state.recruitAI.processed.length>0);assert.equal(state.recruitAI.teams.stanford.visits.length,0);let all=Object.values(state.commitments||{}).flatMap(t=>Object.keys(t));assert.equal(all.length,new Set(all).size);assert(all.length>0);assert(state.recruitAI.teams.cal.offers.every(o=>o.percent===0));let visits={};for(const t of Object.values(state.recruitAI.teams))for(const v of t.visits){visits[v.person]??=[];visits[v.person].push(v.date)}for(const v of Object.values(visits)){assert(v.length<=5);assert.equal(v.length,new Set(v).size)}let restored=JSON.parse(mem.get('swim-dynasty-unified-v1'));assert.deepEqual(restored.recruitAI.processed,state.recruitAI.processed);while(d.state().date<'2028-09-11')d.advance();assert(Object.values(d.state().schools).some(t=>Object.keys(t.athletes||{}).some(a=>a.startsWith('recruit-'))));console.log('PASS: weekly opponent recruiting, save, budget and enrollment');
const one={schools:[{id:'stanford',name:'Stanford'},{id:'cal',name:'California'}],people:[{id:'prospect',name:'Prospect',ranking2028:1,marks:[{event:'100 Free',seconds:48,date:'2026-01-01',course:'SCY'}]}],schoolCosts:{Stanford:{nonresident:70000},California:{nonresident:70000}}};let b=Object.fromEntries(one.schools.map(s=>[s.id,{remaining26:50000,remaining27:100000,years:{2028:200000,2029:200000,2030:200000,2031:200000},pool:200000,gaps:{'100 Free':[55]},capacity:190}]));let world={recruitAI:ai.init(one,b,{seed:4,player:'stanford'}),commitments:{},recruitVisits:{prospect:[{school:'stanford',date:'2026-09-05'}]}};world.recruitAI.contacts.prospect=[{school:'cal',date:'2026-09-12'},{school:'other',date:'2026-09-19'}];world.recruitAI.teams.cal.offers.push({person:'prospect',date:'2026-09-12',cost:70000,amount:0,percent:0,status:'pending'});let ps={people:{stanford:{prospect:{offered:true,cost:70000,percent:100,visit:'2026-09-05'}}}};ai.step(world,'2026-09-21',ps);assert.equal(world.commitments.stanford.prospect.aid,70000);assert.equal(ps.people.stanford.prospect.committed,true);assert.equal(world.recruitAI.teams.cal.offers[0].status,'released');console.log('PASS: player offer competes and opponent reservation is released');
const contradictory={schools:[{id:'cal',name:'California'}],people:[{id:'mixed',name:'Mixed',ranking2028:70,marks:[{event:'100 Free',seconds:40,date:'2026-01-01',course:'SCY',kind:'converted'},{event:'100 Free',seconds:55,date:'2026-01-02',course:'SCY'}]}],schoolCosts:{}};let bb={cal:{remaining26:50000,remaining27:100000,years:{2028:200000,2029:200000,2030:200000,2031:200000},pool:200000,gaps:{'100 Free':[50]},capacity:190}},ww={recruitAI:ai.init(contradictory,bb,{seed:4}),commitments:{}};for(const date of ['2026-06-15','2026-06-22','2026-08-31'])ai.step(ww,date);assert.equal(ww.recruitAI.teams.cal.offers.length,0,'converted result must not replace available actual SCY time');console.log('PASS: actual SCY takes precedence over converted marks');
let w2={recruitAI:ai.init(one,b,{seed:4,player:'stanford'}),commitments:{}};let team=w2.recruitAI.teams.cal;team.pool-=10000;team.years[2028]-=10000;team.offers.push({person:'prospect',amount:10000,status:'pending'});ai.playerCommitted(w2,'prospect');assert.equal(team.offers[0].status,'released');assert.equal(team.pool,200000);assert.equal(team.years[2028],200000);console.log('PASS: player commitment immediately releases opposing reservations');
const protect={schools:[{id:'cal',name:'California'}],people:[{id:'a',name:'A',ranking2028:1,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]},{id:'b',name:'B',ranking2028:2,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]},{id:'unknown',name:'Unknown',ranking2028:3,marks:[]}],schoolCosts:{}};let pb={cal:{remaining26:50000,remaining27:100000,years:{2028:200000,2029:200000,2030:200000,2031:200000},pool:200000,gaps:{'100 Free':[55]},capacity:190}},pw={recruitAI:ai.init(protect,pb,{seed:9}),commitments:{}};for(const date of ['2026-06-15','2026-06-22','2026-08-31'])ai.step(pw,date);let pt=pw.recruitAI.teams.cal;assert.equal(pt.offers.length,1,'one available need permits one pending offer');assert.equal(pt.offers[0].reserved.length,1);assert(!pt.visits.some(v=>v.person==='unknown'),'missing marks are not treated as a zero scholarship prospect');console.log('PASS: outstanding offers reserve needs; unknown performance is not invented');
// A prospect with a pending offer can wait for an interested school; without
// that opportunity the normal decision proceeds. The same seed is used in both.
const waitData={schools:[{id:'a',name:'California'},{id:'b',name:'Minnesota'}],people:[{id:'wait',name:'Wait',ranking2028:1,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]}],schoolCosts:{}};
const waitBase=Object.fromEntries(waitData.schools.map(s=>[s.id,{remaining26:2000,remaining27:1000,years:{2028:100000,2029:100000,2030:100000,2031:100000},pool:100000,gaps:{'100 Free':[55]},capacity:190}]));
function waitingWorld(future,seed){let w={recruitAI:ai.init(waitData,waitBase,{seed}),commitments:{},recruitVisits:{wait:[{school:'player',date:'2026-10-03'}]}};let a=w.recruitAI.teams.a,b=w.recruitAI.teams.b;a.visits=Array.from({length:12},(_,i)=>({person:'other'+i,date:'2026-09-05'}));a.offers.push({person:'wait',cost:70000,amount:70000,percent:100,status:'pending',reserved:[{event:'100 Free',threshold:55}]});a.pool-=70000;for(const y of [2028,2029,2030,2031])a.years[y]-=70000;w.recruitAI.contacts.wait=[{school:'a',date:'2026-09-05'},{school:'other',date:'2026-09-12'}];b.calls.wait=future?2:0;ai.step(w,'2026-09-21');return w}
assert(Array.from({length:40},(_,i)=>i+1).some(seed=>!waitingWorld(true,seed).recruitAI.decisions.wait&&waitingWorld(false,seed).recruitAI.decisions.wait),'a future opportunity can delay a decision');
assert(Array.from({length:40},(_,i)=>i+1).some(seed=>waitingWorld(true,seed).recruitAI.decisions.wait),'early commitment remains possible');
console.log('PASS: future visits can delay decisions without preventing early commitment');
let stanfordWorld={recruitAI:ai.init({schools:[{id:'stanford',name:'Stanford'}],people,schoolCosts:{}},{stanford:base.stanford},{seed:123}),commitments:{}};for(const day of ['2026-06-15','2026-06-22','2026-08-31','2026-09-07','2026-09-14'])ai.step(stanfordWorld,day);assert(stanfordWorld.recruitAI.teams.stanford.visits.length>0);assert(stanfordWorld.recruitAI.teams.stanford.visits.every(v=>v.date>='2026-09-19'));console.log('PASS: Stanford visits start after its opening date');
const ranked={schools:[{id:'uva',name:'Virginia'},{id:'texas',name:'Texas'}],people:[{id:'equal',name:'Equal',ranking2028:10,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]}],schoolCosts:{}};const rankedBase=Object.fromEntries(ranked.schools.map(s=>[s.id,{remaining26:2000,remaining27:1000,years:{2028:100000,2029:100000,2030:100000,2031:100000},pool:100000,gaps:{'100 Free':[55]},capacity:190}]));let counts={uva:0,texas:0};for(let i=1;i<=500;i++){let w={recruitAI:ai.init(ranked,rankedBase,{seed:i*1234567}),commitments:{}};for(const t of Object.values(w.recruitAI.teams)){t.visits=Array.from({length:20},()=>({person:'other',date:'2026-09-05'}));t.offers=[{person:'equal',cost:70000,amount:70000,percent:100,status:'pending',reserved:[{event:'100 Free',threshold:55}]}]}w.recruitAI.contacts.equal=[{school:'uva',date:'2026-09-05'},{school:'texas',date:'2026-09-12'}];ai.step(w,'2026-09-21');counts[w.recruitAI.decisions.equal]++}assert(counts.uva>counts.texas&&counts.texas>0,'rank matters for equal offers while a nearby rival can still win');console.log('PASS: equal scholarship favors school rank with some variation',counts);
// Schools have no season-wide visit quota. Weekly work capacity, available
// needs and candidate schedules still constrain visits.
const uncappedPeople=Array.from({length:45},(_,i)=>({id:'u'+i,name:'U'+i,ranking2028:i+51,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]}));
let ub={cal:{remaining26:100000,remaining27:100000,years:{2028:10000000,2029:10000000,2030:10000000,2031:10000000},pool:10000000,gaps:{'100 Free':Array(60).fill(55)},capacity:70}};
let uw={recruitAI:ai.init({schools:[{id:'cal',name:'California'}],people:uncappedPeople,schoolCosts:{}},ub,{seed:123}),commitments:{}};
for(const p of uncappedPeople)uw.recruitAI.teams.cal.calls[p.id]=2;
for(let date=new Date('2026-08-31T12:00:00Z');date.toISOString().slice(0,10)<='2026-11-30';date.setUTCDate(date.getUTCDate()+7))ai.step(uw,date.toISOString().slice(0,10));
const visitRows=uw.recruitAI.teams.cal.visits;assert(visitRows.length>20,'school visits are not capped at 12 or 20');const coachTime=ctx.window.CoachEnergy,t=uw.recruitAI.teams.cal;assert.equal(t.remaining26,100000-visitRows.length*1500,'each recruit still incurs travel cost');
for(const date of new Set(visitRows.map(v=>v.date))){
 const ledger=t.workWeeks[coachTime.week(date)],count=visitRows.filter(v=>v.date===date).length;
 assert.equal(ledger.visits,1);
 for(const c of coachTime.breakdown(t.coaches,ledger.work,coachTime.visitHours)){
  assert.equal(c.hosting,8);
  assert(c.used+c.hosting<=c.capacity,'hosting must fit every coach, not only the team total');
 }
}
console.log('PASS: schools can host over 20 visits within weekly coaching capacity',visitRows.length);
// Performance cache is scoped to a single step: a mark edited between weeks
// must immediately affect later visit eligibility.
const editedData={schools:[{id:'cal',name:'California'}],people:[{id:'edit',name:'Edit',ranking2028:1,marks:[{event:'100 Free',seconds:70,date:'2026-01-01',course:'SCY'}]}],schoolCosts:{}};
const editedBase={cal:{remaining26:100000,remaining27:100000,years:{2028:200000,2029:200000,2030:200000,2031:200000},pool:200000,gaps:{'100 Free':[55]},capacity:190}};
const editedWorld={recruitAI:ai.init(editedData,editedBase,{seed:12}),commitments:{}};
ai.step(editedWorld,'2026-06-15');
editedWorld.recruitAI.people[0].marks[0].seconds=49;
editedWorld.recruitAI.teams.cal.calls.edit=2;
ai.step(editedWorld,'2026-08-31');
assert(editedWorld.recruitAI.teams.cal.visits.some(v=>v.person==='edit'),'edited marks must be recalculated in the next week');
console.log('PASS: weekly mark cache respects edits between weeks');
const leadData={schools:[{id:'cal',name:'California'}],people:[{id:'lead',name:'Lead',ranking2028:1,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY',relay:true,relayLeadOff:true},{event:'100 Free',seconds:48,date:'2026-01-01',course:'SCY',relay:true}]}],schoolCosts:{}};
const lead=ai.init(leadData,pb,{seed:1});assert.equal(lead.people[0].marks.length,1);assert.equal(lead.people[0].marks[0].seconds,49);assert.equal(lead.people[0].marks[0].relayLeadOff,true);
d.commit('cal',leadData.people[0],{cost:70000,percent:50},'2026-11-30');const savedLead=d.state().commitments.cal.lead.marks;assert.equal(savedLead.length,1);assert.equal(savedLead[0].relay,true);assert.equal(savedLead[0].relayLeadOff,true);
console.log('PASS: verified relay lead-off remains usable and retains its marker');
const converted={id:'converted-distance',name:'Converted',profile:'https://swimcloud.com/swimmer/123/',datahubProfile:'https://data.usaswimming.org/search/athlete/123/best-times',marks:[{event:'500 Free',seconds:285,date:'2026-03-01',course:'SCY',kind:'converted',sourceEvent:'400 Free',sourceCourse:'LCM',sourceSeconds:256.3,conversionFactor:1.112,conversionMethod:'NAIA women long course',conversionSource:'https://example.org/rules'}]};
d.commit('cal',converted,{cost:70000,percent:50},'2026-11-30');const savedAthlete=d.state().commitments.cal[converted.id],savedConversion=savedAthlete.marks[0];assert.equal(savedConversion.sourceEvent,'400 Free');assert.equal(savedConversion.sourceCourse,'LCM');assert.equal(savedConversion.conversionSource,'https://example.org/rules');assert.equal(savedAthlete.profile,converted.profile);assert.equal(savedAthlete.datahubProfile,converted.datahubProfile);
const expenseData={schools:[{id:'cal',name:'California'}],people:[{id:'expense',name:'Expense',ranking2028:1,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]}],schoolCosts:{}};
const expenseBase={cal:{remaining26:1499,remaining27:100000,years:{2028:200000,2029:200000,2030:200000,2031:200000},pool:200000,gaps:{'100 Free':[55]},capacity:190}};
const ew={recruitAI:ai.init(expenseData,expenseBase,{seed:1}),commitments:{}};ew.recruitAI.teams.cal.calls.expense=2;ai.step(ew,'2026-08-31');assert.equal(ew.recruitAI.teams.cal.visits.length,0);ew.recruitAI.teams.cal.remaining26=1500;ai.step(ew,'2026-09-21');assert.equal(ew.recruitAI.teams.cal.visits[0].cost,1500);assert.equal(ew.recruitAI.teams.cal.remaining26,0);console.log('PASS: visit is charged once and blocked when budget is insufficient');
const real=[{id:'real',name:'Real athlete',profile:'https://example.com/private',ranking2028:1,locationState:'CA',marks:[{event:'100 Free',date:'2026-01-01',seconds:50,course:'SCY'}]}];
const simulated=ai.generateClass(real,2029,19),again=ai.generateClass(real,2029,19);
assert.deepEqual(JSON.parse(JSON.stringify(simulated)),JSON.parse(JSON.stringify(again)));
assert.equal(simulated[0].entryYear,2029);assert.equal(simulated[0].synthetic,true);
assert.notEqual(simulated[0].name,'Real athlete');assert.equal(simulated[0].profile,undefined);assert.equal(simulated[0].marks[0].kind,'simulated');

// A confirmed player visit leaves time to make an offer before an unsolicited outside decision.
const outsidePeople=Array.from({length:100},(_,i)=>({id:'visit'+i,ranking2028:201+i}));
function outsideRun(visit){
 const run={recruitAI:ai.init({schools:[],people:outsidePeople},{},{seed:11,player:'virginia'})};
 const player={people:{virginia:Object.fromEntries(outsidePeople.map(p=>[p.id,{visit}]))}};
 ai.step(run,'2026-09-14',player);
 return Object.keys(run.recruitAI.decisions).length;
}
assert(outsideRun(undefined)>0);
assert.equal(outsideRun('2026-09-19'),0);
assert.equal(outsideRun('2026-09-12'),0);
assert.equal(outsideRun('2026-09-05'),outsideRun(undefined));
assert(outsideRun('2026-11-28')>0&&outsideRun('2026-11-28')<outsideRun(undefined));

// An interested Stanford's second group weekend (October 10 in 2026)
// must stay eligible after the early-October weekend for other schools.
const lateGroupProspect={id:'late-group',name:'Late group test',ranking2028:11,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]};
function lateGroupWorld(seed){
 const w={recruitAI:ai.init({schools,people:[lateGroupProspect],schoolCosts:{}},base,{seed,player:'virginia'}),commitments:{}};
 w.recruitAI.contacts['late-group']=[{school:'texas',date:'2026-09-05'},{school:'michigan',date:'2026-09-12'}];
 w.recruitAI.teams.texas.offers=[{person:'late-group',date:'2026-09-05',cost:70000,amount:70000,percent:100,status:'pending',reserved:[{event:'100 Free',threshold:55}]}];
 w.recruitAI.teams.stanford.calls['late-group']=2;
 w.recruitVisits={'late-group':[{school:'stanford',date:'2026-10-10'}]};
 return w;
}
for(const date of ['2026-10-05','2026-10-10']){
 for(let seed=1;seed<=64;seed++){
  const x=lateGroupWorld(seed*1234567);
  assert.equal(ai.tryDecision(x,x.recruitAI,'late-group',date),null,'hold through Stanford’s final group date');
 }
}
assert(Array.from({length:64},(_,i)=>{
 const x=lateGroupWorld((i+1)*1234567);
 return ai.tryDecision(x,x.recruitAI,'late-group','2026-10-11');
}).some(Boolean),'allow normal comparisons after the warranted group wait');

// A school cannot block a decision when the promised visit is unaffordable.
const noTravel=lateGroupWorld(1234567);
noTravel.recruitAI.teams.stanford.remaining26=0;
assert(ai.tryDecision(noTravel,noTravel.recruitAI,'late-group','2026-10-05'));
const expiring=lateGroupWorld(1234567);
const expiringPlayer={people:{virginia:{'late-group':{
 offered:true,cost:70000,percent:100,visit:'2026-09-19',deadline:'2026-10-06'
}}}};
assert(ai.tryDecision(expiring,expiring.recruitAI,'late-group','2026-10-05',expiringPlayer));

// A 16-school group visit can go ahead while its scholarship is unavailable.
const negotiated={recruitAI:ai.init({schools,people:[lateGroupProspect],schoolCosts:{}},base,{seed:42}),commitments:{}};
for(const t of Object.values(negotiated.recruitAI.teams)){
 t.calls['late-group']=2;
 t.pool=0;
}
for(const date of ['2026-08-31','2026-09-07','2026-09-14','2026-09-21','2026-09-28','2026-10-05','2026-10-12','2026-10-19','2026-10-26'])ai.step(negotiated,date);
const teams=Object.values(negotiated.recruitAI.teams);
assert(teams.every(t=>t.groupDates.length===2&&t.groupDates[0]<t.groupDates[1]));
const groupVisits=teams.flatMap(t=>t.visits.filter(v=>v.person==='late-group'&&v.session==='group'));
assert(groupVisits.length>0);
assert.equal(new Set(groupVisits.map(v=>v.date)).size,groupVisits.length);
assert(teams.every(t=>!t.offers.length));
