'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const engine=require('../recruit-season-ai.js');
const person={id:'p',name:'Fictional recruit',ranking2028:20,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]};
const date='2026-10-24',past='2026-09-05';
const schools=[['low','Ohio St'],['premium','Stanford'],['visit','Michigan']].map(([id,name])=>({id,name}));
const env={remaining26:10000,remaining27:100000,years:{2028:100000,2029:100000,2030:100000,2031:100000},pool:100000,gaps:{'100 Free':[55]},capacity:60};
function decide(seed,{includePremium=true,premiumAid=50000,player=null,deadline,viable=true,visitDay=false}={}){
 const ai=engine.init({schools,people:[person]},Object.fromEntries(schools.map(s=>[s.id,structuredClone(env)])),{seed,player});
 ai.groupCalendarPlanned=true;ai.teams.visit.calls.p=2;if(!viable)ai.teams.visit.pool=0;
 ai.contacts.p=[{school:'low',date:past},{school:'premium',date:visitDay?date:'2026-09-12'}];
 const offer=(amount)=>({person:'p',cost:70000,amount,percent:amount/700,status:'pending',date:past,reserved:[]});
 let playerState=null;
 for(const [id,amount] of [['low',70000],['premium',premiumAid]]){
  if(id==='premium'&&!includePremium)continue;
  if(id!==player){ai.teams[id].offers.push(offer(amount));continue;}
  playerState={people:{[id]:{p:{offered:true,visit:past,cost:70000,percent:amount/700,deadline}}}};
 }
 const world={recruitAI:ai,commitments:{}};
 return engine.tryDecision(world,ai,'p',date,playerState);
}
test('a costlier ranked offer cannot block waiting for a better-ranked school at the lowest net cost',()=>{
 const seeds=Array.from({length:32},(_,i)=>i+1).filter(seed=>decide(seed,{includePremium:false})===null);
 assert.ok(seeds.length>0,'control must produce a possible-visit wait');
 for(const seed of seeds){
  for(const player of [null,'low','premium'])assert.equal(decide(seed,{player}),null);
  assert.notEqual(decide(seed,{premiumAid:70000}),null,'tie at current best net cost retains the truly better rank');
  assert.notEqual(decide(seed,{player:'premium',deadline:'2026-10-26'}),null,'imminent deadline still takes precedence');
  assert.notEqual(decide(seed,{viable:false}),null,'an unfundable prospective offer does not trigger waiting');
  assert.equal(decide(seed,{premiumAid:70000,visitDay:true}),null,'a visit in progress still takes precedence');
 }
});
