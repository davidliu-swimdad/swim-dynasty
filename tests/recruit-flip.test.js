'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=new Map();
const c={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
 CoachEnergy:{week:d=>d,spend:()=>true,spendGroup:()=>true}};
c.window=c;vm.createContext(c);
for(const f of ['coach-finance','dynasty-state']){
 let source=fs.readFileSync(f+'.js','utf8');
 if(f==='dynasty-state')source=source.replace('return {swimmerPreferences,','return {chooseFlipOffer,swimmerPreferences,');
 vm.runInContext(source,c);
}
const D=c.Dynasty;
function start(seed,activeSchool='virginia'){
 const date='2027-11-23', p={id:'p',name:'Prospect',entryYear:2028,entryDate:'2028-09-01',committedOn:'2026-10-01',aid:20000,fullCost:70000};
 store.set(D.key,JSON.stringify({version:1,date,activeSchool,retentionSeed:seed,schools:{},commitments:{virginia:{p}}}));
 return date;
}
assert(D.flipLocked({entryYear:2027},'2026-06-15'));
let wins=0;
for(const seed of [11,37,101,65537,98765,...Array.from({length:24},(_,i)=>i+1)]){
 const d=start(seed);
 D.preSignAction('virginia','p','virginia',d,'contact');
 const original=D.state().commitments.virginia.p;
 const affinity=D.recruitAffinity(D.state(),original,'virginia');
 assert(affinity>58&&affinity<64);
 assert.equal(D.recruitAffinity(D.state(),original,'michigan'),50);
 assert.equal(original.preSigning.loyalty,undefined);
 D.selectSchool('michigan');
 D.preSignAction('virginia','p','michigan',d,'contact');
 assert.equal(D.recruitAffinity(D.state(),original,'virginia'),affinity);
 assert(D.recruitAffinity(D.state(),original,'michigan')>50);
 D.syncDate('2027-11-29');
 const outcome=D.preSignAction('virginia','p','michigan','2027-11-29','flip',{aid:70000,cost:70000,room:70000});
 assert.equal(outcome,'pending');
 assert.equal(D.state().commitments.virginia.p.aid,20000);
 assert.equal(c.CoachFinance.scholarshipReserve('michigan',2028,{},D.state()),70000);
 assert(D.advance().ok);
 const w=D.state();
 if(w.commitments.michigan?.p){
  assert.equal(w.commitments.michigan.p.signedOn,'2027-11-30');
  assert(D.flipLocked(w.commitments.michigan.p,'2027-11-30'));
  assert.equal(w.commitments.michigan.p.loyalty,undefined);
  wins++;
  assert(!w.commitments.virginia.p);
  assert.equal(c.CoachFinance.scholarshipReserve('michigan',2028,{},w),70000);
  assert.equal(c.CoachFinance.scholarshipReserve('virginia',2028,{people:{virginia:{p:{committed:true,cost:70000,percent:100}}}},w),0);
 }else {
  assert.equal(w.commitments.virginia.p.aid,20000);
  assert.equal(c.CoachFinance.scholarshipReserve('michigan',2028,{},w),0);
 }
}
assert(wins===0||wins===29,'identical offers and preferences produce the same decision for every seed');
const same={school:'a',detail:{total:1}},better={school:'b',detail:{total:1.1}},sameOther={school:'c',detail:{total:1}};
assert.equal(D.chooseFlipOffer([same],{total:1},true),undefined,'a tie retains the original commitment');
assert.equal(D.chooseFlipOffer([same],{total:1},false),same,'when the original school cannot sign, an offer can win even at equal value');
assert.equal(D.chooseFlipOffer([same,better],{total:1},true),better,'the highest strictly better offer wins');
assert.equal(D.chooseFlipOffer([sameOther,same],{total:2},false),same,'equal offers use stable school ordering');
assert.equal(D.chooseFlipOffer([],{total:1},false),undefined,'no offer leaves no destination');
const relationshipWorld={}, candidate={id:'independent',name:'Independent'};
const first=D.recordRecruitAffinityCall(relationshipWorld,candidate,'virginia',1);
const second=D.recordRecruitAffinityCall(relationshipWorld,candidate,'virginia',1);
assert(second.affinityAfter-second.affinityBefore<first.affinityAfter-first.affinityBefore);
assert.equal(D.recruitAffinity(relationshipWorld,candidate,'michigan'),50);
D.addCommitmentAffinity(relationshipWorld,candidate,'virginia');
D.addCommitmentAffinity(relationshipWorld,candidate,'virginia');
assert.equal(D.recruitAffinity(relationshipWorld,candidate,'virginia'),second.affinityAfter+8);
const topicDate=start(11);
const initialCandidate=D.state().commitments.virginia.p;
assert.throws(()=>D.preSignAction('virginia','p','virginia',topicDate,'contact',{topic:'invalid'}));
const training=D.preSignAction('virginia','p','virginia',topicDate,'contact',{topic:'training'});
assert.equal(training.topic,'training');
assert(training.affinityAfter>training.affinityBefore);
assert.equal(D.recruitConversation(D.state(),initialCandidate,'virginia').training.count,1);
assert.equal(Object.keys(D.recruitConversation(D.state(),initialCandidate,'michigan')).length,0);
D.syncDate('2027-11-29');
const academics=D.preSignAction('virginia','p','virginia','2027-11-29','contact',{topic:'academics'});
assert.equal(academics.affinityBefore,training.affinityAfter);
assert.equal(D.recruitConversation(D.state(),initialCandidate,'virginia').academics.count,1);
const history=D.state().recruitAffinity.p.virginia.callHistory;
assert.deepEqual(Array.from(history,call=>call.topic),['training','academics']);
assert.equal(history[0].date,topicDate);assert.equal(history[1].affinityBefore,training.affinityAfter);
assert.equal(D.state().recruitAffinity.p.michigan?.callHistory,undefined);
assert(!('academicsWeight' in academics));
let date=start(11);
for(const event of ['100自由泳','100 Free SCY','100 freestyle','100free']){
 assert.equal(D.signingEvent(event),'100 Free');
}
for(const event of ['400 Free','200 Relay','100 Free LCM','']){
 const before=store.get(D.key);
 assert.throws(()=>D.preSignAction('virginia','p','virginia',date,'condition',{event,seconds:50,deadline:'2027-11-30'}));
 assert.equal(store.get(D.key),before);
}
const initial=JSON.parse(store.get(D.key));
initial.commitments.virginia.p.marks=[{event:'100 Free',seconds:49,date:'2027-11-20'}];
store.set(D.key,JSON.stringify(initial));
D.preSignAction('virginia','p','virginia',date,'condition',{event:'100 自由泳',seconds:50,deadline:'2027-11-30'});
assert.equal(D.state().commitments.virginia.p.preSigning.condition.event,'100 Free');
assert(D.advance().ok);
assert(D.state().commitments.virginia.p.signedOn);
date=start(11);
D.preSignAction('virginia','p','virginia',date,'condition',{event:'100 Free',seconds:42,deadline:'2027-11-30'});
assert.equal(D.state().schoolTrust.length,1);
assert(D.advance().ok);
assert(!D.state().commitments.virginia.p);
date=start(11);
D.preSignAction('virginia','p','virginia',date,'sign');
assert(D.advance().ok);
assert.equal(D.state().commitments.virginia.p.signedOn,'2027-11-30');
assert.equal(D.recruitAffinity(D.state(),{id:'p'},'virginia'),66);
assert(D.advance().ok);
assert.equal(D.recruitAffinity(D.state(),{id:'p'},'virginia'),66);
assert.throws(()=>D.preSignAction('virginia','p','virginia','2027-11-30','contact'));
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

// No lifetime ceiling. The weekly limit still applies.
start(37);
for(const day of ['09-01','09-08','09-15','09-22','09-29','10-06','10-13']){
 const date='2027-'+day;
 store.set(D.key,JSON.stringify({...D.state(),date}));
 const call=()=>D.preSignAction('virginia','p','virginia',date,'contact');
 call();
 assert.throws(call,/Contact limit/);
}
