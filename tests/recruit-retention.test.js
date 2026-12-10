'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const storage=new Map();
const c={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
c.CoachEnergy={spendGroup:()=>true,spend:()=>true,week:d=>d,trainingHours:24};
c.window=c;
vm.createContext(c);
for(const name of ['coach-finance','dynasty-state'])vm.runInContext(fs.readFileSync(name+'.js','utf8'),c);
const D=c.Dynasty,F=c.CoachFinance;
assert(D.retentionOdds(85,.6,.004)>D.retentionOdds(95,.6,.004));
assert(D.retentionOdds(85,.2,.004)>D.retentionOdds(85,1,.004));
assert(D.retentionOdds(85,.6,0)>D.retentionOdds(85,.6,.01));
function trial(seed,award){
 const date='2029-07-13';
 storage.set(D.key,JSON.stringify({version:1,date,activeSchool:'virginia',retentionSeed:seed,schools:{virginia:{athletes:{}}},
  commitments:{virginia:{p:{id:'p',entryYear:2028,entryDate:'2028-09-01',committedOn:'2026-11-14',aid:50000,fullCost:70000}}}}));
 if(award<50000){
  assert.throws(()=>D.renewRecruitAid('virginia','p',date,award,90000,70000),{code:'PROTECTED_AID'});
  const legacy=D.state(), p=legacy.commitments.virginia.p;
  const penalty=Math.round(25*(50000-award)/50000);
  p.annualAid={2029:award};p.loyalty=100-penalty;p.latestAidCut={date,morale:penalty*1.2};
  legacy.schools.virginia.trained=[];legacy.schools.virginia.rested=[];
  storage.set(D.key,JSON.stringify(legacy));
  assert(D.advance().ok);
 }else D.renewRecruitAid('virginia','p',date,award,90000,70000);
 const world=D.state(),p=world.commitments.virginia.p;
 assert.equal(F.scholarshipReserve('virginia',2028,{},world),50000);
 assert.equal(F.scholarshipReserve('virginia',2029,{},world),p.departedOn?0:award);
 assert.equal(D.recruitsAt('virginia',date).length,p.departedOn?0:1);
 assert.throws(()=>D.renewRecruitAid('virginia','p',date,award,90000,70000));
 return p;
}
let stays=0,leaves=0;
for(let seed=1;seed<=60;seed++){
 const before=trial(seed,50000),after=trial(seed,20000);
 assert(before.retentionReviews[2029].outcome!=='transfer-out'||after.retentionReviews[2029].outcome==='transfer-out');
 assert.equal(after.loyalty,85);
 assert.equal(D.raceMorale(after,'2029-07-13'),18);
 assert.equal(D.raceMorale(after,'2029-10-05'),0);
 if(after.retentionReviews[2029].outcome==='transfer-out')leaves++;else stays++;
}
assert(stays>0&&leaves>0,'cuts can cause a departure but do not guarantee one');

function fifthYear(seed,loyalty,amount){
 const date='2032-06-21';
 storage.set(D.key,JSON.stringify({version:1,date,activeSchool:'virginia',retentionSeed:seed,schools:{virginia:{athletes:{}}},
  commitments:{virginia:{p:{id:'p',entryYear:2028,entryDate:'2028-09-01',committedOn:'2026-11-14',aid:50000,fullCost:70000,loyalty}}}}));
 assert.equal(D.recruitsAt('virginia',date).length,0,'graduation is the default without a fifth-year agreement');
 D.renewRecruitAid('virginia','p',date,amount,90000,70000);
 const p=D.state().commitments.virginia.p;
 assert.equal(p.loyalty,loyalty);
 assert.equal(D.raceMorale(p,date),0);
 return p.retentionReviews[2032];
}
const fifthOutcomes=new Set();
for(let seed=1;seed<=60;seed++){
 const loyal=fifthYear(seed,100,50000), high=fifthYear(seed,90,50000), low=fifthYear(seed,40,50000);
 assert.equal(loyal.outcome,high.outcome);
 assert.equal(loyal.chance,high.chance);
 assert(low.chance>loyal.chance);
 if(loyal.outcome==='declined-fifth')assert.equal(low.outcome,'declined-fifth');
 fifthOutcomes.add(loyal.outcome);
}
assert.deepEqual([...fifthOutcomes].sort(),['declined-fifth','fifth-year']);

let transferred=false;
for(let seed=1;seed<=100&&!transferred;seed++){
 const source=trial(seed,0);
 if(source.retentionReviews[2029].outcome!=='transfer-out')continue;
 const world=D.state(), [key]=Object.keys(world.transferPortal);
 world.schools.virginia.trained=[];world.schools.virginia.rested=[];
 world.schools.michigan={athletes:{},trained:[],rested:[]};
 world.schools.minnesota={athletes:{},trained:[],rested:[]};
 world.activeSchool='michigan';
 storage.set(D.key,JSON.stringify(world));
 assert.throws(()=>D.offerTransfer(key,'michigan',world.date,70000,70000,69999));
 D.offerTransfer(key,'michigan',world.date,70000,70000,90000);
 assert.equal(D.state().transferPortal[key].to,undefined);
 assert.equal(F.scholarshipReserve('michigan',2029,{},D.state()),70000);
 assert.throws(()=>D.offerTransfer(key,'michigan',world.date,70000,70000,90000));
 D.selectSchool('minnesota');
 D.offerTransfer(key,'minnesota',world.date,35000,70000,90000);
 D.syncDate('2029-08-27');
 assert(D.advance().ok);
 const next=D.state();
 transferred=next.transferPortal[key].to==='michigan';
 if(transferred){
  assert.equal(next.transferPortal[key].to,'michigan');
  assert.equal(F.scholarshipReserve('michigan',2028,{},next),0);
  assert.equal(F.scholarshipReserve('michigan',2029,{},next),70000);
  assert.equal(F.scholarshipReserve('virginia',2029,{},next),0);
  assert.equal(F.scholarshipReserve('minnesota',2029,{},next),0);
  assert.equal(D.recruitsAt('michigan','2029-08-31').length,0);
  assert.equal(D.recruitsAt('michigan','2029-09-01').length,1);
  assert.equal(D.recruitsAt('michigan','2032-09-01').length,0);
 }
}
assert(transferred);

const outcomes={return:0,fifth:0,npc:0,outside:0};
for(const seed of [11,37,101,65537,98765])for(const year of [2029,2030,2031]){
 const date=year+'-07-13', schools={};
 const marks=[{event:'100 Free',seconds:52,course:'SCY',date:'2028-09-01'}];
 for(const id of ['virginia','michigan','minnesota'])schools[id]={trained:[],rested:[],athletes:{}};
 const make=(id,entryYear)=>({id,name:id,entryYear,entryDate:entryYear+'-09-01',committedOn:'2025-01-01',aid:50000,fullCost:70000,marks});
 const regular=make('returner',year-1), fifth=make('graduate',year-4), outside=make('no-offer',year-1);
 regular.transferIntentFor=year;outside.transferIntentFor=year;
 regular.retentionReviews={[year]:{outcome:'staying'}};
 storage.set(D.key,JSON.stringify({version:1,date,activeSchool:'virginia',retentionSeed:seed,schools,
  commitments:{virginia:{returner:regular,graduate:fifth},michigan:{'no-offer':outside}}}));
 assert(D.advance().ok);
 let w=D.state();
 const override=D.state();delete override.commitments.virginia.returner.retentionReviews[year];
 storage.set(D.key,JSON.stringify(override));
 D.renewRecruitAid('virginia','returner',w.date,50000,90000,70000);
 D.offerTransfer('virginia:returner:'+year,'virginia',w.date,40000,70000,50000);
 D.selectSchool('minnesota');
 D.offerTransfer('virginia:graduate:'+year,'minnesota',w.date,70000,70000,90000);
 w=D.state();
 const npc=Object.keys(w.transferPortal).find(k=>k.startsWith('external-transfer-'));
 assert(npc);
 D.offerTransfer(npc,'minnesota',w.date,70000,70000,90000);
 assert.equal(F.scholarshipReserve('virginia',year,{},D.state()),50000);
 D.syncDate(year+'-08-27');
 assert(D.advance().ok);
 w=D.state();
 const a=w.transferPortal['virginia:returner:'+year], b=w.transferPortal['virginia:graduate:'+year];
 assert.equal(w.transferPortal['michigan:no-offer:'+year].to,'outside');
 outcomes.outside++;
 if(a.to==='virginia'){
  outcomes.return++;
  assert.equal(F.scholarshipReserve('virginia',year,{},w),40000);
 }else assert.equal(F.scholarshipReserve('virginia',year,{},w),0);
 if(b.to==='minnesota'){
  outcomes.fifth++;
  const p=w.commitments.minnesota.graduate;
  assert.equal(p.entryYear,year-4);
  assert(D.recruitEligible(p,year+'-09-01'));
  assert(!D.recruitEligible(p,(year+1)+'-09-01'));
 }
 if(w.transferPortal[npc].to==='minnesota')outcomes.npc++;
 assert.equal(Object.values(w.transferPortal).filter(p=>p.from==='outside'&&p.to==='minnesota').length,w.transferPortal[npc].to==='minnesota'?1:0);
}
assert(outcomes.return&&outcomes.fifth&&outcomes.npc);
console.log('Three-school, three-season transfer scenarios:',outcomes);

const privateDate='2029-02-12', contactKey='virginia:p:2029', opened='2029-07-13';
storage.set(D.key,JSON.stringify({version:1,date:privateDate,activeSchool:'michigan',schools:{virginia:{athletes:{}}},
 commitments:{virginia:{p:{id:'p',entryYear:2028,entryDate:'2028-09-01',committedOn:'2026-11-14',aid:50000}}},
 transferContacts:{[contactKey]:{michigan:{date:privateDate,count:3}}}}));
let contactHours=0;
const originalSpend=c.CoachEnergy.spend;
c.CoachEnergy.spend=(_d,n)=>{contactHours+=n;return true};
assert.throws(()=>D.contactTransfer(contactKey,'michigan',privateDate),/Contact unavailable/);
assert.equal(contactHours,0);
assert.equal(D.recruitsAt('virginia',privateDate).length,1);
const enrolled=D.state();
enrolled.date='2029-07-09';
enrolled.transferPortal={[contactKey]:{from:'virginia',personId:'p',athleteId:'p',entryYear:2028,openedOn:opened,offers:{}}};
storage.set(D.key,JSON.stringify(enrolled));
assert.throws(()=>D.contactTransfer(contactKey,'michigan',enrolled.date),/Contact unavailable/);
assert.throws(()=>D.offerTransfer(contactKey,'michigan',enrolled.date,50000,70000,50000),/Transfer offer unavailable/);
enrolled.date=opened;
storage.set(D.key,JSON.stringify(enrolled));
D.contactTransfer(contactKey,'michigan',opened);
assert.equal(contactHours,2);
assert.equal(D.state().transferPortal[contactKey].outreach.michigan.count,1);
assert.equal(D.state().transferContacts[contactKey].michigan.count,3,'legacy contact records are preserved, but not counted');
assert.throws(()=>D.contactTransfer(contactKey,'michigan',opened),/Contact limit/);
assert.equal(contactHours,2);
const closed=D.state();
closed.transferPortal[contactKey].closed=true;
storage.set(D.key,JSON.stringify(closed));
assert.throws(()=>D.contactTransfer(contactKey,'michigan',opened),/Contact unavailable/);
assert.equal(contactHours,2);
c.CoachEnergy.spend=originalSpend;

// Rule opponents recycle slots and reserves after the comparison window.
c.RecruitSeasonAI={step:()=>{}};
const portal={};
for(let i=0;i<12;i++){
 const id='outside-'+i;
 portal[id]={from:'outside',personId:id,athleteId:id,openedOn:'2029-07-13',entryYear:2028,offers:{},
  source:{id,name:id,entryYear:2028,entryDate:'2028-09-01',marks:[{event:'100 Free',seconds:i===0?48:53,date:'2029-06-15'}]}};
}
const bidders=Object.fromEntries(['michigan','minnesota'].map(id=>[id,{id,remaining26:500000,remaining27:500000,pool:500000,
 years:{2030:500000,2031:500000},gaps:{'100 Free':[52]},cost:{nonresident:70000}}]));
const roster=Object.fromEntries(Object.keys(bidders).map(id=>[id,{trained:[],rested:[],athletes:{starter:{id:'starter',
 history:[],fatigue:10,openingYear:'Freshman',marks:[{event:'100 Free',seconds:51,date:'2026-06-15'}]}}}]));
storage.set(D.key,JSON.stringify({version:1,date:'2029-07-16',schools:roster,externalTransferYear:2029,retentionSeed:11,
 transferPortal:portal,recruitAI:{entryYear:2031,teams:bidders}}));
function bidCount(world,team,onlyPending){
 return Object.values(world.transferPortal).filter(p=>p.offers[team]&&(!onlyPending||p.offers[team].accepted===undefined)).length;
}
assert(D.advance().ok);
const opening=D.state();
for(const id of Object.keys(bidders))assert.equal(bidCount(opening,id,true),3);
assert(Object.values(opening.transferPortal).some(p=>Object.keys(p.offers).length===2));
assert(D.advance().ok);assert(D.advance().ok);
const continued=D.state();
assert(Object.keys(bidders).some(id=>bidCount(continued,id,false)>3));
for(const id of Object.keys(bidders)){
 assert(bidCount(continued,id,true)<=3);
 const charges=Object.values(continued.transferPortal).reduce((sum,p)=>{
  const offer=p.offers[id];return sum+(offer&&offer.accepted!==false?offer.amount:0);
 },0);
 assert.equal(continued.recruitAI.teams[id].remaining26,500000-charges);
}

// A transfer bid already sets first-season aid and cannot trigger an immediate second portal.
const arrival='2029-09-01', transferId='recent-transfer', transferTeam='michigan';
const transferRecord={id:transferId,name:'Synthetic transfer',entryYear:2028,entryDate:'2028-09-01',
 arrivalOn:arrival,committedOn:arrival,aid:70000,fullCost:70000,transferFrom:'outside'};
function transferSave(date){
 storage.set(D.key,JSON.stringify({version:1,date,activeSchool:transferTeam,retentionSeed:1,
  schools:{[transferTeam]:{trained:[],rested:[],athletes:{}}},
  commitments:{[transferTeam]:{[transferId]:transferRecord}}}));
}
transferSave('2029-07-09');
assert.throws(()=>D.renewRecruitAid(transferTeam,transferId,'2029-07-09',35000,90000,70000),/Annual review unavailable/);
assert(D.advance().ok);
const accepted=D.state();
assert.equal(accepted.date,'2029-07-16');
assert.equal(accepted.commitments[transferTeam][transferId].retentionReviews,undefined,'automatic review also waits until next season');
assert.equal(F.scholarshipReserve(transferTeam,2029,{},accepted),70000);
transferSave('2029-09-03');
assert.throws(()=>D.renewRecruitAid(transferTeam,transferId,'2029-09-03',35000,90000,70000),/Annual review unavailable/);
transferSave('2030-06-17');
D.renewRecruitAid(transferTeam,transferId,'2030-06-17',70000,90000,70000);
assert.equal(D.state().commitments[transferTeam][transferId].annualAid[2030],70000);
