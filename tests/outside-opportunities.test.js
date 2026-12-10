'use strict';
const assert=require('node:assert/strict'),ai=require('../recruit-season-ai.js');
const data={schools:[],schoolCosts:{},people:Array.from({length:200},(_,i)=>({id:'p'+i,name:'P'+i,ranking2028:i+1,marks:[]}))};
function run(){const world={recruitAI:ai.init(data,{}, {seed:42,player:null})};for(const date of ['2026-09-07','2026-09-14','2026-09-21','2026-09-28','2026-10-05','2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-23'])ai.step(world,date);return world.recruitAI}
const a=run(),b=run();assert.deepEqual(a.decisions,b.decisions);const count=Object.values(a.decisions).filter(x=>x==='outside').length;assert(count>0&&count<200);assert(a.log.every(x=>x.team==='outside'&&x.kind==='outside-opportunity'));assert(Object.keys(a.decisions).length<200);
console.log('PASS: outside outcomes can arise without modeled offers and are reproducible');

const prospect={id:'p66',name:'Test swimmer',ranking2028:250,marks:[]};
const seed=11;
function bookingScenario(initial,replacement){
 const world={recruitAI:ai.init({...data,people:[prospect]}, {}, {seed,player:'player'})};
 const record={visit:initial};
 const player={people:{player:{[prospect.id]:record}}};
 for(let d=new Date('2026-08-31T12:00:00Z');d<=new Date('2026-11-30T12:00:00Z');d.setUTCDate(d.getUTCDate()+7)){
  const date=d.toISOString().slice(0,10);
  if(date==='2026-09-07'&&replacement)record.visit=replacement;
  ai.step(world,date,player);
 }
 return world.recruitAI.log.find(x=>x.kind==='outside-opportunity')?.date;
}
const scenarios=[bookingScenario(),bookingScenario('2026-09-19'),bookingScenario('2026-11-28'),bookingScenario('2026-09-19','2026-11-28')];
assert.deepEqual(scenarios,['2026-09-14','2026-09-28','2026-10-05','2026-10-05']);
assert(scenarios[2]&&scenarios[2]<'2026-11-21','late bookings do not block all fall opportunities');
assert.equal(scenarios[2],scenarios[3]);
assert(!scenarios[1]||scenarios[1]<'2026-09-12'||scenarios[1]>'2026-09-26','early visit has a protected window');
console.log('Same seed, no visit / early / late / rescheduled:',scenarios);

const rivalry=ai.init({...data,people:[prospect],schools:[{id:'rival',name:'Texas'}]},
 {rival:{years:{2028:100000},gaps:{},pool:100000,capacity:60}}, {seed,player:'player'});
rivalry.teams.rival.offers.push({person:prospect.id,status:'pending',cost:70000,amount:70000,percent:100,reserved:[]});
rivalry.contacts[prospect.id]=[{school:'rival',date:'2026-11-07'},{school:'other',date:'2026-11-14'}];
const rivalWorld={recruitAI:rivalry};
ai.step(rivalWorld,'2026-11-16',{people:{player:{[prospect.id]:{visit:'2026-11-21'}}}});
assert.equal(rivalry.decisions[prospect.id],undefined,'a candidate visiting that weekend waits for the player to act');
ai.step(rivalWorld,'2026-11-23',{people:{player:{[prospect.id]:{visit:'2026-11-21'}}}});
assert.equal(rivalry.decisions[prospect.id],'rival','the rival can win once the player has had a turn to make an offer');

for(const visit of ['2026-11-21','2026-11-28']){
 const season=ai.init({...data,people:[prospect],schools:[{id:'rival',name:'Texas'}]},
  {rival:{years:{2028:100000},gaps:{},pool:100000,capacity:60}},{seed,player:'player'});
 season.teams.rival.offers.push({person:prospect.id,status:'pending',cost:70000,amount:17500,percent:25,reserved:[]});
 season.contacts[prospect.id]=[{school:'rival',date:'2026-11-07'},{school:'other',date:'2026-11-14'}];
 const world={recruitAI:season};
 const record={visit};
 const state={people:{player:{[prospect.id]:record}}};
 if(visit==='2026-11-28'){
  const before=JSON.parse(JSON.stringify(world));
  Object.assign(before.recruitAI.teams.rival.offers[0],{amount:70000,percent:100});
  ai.step(before,'2026-11-16',state);
  assert.equal(before.recruitAI.decisions[prospect.id],'rival','a future visit does not block an earlier commitment');
 }
 ai.step(world,visit.endsWith('28')?'2026-11-23':'2026-11-16',state);
 assert.equal(season.decisions[prospect.id],undefined);
 Object.assign(record,{offered:true,percent:100,cost:70000});
 ai.step(world,visit.endsWith('28')?'2026-11-30':'2026-11-23',state);
 assert.equal(season.decisions[prospect.id],'player','player offer is compared including after the final visit weekend');
 assert.equal(season.teams.rival.offers[0].status,'released');
}
