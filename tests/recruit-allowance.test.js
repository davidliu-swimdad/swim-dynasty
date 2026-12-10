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
