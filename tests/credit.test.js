'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
function game(){
 const data=new Map(),c={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
 c.window=c;vm.createContext(c);
 for(const name of ['coach-energy','dynasty-state'])vm.runInContext(fs.readFileSync(name+'.js','utf8').replace('return {swimmerPreferences,','return {adjustRecruitLedger,closeCredit,swimmerPreferences,'),c);
 c.SchoolOffice={budget:()=>2000000,trust:()=>({coachScore:88}),headAt:()=>({id:'coach'})};
 c.CoachEnergy.selectTeam('stanford',[]);
 const D=c.Dynasty,date='2028-07-17';
 const x={...D.state(),date,activeSchool:'stanford',recruitAI:{entryYear:2030,teams:{stanford:{remaining26:17190,remaining27:500000,pool:100000,years:{2030:200000}}}},transferContacts:{k:{stanford:{count:1}}},transferPortal:{k:{name:'Test',entryYear:2026,from:'cal',openedOn:date,offers:{cal:{amount:50000,fullCost:50000},stanford:{amount:73158.75,fullCost:97545,reserved:73158.75}}}}};
 data.set(D.key,JSON.stringify(x));return {D,date,E:c.CoachEnergy};
}
test('credit uses trust and head hours, covers only current shortage and restores next-year hold',()=>{
 const {D,E,date}=game();
 assert.equal(D.creditLimit(59,2000000,8),0);
 assert.equal(D.creditLimit(100,2000000,8),100000);
 assert.equal(D.financeTransfer('stanford','k',date,2,1500),null);
 assert.equal(D.financeTransfer('stanford','k',date,4,1500,[17190,26000]),null);
 assert.equal(E.remaining(date),60);
 assert.equal(D.financeTransfer('stanford','k',date,4,1500).principal,8696.25);
 assert.equal(D.financeTransfer('stanford','k',date,4,1500),null);
 assert.equal(E.remaining(date),56);
 const x=D.state(),t=x.recruitAI.teams.stanford,b=x.credit.stanford[2028];
 assert.equal(t.remaining26,0);assert.equal(t.remaining27,465417.5);
 assert.equal(x.transferPortal.k.offers.stanford.reserved,99045);
 D.adjustRecruitLedger(x,'stanford',y=>y===2028,-5000);
 assert.equal(b.debt,3696.25);assert.equal(t.remaining26,0);
 D.adjustRecruitLedger(x,'stanford',y=>y===2028,-10000);
 assert.equal(b.debt,0);assert.equal(t.remaining26,6303.75);assert.equal(t.remaining27,474113.75);
});
test('unpaid bridge carries once, with no new assumption of released money',()=>{
 const {D,date}=game();D.financeTransfer('stanford','k',date,4,0);
 const x=D.state(),b=x.credit.stanford[2028],t=x.recruitAI.teams.stanford;
 D.closeCredit(x,'2029-06-18');D.closeCredit(x,'2029-06-25');
 assert.equal(b.debt,0);assert.equal(b.carry,7196.25);assert.equal(b.log.length,2);
 assert.equal(t.remaining27,468417.5);
});
test('visits and operating expenses consume one shared line, with a single future hold',()=>{
 const {D,E,date}=game(),id='stanford',quote=(amount,reason)=>D.expenseQuote(D.state(),id,date,2,amount,null,reason);
 for(const reason of ['payroll','equipment','travel','visits','aid','support','other','retention'])assert.equal(quote(20190,reason).principal,3000);
 for(const n of [0,NaN,Infinity,-1,23191])assert.equal(quote(n,'visits'),null);
 assert.equal(D.financeExpense(id,date,2,20190,[17190,2999],'visits'),null);
 assert.equal(D.financeExpense(id,'2028-07-18',2,20190,null,'visits'),null);
 assert.equal(E.remaining(date),60);
 assert.equal(D.financeExpense(id,date,2,20190,null,'visits').principal,3000);
 assert.equal(quote(20190,'travel'),null);
 assert.equal(quote(23191,'payroll'),null);
 assert.equal(E.remaining(date),58);
 const x=D.state(),t=x.recruitAI.teams[id];
 assert.equal(t.remaining27,497000);assert.equal(t.remaining26,20190);assert.equal(t.pool,100000);
 D.adjustRecruitLedger(x,id,y=>y===2028,-5000);
 assert.equal(t.remaining26,22190);assert.equal(t.remaining27,500000);
});
test('transfer preview separates cash, principal and future scholarship',()=>{
 const {D,date}=game(),x=D.state(),o=x.transferPortal.k.offers.stanford;
 Object.assign(o,{amount:65000,fullCost:70000});
 const q=D.creditQuote(x,'stanford','k',date,2,0,[2000,8000]);
 assert.deepEqual([q.cash,q.principal,q.next],[2000,3000,8000]);
 assert.equal(x.credit?.stanford,undefined);
});
