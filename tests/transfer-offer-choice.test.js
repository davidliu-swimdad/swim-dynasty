'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={localStorage:{getItem:()=>null}};
context.window=context;
const source=fs.readFileSync('dynasty-state.js','utf8')
 .replace('return {swimmerPreferences,','return {rankTransferOffers,transferOpportunity,developmentEvidence,transferLoyalty,swimmerPreferences,');
vm.runInNewContext(source,context);
const {rankTransferOffers,transferOpportunity}=context.Dynasty;

test('net cost and projected role dominate close-offer preferences across seeds',()=>{
 const key='transfer',offer=(amount,fullCost,opportunity)=>({amount,fullCost,opportunity});
 const first=list=>list[0].team;
 for(const retentionSeed of [11,37,101,65537,98765]){
  const world={retentionSeed,transferPortal:{[key]:{personId:'swimmer'}}};
  const aided=[['high-dollar',offer(66300,88400,1)],['full-ride',offer(63000,63000,.8)]];
  assert.equal(first(rankTransferOffers(world,key,aided)),'full-ride');
  const fit=[['deeper-team',offer(70000,70000,.45)],['larger-role',offer(60000,60000,1)]];
  assert.equal(first(rankTransferOffers(world,key,fit)),'larger-role');
  const grade=rankTransferOffers(world,key,fit).find(o=>o.team==='deeper-team').score;
  world.transferContacts={[key]:{'deeper-team':{count:1}}};
  assert.equal(rankTransferOffers(world,key,fit).find(o=>o.team==='deeper-team').score-grade,200);
 }
});

test('role compares the best eligible event and ignores future marks and flying relay splits',()=>{
 const date='2029-07-16';
 const make=(id,seconds,more={})=>({id,marks:[{event:'100 Free',seconds,date:'2029-06-01',...more}]});
 assert.equal(transferOpportunity([make('a',48),make('b',49),make('c',51),make('d',47,{relay:true}),
  make('future',46,{date:'2029-08-01'})],make('candidate',50),date),.8);
 assert.equal(transferOpportunity([],{marks:{unknown:1}},date),.5);
});

test('three stable priorities survive candidate, fixed enrolment and transfer identities',()=>{
 const D=context.Dynasty, prefs=D.swimmerPreferences('swimcloud-123');
 for(const person of [{id:'fixed-swimcloud-123'},{id:'recruit-swimcloud-123'},{id:'internal',personId:'swimcloud-123'}])
  assert.deepEqual(D.swimmerPreferences(person),prefs);
 assert.equal(prefs.academics+prefs.swimming+prefs.aid,100);
 assert(Math.min(prefs.academics,prefs.swimming,prefs.aid)>=10);
 assert(prefs.trainingShare>.5&&prefs.trainingShare<.9);
});

test('an isolated slow week or missed championship cannot count as sustained discontent',()=>{
 const D=context.Dynasty, date='2029-06-01', monday='2029-03-19';
 const history=Array.from({length:16},()=>({date:'2029-02-01',delta:.00012}));
 history[15].delta=-.001;
 assert.equal(D.developmentEvidence(history,date),0);
 assert.equal(D.developmentEvidence(history.slice(0,4),date),null);
 assert(D.developmentEvidence(history.map(h=>({...h,delta:0})),date)>0);
 assert.equal(D.transferLoyalty({loyalty:95},{missedMajorMeets:[monday]},date),100);
 assert.equal(D.transferLoyalty({loyalty:90},{missedMajorMeets:['2029-02-22',monday]},date),90);
});

test('a stronger training environment can outweigh a smaller projected lineup role',()=>{
 const D=context.Dynasty,key='growth';
 const id=Array.from({length:200},(_,i)=>'athlete-'+i).find(id=>{
  const w=D.swimmerPreferences(id);
  return w.swimming>=55&&w.trainingShare>.76;
 });
 assert(id);
 const world={date:'2028-07-15',retentionSeed:11,transferPortal:{[key]:{personId:id}},
  recruitAI:{teams:{strong:{coaches:[{role:'head',ability:{training:115}}]},
   thin:{coaches:[{role:'head',ability:{training:55}}]}}}};
 const full=opportunity=>({amount:65000,fullCost:65000,opportunity});
 assert.equal(D.rankTransferOffers(world,key,[['strong',full(.2)],['thin',full(1)]])[0].team,'strong');
});
