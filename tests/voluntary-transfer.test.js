'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test');

function setup(seed,modeled=false){
 const data=new Map(), c={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
 c.window=c;vm.createContext(c);
 for(const file of ['coach-energy','coach-finance','school-office','dynasty-state'])
  vm.runInContext(fs.readFileSync(file+'.js','utf8'),c);
 const {Dynasty:D,CoachEnergy:E}=c,team='virginia',date='2029-04-02';
 data.set(D.key,JSON.stringify({version:1,date,activeSchool:team,retentionSeed:seed,schools:{
  virginia:{trained:[],rested:[],athletes:{p:{id:'p',name:'Test swimmer',openingYear:'Fr.',history:[],loyalty:70,
   ...(modeled?{entryDate:'2028-09-01'}:{})}}},michigan:{trained:[],rested:[],athletes:{}}
 },...(modeled?{commitments:{virginia:{p:{id:'p',name:'Test swimmer',entryYear:2028,
  entryDate:'2028-09-01',committedOn:'2027-11-15',aid:40000,loyalty:70}}}}:{})}));
 E.selectTeam(team,[]);
 return {...c,D,E,team,date};
}

test('declining preserves aid and a second request costs credit without another roll',()=>{
 let found=false;
 for(let seed=1;seed<=100;seed++){
  const {D,E,team,date,SchoolOffice}=setup(seed);
  const hours=E.remaining(date);
  if(D.discussRole(team,'p',date,'departure',{},40000)!=='declined')continue;
  assert.equal(E.remaining(date),hours-2);
  assert.throws(()=>D.discussRole(team,'p',date,'departure',{},40000));
  const next='2029-04-09';D.syncDate(next);
  assert.equal(D.discussRole(team,'p',next,'departure',{},40000),'declined');
  assert.equal(SchoolOffice.trust(team,next,D.state()).coachScore,95);
  D.syncDate('2029-07-09');assert(D.advance().ok);
  assert.equal(D.state().transferPortal?.[team+':p:2029'],undefined);
  assert.equal(D.state().schools[team].athletes.p.departedOn,undefined);
  found=true;break;
 }
 assert(found);
});

for(const modeled of [false,true])test('aid and roster stay reserved through portal opening for '+(modeled?'a signed recruit':'an opening swimmer'),()=>{
 let found=false;
 for(let seed=1;seed<=100;seed++){
  const {D,E,team,date,CoachFinance:F}=setup(seed,modeled);
  assert.equal(D.discussRole(team,'p',date,'role'),'discussed');
  const next='2029-04-09';D.syncDate(next);
  if(D.discussRole(team,'p',next,'departure',{},40000)!=='accepted')continue;
  const aid=()=>F.summary(team,'2029-07-16',E.assistantCount(),modeled?0:40000,
   F.scholarshipReserve(team,2029,{},D.state())).remaining;
  const before=aid(),key=team+':p:2029';
  assert.equal(D.state().transferPortal?.[key],undefined);
  D.syncDate('2029-07-09');assert(D.advance().ok);
  assert(D.state().transferPortal[key]);
  assert.equal(D.state().schools[team].athletes.p.departedOn,undefined);
  assert.equal(aid(),before);
  D.syncDate('2029-08-27');assert(D.advance().ok);
  assert.equal(D.state().transferPortal[key].to,'outside');
  assert.equal(D.state().schools[team].athletes.p.departedOn,'2029-09-01');
  assert.equal(aid(),before+40000);
  found=true;break;
 }
 assert(found);
});

test('a missed major lineup promise costs its coach seven trust points',()=>{
 const {D,team,date,SchoolOffice}=setup(1,true);
 D.relationshipAction(team,'p',date,'promise',{});
 for(let i=0;i<2;i++)D.recordMajorLineup(team,'ncaa','2029-04-09',['p'],[]);
 assert.equal(SchoolOffice.trust(team,'2029-04-09',D.state()).coachScore,93);
});

test('a prepared backup can use the original award only after a confirmed departure',()=>{
 let witnessed=false;
 const outgoing='virginia:p:2029', incoming='available-transfer';
 for(let seed=1;seed<=200&&!witnessed;seed++){
  const {D,E,team,date,CoachFinance:F,localStorage,window}=setup(seed,true);
  if(D.discussRole(team,'p',date,'departure')!=='accepted')continue;
  D.syncDate('2029-07-09');
  const x=D.state();
  x.externalTransferYear=2029;
  x.recruitAI={entryYear:2031,player:'michigan',teams:{[team]:{
   id:team,remaining26:0,remaining27:0,years:{2031:0},cost:{nonresident:40000},gaps:{'100 Free':[52]}
  }}};
  window.RecruitSeasonAI={step(){}};
  localStorage.setItem(D.key,JSON.stringify(x));
  assert(D.advance().ok);
  const open=D.state(), school=()=>D.state().recruitAI.teams[team];
  assert(open.transferPortal[outgoing]);
  assert.equal(school().remaining26,0);
  open.transferPortal[outgoing].offers={
   [team]:{accepted:false},
   michigan:{amount:70000,fullCost:70000,date:open.date,opportunity:1}
  };
  open.transferPortal[incoming]={
   from:'outside',openedOn:open.date,entryYear:2028,personId:'replacement',athleteId:'replacement',offers:{},
   source:{id:'replacement',name:'Replacement',entryYear:2028,entryDate:'2028-09-01',
    marks:[{event:'100 Free',date:'2029-06-01',seconds:49.9}]}
  };
  const primary='unavailable-first-choice';
  open.transferPortal[primary]={...open.transferPortal[incoming],athleteId:'primary',personId:'primary',
   source:{...open.transferPortal[incoming].source,id:'primary'},offers:{}};
  localStorage.setItem(D.key,JSON.stringify(open));
  const hours=E.remaining(open.date);
  D.prepareTransfer(team,outgoing,primary,'primary',open.date);
  D.prepareTransfer(team,outgoing,incoming,'backup',open.date);
  assert.equal(E.remaining(open.date),hours-4);
  assert.equal(school().remaining26,0);
  assert.deepEqual(Object.keys(D.state().transferPortal[incoming].offers),[]);
  assert.throws(()=>D.offerTransfer(incoming,team,open.date,0,40000,0),/unavailable/);
  assert.throws(()=>D.prepareTransfer(team,outgoing,incoming,'backup',open.date),/unavailable/);
  const market=D.state();
  Object.assign(market.transferPortal[primary],{closed:true,to:'minnesota'});
  localStorage.setItem(D.key,JSON.stringify(market));
  assert(D.advance().ok);
  const pending=D.state();
  assert.equal(pending.transferPortal[outgoing].to,undefined);
  assert.equal(pending.transferPortal[incoming].offers[team],undefined);
  assert.equal(pending.schools[team].athletes.p.departedOn,undefined);
  assert.equal(F.scholarshipReserve(team,2029,{},pending),40000);
  assert(D.advance().ok);
  const decision=D.state();
  if(decision.transferPortal[outgoing].to!=='michigan'||!decision.transferPortal[incoming].offers[team])continue;
  assert.equal(decision.transferPortal[incoming].offers[team].amount,40000);
  assert.equal(decision.transferPortal[incoming].offers[team].date,decision.date);
  assert.equal(school().remaining26,0);
  assert.equal(F.scholarshipReserve(team,2029,{},decision),40000);
  while(D.state().date<'2029-09-10')assert(D.advance().ok);
  const fall=D.state();
  if(fall.transferPortal[incoming].to!==team)continue;
  assert(fall.schools[team].athletes.replacement);
  assert.equal(fall.schools[team].athletes.p.departedOn,'2029-09-01');
  witnessed=true;
 }
 assert(witnessed);
});

test('a wait request holds no aid and can delay a comparison only once, even with another offer available',()=>{
 const seen=new Set();
 for(let seed=1;seed<=300&&seen.size<4;seed++){
  const {D,E,team,CoachFinance:F,localStorage}=setup(seed,true);
  D.syncDate('2029-07-16');
  const x=D.state(), key='outside-option',outgoing=team+':p:2029';
  x.schools[team].roleDiscussions={p:{2029:{answer:'accepted'}}};
  x.schools[team].transferPlans={[outgoing]:{primary:key}};
  x.transferPortal={[key]:{
   from:'outside',openedOn:'2029-07-09',entryYear:2028,athleteId:'incoming',personId:'incoming',
   source:{id:'incoming',entryYear:2028,entryDate:'2028-09-01',marks:[{event:'100 Free',date:'2029-06-01',seconds:49}]},
   offers:{michigan:{amount:70000,fullCost:70000,date:'2029-07-09',opportunity:1}}
  }};
  localStorage.setItem(D.key,JSON.stringify(x));
  const before=E.remaining(x.date),willing=D.requestTransferWait(team,key,x.date);
  assert.equal(E.remaining(x.date),before-1);
  assert.throws(()=>D.requestTransferWait(team,key,x.date),/unavailable/);
  assert.equal(F.scholarshipReserve(team,2029,{},D.state()),40000);
  assert.equal(D.state().transferPortal[key].offers[team],undefined);
  assert(D.advance().ok);
  const initial=D.state().transferPortal[key];
  if(initial.waitUntil){
   assert.equal(willing,true);
   assert.equal(initial.waitUntil,'2029-07-30');
   assert.equal(initial.to,undefined);
   const snapshot=D.state();
   assert(D.advance().ok);
   assert.equal(D.state().transferPortal[key].to,'michigan');
   seen.add('waited');
   snapshot.transferPortal[outgoing]={from:team,openedOn:'2029-07-16',entryYear:2028,
    athleteId:'p',personId:'p',closed:true,to:'minnesota',offers:{}};
   localStorage.setItem(D.key,JSON.stringify(snapshot));
   D.offerTransfer(key,team,snapshot.date,70000,70000,70000);
   assert(D.advance().ok);
   const decided=D.state().transferPortal[key];
   assert.equal(decided.waitUntil,'2029-07-30');
   if(decided.to===team)seen.add('accepted a later offer');
  }else if(initial.to==='michigan'){
   seen.add(willing?'accepted immediately despite willingness':'declined');
  }
 }
 assert.deepEqual([...seen].sort(),['accepted a later offer','accepted immediately despite willingness','declined','waited']);
});

for(const manual of [false,true])test('same-week comparison waits for a confirmed departure and '+(manual?'a player quote opportunity':'the prepared opponent quote'),()=>{
 const {D,team,CoachFinance:F,localStorage,window}=setup(11,true);
 const key='incoming',outgoing=team+':p:2029',closed='already-closed';
 D.syncDate('2029-07-23');
 const x=D.state();
 x.schools[team].roleDiscussions={p:{2029:{answer:'accepted'}}};
 x.schools[team].transferPlans={[outgoing]:{primary:key,backup:closed}};
 x.externalTransferYear=2029;
 x.recruitAI={entryYear:2031,player:manual?team:'michigan',teams:{[team]:{
  id:team,remaining26:0,remaining27:0,years:{2031:0},cost:{nonresident:40000},gaps:{'100 Free':[52]}
 }}};
 window.RecruitSeasonAI={step(){}};
 const offer=(amount,fullCost)=>({amount,fullCost,opportunity:.8,date:'2029-07-16'});
 const inbound={from:'outside',athleteId:'replacement',personId:'replacement',entryYear:2028,openedOn:'2029-07-16',
  source:{id:'replacement',name:'Replacement',entryYear:2028,entryDate:'2028-09-01',
   marks:[{event:'100 Free',seconds:50,date:'2029-06-01'}]},
  offers:{minnesota:offer(25000,40000)}};
 // The candidate appears first in the portal, so iteration order alone would settle her first.
 x.transferPortal={[key]:inbound,[closed]:{...inbound,athleteId:'closed',to:'minnesota',closed:true,offers:{}},
  [outgoing]:{from:team,athleteId:'p',personId:'p',openedOn:'2029-07-16',entryYear:2028,
   priorAward:40000,offers:{michigan:offer(70000,70000)}}};
 localStorage.setItem(D.key,JSON.stringify(x));
 assert.throws(()=>D.offerTransfer(key,team,x.date,40000,40000,40000),/unavailable/);
 assert.equal(F.scholarshipReserve(team,2029,{},D.state()),40000);
 assert(D.advance().ok);
 const next=D.state();
 assert.equal(next.transferPortal[outgoing].to,'michigan');
 assert.equal(next.transferPortal[closed].to,'minnesota');
 assert.equal(next.transferPortal[closed].offers[team],undefined);
 if(manual){
  assert.equal(next.transferPortal[key].playerReplacement.date,next.date);
  assert.equal(next.transferPortal[key].to,undefined);
  assert.equal(next.recruitAI.teams[team].remaining26,40000);
  D.offerTransfer(key,team,next.date,40000,40000,40000);
  assert.equal(D.state().transferPortal[key].to,team);
 }
 const result=D.state();
 assert.equal(result.transferPortal[key].to,team);
 assert.equal(result.transferPortal[key].offers[team].date,'2029-07-30');
 assert.equal(result.recruitAI.teams[team].remaining26,0);
 assert.equal(F.scholarshipReserve(team,2029,{},result),40000);
 while(D.state().date<'2029-09-10')assert(D.advance().ok);
 assert(D.state().schools[team].athletes.replacement);
});

for(const fixed of [false,true])test((fixed?'fixed 2027 entrant':'opening roster swimmer')+' receives automatic review with baseline aid held through listing',()=>{
 const id=fixed?'fixed-2027':'p';
 let checked=false;
 for(let seed=1;seed<=100&&!checked;seed++){
  const {D,team,CoachFinance:F,localStorage}=setup(seed);
  D.syncDate('2029-07-09');
  const w=D.state(),athlete=w.schools[team].athletes.p;
  athlete.loyalty=60;
  athlete.id=id;
  if(fixed){delete athlete.openingYear;athlete.entryDate='2027-09-01';delete w.schools[team].athletes.p;w.schools[team].athletes[id]=athlete}
  localStorage.setItem(D.key,JSON.stringify(w));
  const school={id:team,name:'Virginia',roster:fixed?[]:[{id,name:'P',discipline:'swimming'}],history:[],
   recruits2027:fixed?[{id:'2027',name:'P',ranking2027:100}]:[]};
  const costs={nonresident:80000};
  D.registerTransferFunding({schools:[school],schoolCosts:{Virginia:costs}});
  const award=fixed?60000:20000;
  const aid=()=>F.summary(team,'2029-07-16',0,award).aid,key=team+':'+id+':2029';
  assert(D.advance().ok);
  const open=D.state(),p=open.transferPortal?.[key];
  assert(open.schools[team].athletes[id].retentionReviews[2029]);
  if(!p)continue;
  assert.equal(p.priorAward,award);
  assert.equal(aid(),award);
  assert.equal(open.schools[team].athletes[id].departedOn,undefined);
  D.syncDate('2029-08-27');assert(D.advance().ok);
  const settled=D.state();
  assert.equal(settled.transferPortal[key].to,'outside');
  assert.equal(settled.schools[team].athletes[id].departedOn,'2029-09-01');
  assert.equal(aid(),0);
  checked=true;
 }
 assert(checked);
});

test('pre-portal raises protect each component and reserve funds only on acceptance',()=>{
 const outcomes=new Set();
 for(let seed=1;seed<=100&&outcomes.size<2;seed++){
  const {D,E,team,CoachFinance:F,localStorage}=setup(seed);
  const date='2027-07-12',world=D.state();
  world.date=date;
  world.schools[team].baselineAwards={p:{amount:40000,fullCost:80000}};
  world.schools[team].athletes.p.annualBonus=1000;
  world.schools[team].athletes.p.transferIntentFor=2027;
  localStorage.setItem(D.key,JSON.stringify(world));
  const hours=E.remaining(date);
  assert.throws(()=>D.negotiateRetention(team,'p',date,80000,999,50000),/Protected aid/);
  assert.throws(()=>D.negotiateRetention(team,'p',date,80000,1000,40999),/Insufficient scholarship/);
  assert.equal(E.remaining(date),hours);
  const decision=D.negotiateRetention(team,'p',date,80000,1000,50000);
  outcomes.add(decision.accepted);
  assert.equal(E.remaining(date),hours-2);
  assert.equal(F.baselineTransferAid(D.state(),team,2027,'p'),decision.accepted?41000:0);
  assert.throws(()=>D.negotiateRetention(team,'p',date,80000,1000,50000),/unavailable/);
  assert(D.advance().ok);
  assert.equal(Boolean(D.state().transferPortal?.[team+':p:2027']),!decision.accepted);
 }
 assert.equal(outcomes.size,2);
});
