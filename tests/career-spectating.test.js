'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function office(){
 const records=new Map(),context={CoachEnergy:{},localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}};
 context.window=context;
 vm.createContext(context);
 for(const file of ['school-office.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 return context;
}
{
 const {SchoolOffice:S,Dynasty:D}=office();
 const date='2026-10-05',team='stanford';
 S.accept(team,'2026-06-15');D.selectSchool(team);D.syncDate(date);
 S.dismiss(team,date,'performance');
 assert.equal(S.departure(team,'2026-10-04'),null);
 assert.equal(S.departure(team,date).reason,'performance');
 assert(S.departure(team,date).settlement>0);
 assert.equal(D.advance().departure,true);
 S.takeControl(team,date);
 assert.equal(S.departure(team,date),null);
 assert.equal(S.headAt(team,date).id,'player');
}
{
 const {SchoolOffice:S}=office();
 const team='stanford',date='2027-06-21';
 S.accept(team,'2026-06-15');
 for(let i=0;i<3;i++)S.propose(team,date,{salary:500000,budget:3000000,rank:50,commitments:0,continuity:0});
 S.compromise(team,date);
 assert.equal(S.departure(team,date).reason,'nonrenewal');
 assert.equal(S.departure(team,date).settlement,0);
}
{
 const {SchoolOffice:S}=office();
 const team='stanford';
 const standings=Array.from({length:3},(_,i)=>({id:'team-'+i})).concat({id:team});
 S.accept(team,'2026-06-15');
 S.recordChampionship(2026,standings,'simulated-trials');
 assert.equal(S.renewalRank(team,2027).target,12);
 S.recordChampionship(2026,standings);
 const renewal=S.initialize(team,'2027-06-21',{loss:3,filled:2,unknown:0});
 assert.equal(renewal.school.rank,10);
 assert.equal(renewal.rankBasis.expected,4);
 assert.equal(S.renewalRank(team,2027,{},5).target,5);
 assert.equal(S.renewalRank(team,2027,{},8).source,'roster-projection');
 const signed=S.accept(team,'2027-06-21');
 assert.equal(signed.contract.rank,10);
 assert.equal(S.renewalRank(team,2028,{loss:6,filled:1,unknown:0}).rosterLoss,true);
 S.recordChampionship(2027,[{id:team}]);
 assert.deepEqual(Array.from(S.renewalRank(team,2028).positions,x=>x.rank),[1,4]);
 assert.equal(S.renewalRank(team,2028).target,8);
}

{
 const context=office();
 vm.runInContext(fs.readFileSync('coach-finance.js','utf8'),context);
 const world={recruitAI:{player:'stanford',entryYear:2028,teams:{stanford:{offers:[
  {status:'pending',amount:10000},{status:'released',amount:20000}
 ]}}}};
 assert.equal(context.CoachFinance.scholarshipReserve('stanford',2028,{},world),10000);
 assert.equal(context.CoachFinance.scholarshipReserve('stanford',2027,{},world),0);
 assert.equal(context.CoachFinance.scholarshipReserve('stanford',2032,{},world),0);
}
