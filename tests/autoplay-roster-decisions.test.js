'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function scenario(seed){
 const records=new Map(),events=[];
 const context={localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)},
  CoachEnergy:{trainingHours:24,spend:()=>true,week:date=>date,assistantCount:()=>0},
  PlaytestFocus:'stanford',PlaytestTrace:event=>events.push(event)};
 context.window=context;
 const date='2027-06-21',team='stanford',id='senior';
 const athlete={id,name:'Senior',openingYear:'Senior',marks:[{event:'100 Free',date:'2027-03-01',seconds:48}],history:[]};
 records.set('swim-dynasty-unified-v1',JSON.stringify({version:1,date,activeSchool:team,retentionSeed:seed,
  schools:{stanford:{athletes:{senior:athlete},baselineAwards:{senior:{amount:50000,fullCost:70000}}}}}));
 vm.createContext(context);
 for(const file of ['coach-finance.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 return {D:context.Dynasty,F:context.CoachFinance,date,team,id,events};
}
const outcomes=new Set();
for(let seed=1;seed<=200&&outcomes.size<2;seed++){
 const {D,F,date,team,id}=scenario(seed);
 const candidate=D.fifthYearCandidates(team,date,{})[0];
 assert.equal(candidate.aid,50000);
 assert.throws(()=>D.inviteFifthYear(team,id,date,49999,{}),/budget/);
 const decision=D.inviteFifthYear(team,id,date,50000,{});
 outcomes.add(decision.accepted);
 assert.equal(decision.hours,2);
 const world=D.state(),swimmer=world.schools.stanford.athletes[id];
 assert.equal(D.eligible(swimmer,date),decision.accepted);
 assert.equal(F.scholarshipReserve(team,2027,{},world),decision.cost);
 assert.equal(F.scholarshipReserve(team,2028,{},world),0);
 assert.throws(()=>D.inviteFifthYear(team,id,date,50000,{}),/budget/);
}
assert.equal(outcomes.size,2);
for(const selected of [true,false]){
 const {D,team,id,events}=scenario(11);
 const world=D.state();
 world.schools[team].athletes[id].openingYear='Junior';
 // An actual accepted invitation is exercised above; use the promise action below on an eligible swimmer.
 const context={localStorage:{getItem:()=>JSON.stringify(world),setItem:(k,v)=>{if(k==='swim-dynasty-unified-v1')Object.assign(world,JSON.parse(v))},removeItem(){}},
  CoachEnergy:{trainingHours:24,spend:()=>true,week:d=>d},CoachFinance:{key:'finance'},
  PlaytestFocus:team,PlaytestTrace:event=>events.push(event)};
 context.window=context;
 vm.runInNewContext(fs.readFileSync('dynasty-state.js','utf8'),context);
 const game=context.Dynasty;
 assert.equal(game.relationshipAction(team,id,world.date,'promise').cost,0);
 game.syncDate('2028-02-21');
 game.recordMajorLineup(team,'conference','2028-02-21',[id],[{relay:false,entries:selected?[id]:[]}]);
 assert.equal(events.length,1);
 assert.equal(events[0].status,selected?'kept':'broken');
 game.recordMajorLineup(team,'conference','2028-02-21',[id],[]);
 assert.equal(events.length,1);
}

for(const [action,expectedHours,expectedCost,expectedGain] of [['talk',1,0,2],['support',2,2500,4],['team',4,15000,2]]){
 const team='stanford',id='swimmer',date='2027-03-01';
 let world={version:1,date,activeSchool:team,schools:{stanford:{athletes:{
  [id]:{id,name:'Swimmer',openingYear:'Junior',loyalty:90,marks:[],history:[]}
 }}}};
 let spent=0;
 const context={localStorage:{getItem:k=>k==='swim-dynasty-unified-v1'?JSON.stringify(world):null,
  setItem:(k,value)=>{if(k==='swim-dynasty-unified-v1')world=JSON.parse(value)},removeItem(){}},
  CoachEnergy:{trainingHours:24,assistantCount:()=>1,week:d=>d,spend:()=>true},
  CoachFinance:{key:'finance',spend:(team,date,kind,amount)=>{spent+=amount;return true}}};
 context.window=context;
 vm.runInNewContext(fs.readFileSync('dynasty-state.js','utf8'),context);
 const result=context.Dynasty.relationshipAction(team,id,date,action);
 assert.equal(result.hours,expectedHours);
 assert.equal(result.cost,expectedCost);
 assert.equal(spent,expectedCost);
 assert.equal(result.gain,expectedGain);
 assert.equal(world.schools[team].athletes[id].loyalty,90+expectedGain);
}
