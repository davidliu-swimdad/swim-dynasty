'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');

const date='2026-08-03';
function exercise(strategy,{limited=false,extra=0,allLater=false}={}){
 const audit=[],made=[];
 const c={PlaytestFocus:'s',PlaytestTrace:e=>audit.push(e),Dynasty:{
  rest:()=>false,suggestedRecruitTopic:()=> 'training',
  recordRecruitTopicCall:(_,person,team,when,topic,quality,followup)=>made.push({id:person.id,followup})
 }};
 c.window=c;vm.createContext(c);
 for(const file of ['coach-energy.js','recruit-season-ai.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);
 const ai=c.RecruitSeasonAI;
 const data={schools:[{id:'s',name:'Test'}],people:Array.from({length:28},(_,i)=>({
  id:'r'+i,name:'Test '+i,ranking2028:i+1,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]
 }))};
 const baseline={s:{remaining26:50000,remaining27:50000,pool:30000,gaps:{'100 Free':[55]},capacity:100,
  years:{2028:30000,2029:30000,2030:30000,2031:30000},
  coaches:[{id:'head',capacity:limited?25:60},{id:'assistant',capacity:limited?24:60}]}};
 const x={recruitAI:ai.init(data,baseline,{seed:42,strategy}),commitments:{},schools:{s:{delegation:'review'}},
  extraRecruiting:{team:'s',date,calls:extra},recruitAffinity:{r7:{s:{callHistory:[{affinityBefore:70,affinityAfter:70}]}}}};
 const t=x.recruitAI.teams.s;
 function offer(i,prior,amount,fields={}){
  const person='r'+i;
  t.calls[person]=allLater?5:prior;
  t.offers.push({person,date:'2026-07-28',amount,cost:50000,status:'pending',reserved:[],...fields});
 }
 offer(0,2,50000,{status:'released'});
 offer(1,2,50000,{deadline:'2026-08-02'});
 offer(2,2,50000,{date:'2026-08-04'});
 offer(3,2,50000);x.recruitAI.decisions.r3='outside';
 offer(4,3,0);
 offer(5,4,40000);
 offer(6,4,50000);
 offer(7,5,50000);
 offer(8,2,40000);
 offer(9,3,30000,{cost:30000,deadline:date});
 const prev={...t.calls};
 ai.step(x,date);
 const w=t.workWeeks[date];
 assert.equal(new Set(made.map(c=>c.id)).size,made.length);
 assert(!made.some(c=>c.id==='r3'));
 assert.equal(t.pool,30000);
 assert.equal(t.remaining26,50000);
 for(const contact of made)assert.equal(t.calls[contact.id],(prev[contact.id]||0)+1);
 assert.equal(Object.values(w.work).reduce((a,b)=>a+b,0),2*24+made.length+(w.supervision||0));
 for(const coach of t.coaches)assert(w.work[coach.id]<=coach.capacity);
 const count=made.length;
 ai.step(x,date);
 assert.equal(made.length,count,'no extra calls after reopening a settled week');
 return {made,audit,week:w};
}
test('prioritize live aid offers at calls three and four within the existing six follow-ups',()=>{
 const result=exercise('focus'),broad=exercise('broad');
 assert.deepEqual(result.made.slice(0,2).map(c=>c.id),['r9','r8']);
 assert.equal(result.made.length,22);
 assert.equal(broad.made.length,20);
 assert.equal(result.week.supervision,1);
 const lead=result.audit.filter(a=>a.priority);
 assert.deepEqual(lead.map(c=>c.prior),[3,2]);
 assert(lead.every(c=>c.supervised&&c.worker==='assistant'));
 assert(!broad.audit.some(c=>c.priority));
 assert.equal(result.made[0].followup.priority,true);
 assert.equal(result.made[0].followup.prior,3);
 const extended=exercise('focus',{extra:2});
 assert.equal(extended.made.length,24);
 assert.equal(extended.week.extraCalls,2);
});
test('when hours are scarce the live offer goes first and only a completed call is logged',()=>{
 const {made,audit}=exercise('focus',{limited:true});
 assert.equal(made.length,1);
 assert.equal(made[0].id,'r9');
 assert.equal(audit.length,1);
 assert.equal(audit[0].supervised,false);
});
test('later calls stay possible, with priority only for full funding and remaining interest',()=>{
 const {made,audit}=exercise('focus',{allLater:true});
 assert.deepEqual(audit.filter(c=>c.priority).map(c=>c.person),['r6','r9']);
 assert.ok(made.some(c=>c.id==='r7'&&!c.followup.priority));
});

test('decision diagnostics reuse the actual draw and compare with the best alternative',()=>{
 function run(focus){
  const observed=[];
  const c={PlaytestFocus:focus,PlaytestTrace:e=>observed.push(e),CoachEnergy:{week:d=>d}};
  c.window=c;vm.createContext(c);
  vm.runInContext(fs.readFileSync('recruit-season-ai.js','utf8'),c);
  const p={id:'p',name:'Candidate',ranking2028:30,marks:[{event:'100 Free',seconds:49}]};
  const ai={entryYear:2028,people:[p],decisions:{},contacts:{p:[]},random:112,outsideSeed:1,teams:{},log:[]};
  for(const [id,name,amount] of [['a','Stanford',49000],['b','Michigan',30000]]){
   ai.teams[id]={id,name,calls:{p:3},offers:[{person:'p',percent:90,date,cost:50000,amount,status:'pending',reserved:[]}],
    pool:100000,years:{2028:50000,2029:50000,2030:50000,2031:50000},commits:[],visits:[],gaps:{}};
  }
  c.RecruitSeasonAI.tryDecision({commitments:{}},ai,'p','2026-11-30');
  return {state:JSON.stringify(ai),audit:observed.filter(e=>e.kind==='recruit-decision')};
 }
 const plain=run(),a=run('a'),b=run('b');
 assert.equal(plain.state,a.state);
 assert.equal(plain.state,b.state);
 assert.equal(plain.audit.length,0);
 assert.equal(a.audit.length,1);assert.equal(b.audit.length,1);
 assert.equal(a.audit[0].destination,'a');
 assert(a.audit[0].margin>0&&b.audit[0].margin<0);
 assert(!('scores' in a.audit[0]));
});
