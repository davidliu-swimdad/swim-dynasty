'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=new Map();
const c={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
 CoachEnergy:{week:d=>d,spend:()=>true,spendGroup:()=>true}};
c.window=c;vm.createContext(c);
for(const f of ['coach-finance','dynasty-state'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),c);
const D=c.Dynasty;
function start(seed,activeSchool='virginia'){
 const date='2027-11-08', p={id:'p',name:'Prospect',entryYear:2028,entryDate:'2028-09-01',committedOn:'2026-10-01',aid:20000,fullCost:70000};
 store.set(D.key,JSON.stringify({version:1,date,activeSchool,retentionSeed:seed,schools:{},commitments:{virginia:{p}}}));
 return date;
}
assert(D.flipLocked({entryYear:2027},'2026-06-15'));
let wins=0;
for(const seed of [11,37,101,65537,98765,...Array.from({length:24},(_,i)=>i+1)]){
 const d=start(seed);
 D.preSignAction('virginia','p','virginia',d,'contact');
 assert.equal(D.state().commitments.virginia.p.preSigning.loyalty,69);
 D.selectSchool('michigan');
 D.preSignAction('virginia','p','michigan',d,'contact');
 D.syncDate('2027-11-14');
 const outcome=D.preSignAction('virginia','p','michigan','2027-11-14','flip',{aid:70000,cost:70000,room:70000});
 const w=D.state();
 if(outcome==='flipped'){
  wins++;
  assert(!w.commitments.virginia.p);
  assert.equal(c.CoachFinance.scholarshipReserve('michigan',2028,{},w),70000);
  assert.equal(c.CoachFinance.scholarshipReserve('virginia',2028,{people:{virginia:{p:{committed:true,cost:70000,percent:100}}}},w),0);
 }else assert.equal(w.commitments.virginia.p.aid,20000);
}
assert(wins>0&&wins<29);
let date=start(11);
D.preSignAction('virginia','p','virginia',date,'condition',{event:'100 Free',seconds:42,deadline:'2027-11-15'});
assert.equal(D.state().schoolTrust.length,1);
assert(D.advance().ok);
assert(!D.state().commitments.virginia.p);
date=start(11);
D.preSignAction('virginia','p','virginia',date,'sign');
assert(D.advance().ok);
assert.equal(D.state().commitments.virginia.p.signedOn,'2027-11-15');
assert.throws(()=>D.preSignAction('virginia','p','virginia','2027-11-15','contact'));
let gaps=0;
for(let seed=1;seed<=30;seed++){
 const date=start(seed);
 const result=D.preSignAction('virginia','p','virginia',date,'gap',{room:50000});
 assert.equal(D.state().commitments.virginia.p.entryYear,result==='gap'?2029:2028);
 gaps+=Number(result==='gap');
}
assert(gaps>0&&gaps<30);
console.log('Flip accepts:',wins,'/ 29; voluntary gaps:',gaps,'/ 30');

start(11);
const lineupWorld=D.state();
lineupWorld.schools.virginia={athletes:{p:{},lead:{},later:{},bench:{}}};
store.set(D.key,JSON.stringify(lineupWorld));
const entries=[{relay:true,entries:['lead','later','a','b']},{relay:true,entries:['lead','a','b','c']},{relay:true,entries:['lead','a','b','c']}];
D.recordMajorLineup('virginia','conference','2029-02-24',['lead','later','bench'],entries);
D.recordMajorLineup('virginia','conference','2029-02-24',['lead','later','bench'],entries);
D.recordMajorLineup('virginia','ncaa','2029-03-19',['lead','later','bench'],entries);
const athletes=D.state().schools.virginia.athletes;
assert.equal(athletes.lead.lineupLoyaltyCost,0);
assert.equal(athletes.later.lineupLoyaltyCost,4);
assert.equal(athletes.bench.lineupLoyaltyCost,10);
