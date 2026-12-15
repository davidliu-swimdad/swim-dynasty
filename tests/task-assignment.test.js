'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const ctx={localStorage:{getItem:()=>null}};ctx.window=ctx;vm.createContext(ctx);
for(const file of ['skills.js','coach-energy.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const E=ctx.CoachEnergy;
const staff=[{id:'head',headIdentity:'player',capacity:60,ability:{training:90,recruiting:70,communication:80,recovery:85,prevention:false}},
 {id:'other',assignment:'recruiting',capacity:60,ability:{training:80,recruiting:90,communication:75,recovery:80,prevention:true}}];
function pick(kind,context={},used={},host=0){
 const next=E.allocate(staff,used,2,host,false,kind,{school:'s',...context});
 return staff.find(c=>next?.[c.id]>(used[c.id]||0))?.id;
}
test('dispatch matches the actual task and avoids assigning a whole training block to recruiting',()=>{
 assert.equal(pick('recruiting'),'other');
 assert.equal(pick('preparation'),'head');
 assert.equal(pick('prevention'),'other');
 assert.equal(pick('tutor'),'head');
 assert.equal(pick('tutor',{}, {head:12}),'other');
 assert.equal(pick('psychology'),'head');
 assert.equal(pick('psychology',{athlete:{coachBonds:{'s:other':80}}}),'other');
});
test('specialties use coach identity and task domain without bypassing reservations',()=>{
 const opts={world:{research:{'s:other':{Breast:360}}},athlete:{skillFocus:'Breast'}};
 assert.equal(pick('tutor',opts),'other');
 assert.equal(pick('research',{...opts,domain:'Free'}),'head');
 assert.equal(pick('tutor',opts,{other:51},8),'head');
 assert.equal(pick('tutor',opts,{head:51,other:51},8),undefined);
});
test('tutor identity, specialty, bond and adaptation change the bonus, never the original mark',()=>{
 const a={id:'a',skillFocus:'Breast',developmentTraits:{adaptation:.5},learning:{Breast:1},coachBonds:{}};
 const coach={id:'assistant',worker:'assistant',ability:{training:75}},date='2026-07-06';
 const x={schools:{s:{tutors:{date,workers:{a:coach.id}}}},research:{'s:assistant':{Fly:120}}};
 const effect=()=>ctx.Dynasty.tutorEffect(a,{x,id:'s',staff:[coach]},date);
 assert.equal(effect(),1);
 coach.ability.training=95;assert.equal(effect(),1.1);
 x.research['s:assistant'].Breast=90;const trained=effect();assert.ok(trained>1.1);
 a.coachBonds['s:assistant']=60;const bonded=effect();assert.ok(bonded>trained);
 a.developmentTraits.adaptation=.8;assert.ok(effect()>bonded);
 x.schools.s.tutors.date='2026-07-13';assert.equal(effect(),1);
});
test('hosts prefer appropriate specialties, protect training and let busy non-hosts skip visits',()=>{
 const list=['head','a','b','c'].map(id=>({id,capacity:60}));
 const x={research:{'s:b':{Fly:200},'s:c':{Breast:200}}};
 const run=(used,domains)=>E.hosts(list,used,0,24,domains,x,'s');
 assert.deepEqual(Array.from(run({a:36},['Breast'])),['head','c']);
 assert.deepEqual(Array.from(run({},['Fly','Breast'])),['head','b','c']);
 assert.deepEqual(Array.from(run({b:36,c:36},['Breast','Fly'])),['head','a']);
 assert.equal(run({head:29},['Fly']),null);
 assert.equal(run({a:36,b:36,c:36},['Fly']),null);
 assert.equal(E.visitDomain({marks:[{event:'100 Free',seconds:45,relay:true},{event:'100 Breast',seconds:60},{event:'100 Fly',seconds:48,date:'2028-05-02'}]},'2026-10-03'),'Breast');
});
test('manual visits and AI use the same limited hosts and never charge the rest of the staff',()=>{
 const mem=new Map(),sandbox={localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}};
 sandbox.window=sandbox;vm.createContext(sandbox);
 for(const f of ['skills.js','coach-energy.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);
 const e=sandbox.CoachEnergy,staff=['a','b','c','d'].map(name=>({name,position:'Assistant Coach'}));
 const date='2026-09-26',w=e.week(date);
 e.selectTeam('s',staff);
 const list=e.roster(),specialist=list.at(-1).id;
 const world={research:{['s:'+specialist]:{Breast:380}}};
 sandbox.Dynasty={state:()=>world};
 const p={marks:[{event:'100 Breast',seconds:60}]};
 assert.ok(e.reserveVisit('one',date,24,p));
 assert.deepEqual(Array.from(e.visitReservation('one').coaches),['head',specialist]);
 assert.ok(e.reserveVisit('two',date,24,p));
 const selected=Array.from(e.visitReservation('two').coaches);
 assert.equal(selected.length,3);
 assert.deepEqual(Array.from(e.visitReservation('one').coaches),selected);
 assert.ok(e.spendGroup(date,24));
 assert.equal(e.hours(date).reduce((n,c)=>n+c.hosting,0),24);
 e.restoreVisit('one',null);
 assert.equal(e.hours(date).reduce((n,c)=>n+c.hosting,0),16);
 const ai={teams:{r:{id:'r',coaches:list}}};
 const [report]=e.runWeek(ai,date,false,()=>{
  const row=ai.teams.r.workWeeks[w];
  row.visits=1;
  row.hosting=Object.fromEntries(e.hosts(list,row.work,0,0,['Breast'],world,'s').map(id=>[id,8]));
 });
 for(const c of report.coaches){
  assert.equal(c.visits,['head',specialist].includes(c.id)?8:0);
  assert.equal(c.total,24+c.visits);
  assert.equal(c.recruitingCalls,0);
 }
});
