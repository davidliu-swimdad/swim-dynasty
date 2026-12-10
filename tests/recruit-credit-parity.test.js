'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const {test}=require('node:test');

test('shared credibility affects offline contact quality and blocks the same visit before any expense',()=>{
 const storage=new Map(), c={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
 c.window=c;vm.createContext(c);
 for(const file of ['coach-energy','school-office','recruit-season-ai'])
  vm.runInContext(fs.readFileSync(file+'.js','utf8'),c);
 const {RecruitSeasonAI:R,SchoolOffice:S}=c;
 const team='virginia', date='2026-08-31', visit='2026-09-05';
 const p={id:'candidate',name:'Candidate',club:'Club A',ranking2028:80,marks:[{event:'100 Free',seconds:49,date:'2026-06-01',course:'SCY'}]};
 const data={schools:[{id:team,name:'Virginia'}],people:[p],schoolCosts:{}};
 const budget={remaining26:50000,remaining27:100000,years:{2028:100000,2029:100000,2030:100000,2031:100000},pool:100000,gaps:{'100 Free':[51]},capacity:90};
 const events=[
  {team,date:'2026-07-06',kind:'transfer-pressure',coach:'player'},
  {team,date:'2026-07-13',kind:'revoked',coach:'player',club:'Club A'}
 ];
 const world=(seed,schoolTrust)=>({date,schoolTrust,recruitAI:R.init(data,{[team]:budget},{seed})});
 const seed=Array.from({length:500},(_,i)=>i+1).find(i=>!R.acceptsVisit(world(i,events),i,team,p,visit));
 assert(seed);
 const open=world(seed,[]), restricted=world(seed,events);
 const ratio=S.recruitingTrust(team,date,restricted,p.club);
 assert(ratio<S.recruitingTrust(team,date,restricted,'Club B'));
 assert.equal(R.contactQuality(restricted,team,date,p,.8),.8*ratio);
 for(const x of [open,restricted]){
  x.date='2026-06-15';
  R.step(x,x.date);
  x.date='2026-08-31';
  R.step(x,x.date);
 }
 const clean=open.recruitAI.teams[team], penalized=restricted.recruitAI.teams[team];
 assert.equal(clean.calls[p.id],2);
 assert.equal(penalized.calls[p.id],2);
 assert(penalized.recruitingQuality[p.id]<clean.recruitingQuality[p.id]);
 assert.equal(clean.visits.length,1);
 assert.equal(clean.offers.length,1);
 assert.equal(penalized.visits.length,0);
 assert.equal(penalized.offers.length,0);
 assert.equal(penalized.remaining26,budget.remaining26);
 assert.equal(penalized.pool,budget.pool);
});
