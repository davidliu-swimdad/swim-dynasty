'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const team='stanford',mark={event:'100 Free',date:'2027-03-01',seconds:48,course:'SCY'};
function fixture(fixed,seed){
 const id=fixed?'fixed-entrant':'senior',year=fixed?2031:2027,date=year+'-06-21';
 const athlete={id,name:'Fixture swimmer',...(fixed?{entryDate:'2027-09-01'}:{openingYear:'Senior'}),marks:[mark],history:[]};
 const records=new Map([['swim-dynasty-unified-v1',JSON.stringify({version:1,date,activeSchool:team,retentionSeed:seed,
  schools:{[team]:{athletes:{[id]:athlete},baselineAwards:{[id]:{amount:50000,fullCost:70000}}}}})]]);
 const ctx={localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)},
  CoachEnergy:{trainingHours:24,spend:()=>true,week:d=>d,assistantCount:()=>0}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['coach-finance.js','dynasty-state.js','ncaa-2029.js','school-evidence.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
 const school={id:team,name:'Stanford',roster:fixed?[]:[{id,name:athlete.name,discipline:'swimming',year:'Senior'}],history:fixed?[]:[{id,...mark}],
  recruits2027:fixed?[{id:'entrant',name:athlete.name,marks:[mark]}]:[]};
 return {ctx,id,year,date,school};
}
for(const fixed of [false,true]){
 const outcomes=new Set();
 for(let seed=1;seed<=200&&outcomes.size<2;seed++){
  const {ctx,id,year,date,school}=fixture(fixed,seed),{Dynasty:D,CoachFinance:F,SchoolEvidence:E}=ctx;
  const has=(day,season,arrivals,state={})=>E.swimmers(school,D.state(),state,day,season,arrivals).some(p=>p.id===id);
  const meet=(year+1)+'-03-20';
  for(const mode of [false,true])assert.equal(has(meet,year,mode),false,'unconfirmed fifth year must not count');
  const decision=D.inviteFifthYear(team,id,date,50000,{});
  outcomes.add(decision.accepted);assert.equal(decision.cost,decision.accepted?50000:0);
  const world=D.state(),athlete=world.schools[team].athletes[id];
  assert.equal(D.eligible(athlete,meet),decision.accepted);
  assert.equal(F.scholarshipReserve(team,year,{},world),decision.cost);
  assert.equal(F.scholarshipReserve(team,year+1,{},world),0);
  for(const mode of [false,true]){
   assert.equal(has(meet,year,mode),decision.accepted,(fixed?'fixed entrant':'opening senior')+' must follow the saved fifth-year decision');
   assert.equal(has((year+2)+'-03-20',year+1,mode),false,'fifth year must not create a sixth year');
  }
 }
 assert.equal(outcomes.size,2,'test both acceptance and decline');
}
const {ctx,id,year,school}=fixture(true,1),{Dynasty:D,SchoolEvidence:E}=ctx;
const visible=(date,season,include)=>E.swimmers(school,D.state(),{},date,season,include).some(p=>p.id===id);
assert.equal(visible('2027-08-30',2027,false),false);
assert.equal(visible('2027-08-30',2027,true),true);
assert.equal(visible('2027-09-01',2027,false),true);
console.log('PASS accepted and declined fifth-year projection, opening and fixed cohorts, aid and arrival boundaries');
