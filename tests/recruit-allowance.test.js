'use strict';
const assert=require('node:assert/strict');
const A=require('../recruit-season-ai');
const id='swimmer', date='2026-11-23';
const player={people:{player:{[id]:{visit:'2026-11-21',offered:true,percent:100}}}};
function scenario(seed,pool){
 const offer={person:id,date,percent:100,amount:70000,status:'pending'};
 const team={id:'rival',offers:[offer],years:{2028:pool,2029:pool,2030:pool,2031:pool},pool,capacity:40};
 const ai={player:'player',teams:{rival:team},decisions:{},outsideSeed:seed};
 return {ai,team,offer};
}
assert(!A.validBonus(10001,20000));
assert(!A.validBonus(10000,2499));
assert(A.validBonus(10000,2500));
let exercised=false;
for(let seed=1;seed<100&&!exercised;seed++){
 const {ai,team,offer}=scenario(seed,10000);
 assert(!A.canAddBonus(ai,id,'rival',offer,date,{}));
 assert(A.canAddBonus(ai,id,'rival',offer,date,player));
 A.opponentBonuses(ai,id,date,player);
 if(!offer.bonus)continue;
 exercised=true;
 assert(offer.bonus>=2000&&offer.bonus<=8000);
 assert.equal(offer.amount,70000+offer.bonus/4);
 assert.equal(team.pool,10000-offer.bonus/4);
 assert.equal(Object.values(team.workWeeks[date].work).reduce((a,b)=>a+b,0),3);
 const amount=offer.amount;
 A.opponentBonuses(ai,id,date,player);
 assert.equal(offer.amount,amount,'cannot add twice');
 A.playerCommitted({recruitAI:ai},id);
 assert.equal(team.pool,80000,'release scholarship and allowance together');
 const short=scenario(seed,0);
 A.opponentBonuses(short.ai,id,date,player);
 assert.equal(short.offer.amount,70000);
}
assert(exercised);

// Use identical seeded cases with the same valid rival full ride and unlimited room.
function countAllowances(school){
 const amounts=[];
 for(let seed=1;seed<=120;seed++){
  const {ai,team,offer}=scenario(seed,10000);
  team.id=school;
  A.opponentBonuses(ai,id,date,player);
  if(offer.bonus)amounts.push(offer.bonus);
 }
 return amounts;
}
for(const school of ['stanford','virginia']){
 assert(countAllowances(school).length<countAllowances('rival').length);
}
for(const school of ['tennessee','texas','michigan','indiana']){
 const amounts=countAllowances(school);
 assert(amounts.length>countAllowances('rival').length);
 assert(new Set(amounts).size>1);
}
let fitRoom=false;
for(let seed=1;seed<100&&!fitRoom;seed++){
 const {ai,team,offer}=scenario(seed,10000);
 team.years[2031]=250;
 A.opponentBonuses(ai,id,date,player);
 if(!offer.bonus)continue;
 fitRoom=true;
 assert(offer.bonus>=500&&offer.bonus<=1000);
 assert.equal(team.years[2031],250-offer.bonus/4);
}
assert(fitRoom);

// The net-price calculation must distinguish two full rides with different allowances.
const vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../recruit-season-ai'),'utf8')
 .replace('root.RecruitSeasonAI={init','root.RecruitSeasonAI={finish,init');
const context={Dynasty:{
 swimmerPreferences:()=>({aid:80,swimming:10,academics:10,trainingShare:.75}),
 expectedDevelopment:()=>.5,academicFit:()=>.5
}};
context.window=context;
vm.runInNewContext(source,context);
const fullOffer=(bonus)=>({person:id,date,percent:100,cost:70000,amount:70000+bonus/4,bonus,status:'pending',reserved:[]});
const match=(bonus=0)=>{
 const teams=Object.fromEntries([['first',0],['second',bonus]].map(([team,b])=>[team,{
  id:team,offers:[fullOffer(b)],calls:{},commits:[],gaps:{},pool:10000,years:{2028:1,2029:1,2030:1,2031:1}
 }]));
 let wins=0;
 for(let seed=1;seed<100;seed++){
  const ai={random:seed,outsideSeed:seed,people:[{id}],teams:JSON.parse(JSON.stringify(teams)),decisions:{},log:[]};
  context.RecruitSeasonAI.finish({schools:{}},ai,id,date,{});
  if(ai.decisions[id]==='second')wins++;
 }
 return wins;
};
assert(match(8000)>match(),'an allowance can swing a full-scholarship comparison');
assert(match(2000)<99,'an allowance does not guarantee a win');
