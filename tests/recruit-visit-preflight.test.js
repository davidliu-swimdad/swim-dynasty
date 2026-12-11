'use strict';
const assert=require('node:assert/strict'),ai=require('../recruit-season-ai.js');
const people=['a','b'].map((id,i)=>({id,name:id,ranking2028:i+1,marks:[{event:'100 Free',seconds:48,date:'2026-01-01',course:'SCY'}]})),data={schools:[{id:'cal',name:'California'}],people,schoolCosts:{California:{nonresident:80000}}},baseline={cal:{remaining26:10000,remaining27:100000,pool:200000,years:{2028:200000,2029:200000,2030:200000,2031:200000},gaps:{'100 Free':[50]},capacity:80}};
function scenario(pool,seconds=48){data.people.forEach(p=>p.marks[0].seconds=seconds);let b=structuredClone(baseline);b.cal.pool=pool;let w={recruitAI:ai.init(data,b,{seed:12,player:null}),commitments:{}};w.recruitAI.teams.cal.calls={a:2,b:2};ai.step(w,'2026-08-31');return w.recruitAI.teams.cal}
let noMoney=scenario(1000);assert.equal(noMoney.visits.length,0);assert.equal(noMoney.remaining26,10000);assert.equal(noMoney.offers.length,0);
let oneNeed=scenario(200000);assert.equal(oneNeed.visits.length,1);assert.equal(oneNeed.offers.length,1);assert.equal(oneNeed.visits.filter(v=>v.backup!==undefined).length,0);assert.equal(oneNeed.pool,120000);assert.equal(oneNeed.remaining26,8500);assert.equal(oneNeed.offers[0].percent,100);
let acceptable=scenario(200000,52);assert.equal(acceptable.visits.length,1);assert.equal(acceptable.offers.length,1);let tooSlow=scenario(200000,53);assert.equal(tooSlow.visits.length,0);assert.equal(tooSlow.remaining26,10000);
console.log('PASS: visits require available need and plausible scholarship before travel is charged');

// A completed backup visit can become an offer after the prior offer releases.
for(const person of people)person.marks[0].seconds=48;
const world={recruitAI:ai.init(data,baseline,{seed:12,player:null}),commitments:{}};
const team=world.recruitAI.teams.cal;
const pending={person:'a',date:'2026-09-05',percent:100,cost:80000,amount:80000,status:'released',
 reserved:[{event:'100 Free',threshold:50}]};
team.offers.push(pending);
team.visits.push({person:'b',date:'2026-09-05',cost:1500,backup:1});
world.recruitAI.contacts.b=[{school:'cal',date:'2026-09-05'}];
world.recruitAI.decisions.a='outside';
ai.step(world,'2026-09-07');
assert.equal(team.offers.filter(o=>o.person==='b').length,1);
assert.equal(team.offers.find(o=>o.person==='b').amount,80000);
assert.equal(team.pool,120000);
assert.equal(team.years[2028],120000);
assert.equal(team.visits.filter(v=>v.person==='b').length,1);
assert.equal(team.visits[0].backup,undefined);

// A matching standby requires real competition, sufficient released aid, and no active backup for that offer.
const fs=require('node:fs'),vm=require('node:vm');
const context={};
vm.runInNewContext(fs.readFileSync('recruit-season-ai.js','utf8')
 .replace('root.RecruitSeasonAI={init','root.RecruitSeasonAI={likelyRelease,init'),context);
const challenger={id:'rival',offers:[]};
const locked={...pending,status:'pending'};
team.offers=[locked];team.visits=[];
team.pool=0;
for(const year of Object.keys(team.years))team.years[year]=0;
const market={...world.recruitAI,teams:{cal:team,rival:challenger},decisions:{}};
const eligibleBackup=()=>context.RecruitSeasonAI.likelyRelease(market,team,people[1],locked.reserved,1,'2026-09-12');
assert.equal(eligibleBackup(),undefined);
challenger.offers.push({...locked});
assert.equal(eligibleBackup(),locked);
team.years[2031]=-30000;
assert.equal(eligibleBackup(),undefined);
team.years[2031]=0;
team.visits.push({person:'b',backup:1,backsUp:'a'});
assert.equal(eligibleBackup(),undefined);
