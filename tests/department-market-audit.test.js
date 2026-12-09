'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const open='2026-06-15';
function game(){
  const values=new Map();
  const localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
  const ctx=vm.createContext({window:{},localStorage,URLSearchParams});
  for(const file of ['staff-team.js','coach-energy.js','school-office.js','coach-finance.js','dynasty-state.js']){
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    Object.assign(ctx,ctx.window);
  }
  return ctx;
}
function signed(o,id,date=open){
  const x=o.initialize(id,date,{loss:8});
  o.accept(id,date);
  return x.school;
}
const cheap={salary:50000,budget:1200000,rank:1,commitments:5,continuity:90};
const morgan={kind:'free',id:'morgan'};

test('staff and recruiting protect the same overlapping four-year offers and class-specific buffer',()=>{
  const {CoachFinance:f}=game();
  const state={buffers:{virginia:{2028:19000,2030:12000}},people:{virginia:{
    signed:{entryYear:2028,percent:100,cost:80000,committed:true},
    pending:{entryYear:2030,percent:50,cost:70000,offered:true},
    lost:{entryYear:2029,percent:100,cost:90000,offered:true}
  }}};
  const world={commitments:{virginia:{signed:{entryYear:2028,aid:70000},ai:{entryYear:2029,aid:50000}}},
    revokedCommitments:{virginia:[{personId:'lost'}]}};
  const obligations=y=>f.scholarshipReserve('virginia',y,state,world);
  assert.deepEqual([2027,2028,2029,2030,2031,2032,2033,2034].map(obligations),[0,70000,120000,155000,155000,85000,35000,0]);
  assert.equal(f.classBuffer('virginia',2030,state),12000);
  assert.equal(f.classBuffer('virginia',2031,state),0);
  assert.equal(f.classBuffer('virginia',2030,{buffers:{virginia:12000}}),0);
});

test('salary room uses the actual effective week and every known four-year obligation',()=>{
  const {CoachFinance:f}=game();
  const years=[];
  const room=f.salaryRoom('2027-06-21',2033,y=>{years.push(y);return y===2026?-2000:y===2033?45000:90000});
  assert.equal(room,45000);
  assert(!years.includes(2026));
  assert(years.includes(2033));
  // Only seven days of payroll remain in the closing year, including leap-day effects.
  assert.equal(Math.round(f.salaryRoom('2028-06-08',2030,y=>y===2027?600:90000)),Math.floor(600*366/7));
});

test('an unmodeled class or a promise of ten recruits cannot buy a million dollars',()=>{
  const {SchoolOffice:o}=game();
  for(const [id,date] of [['virginia',open],['minnesota','2028-06-19']]){
    const {school}=o.initialize(id,date,{loss:8});
    const p={...school,budget:3000000,commitments:10,continuity:100};
    assert.equal(o.propose(id,date,p).status,'negotiating');
    const job=o.offerMarket(id,date,morgan,p,true);
    assert(o.interview(id,date,job.key).score<=0);
  }
  assert.equal(o.budgetAdjustment({components:[{name:'trust',met:true}]}),0);
});

test('pending departure or demotion cannot create a phantom acting head',()=>{
  const {AssistantTeam:a,SchoolOffice:o}=game();
  a.ensure('michigan',[{id:'a',role:'assistant',title:'associate'},{id:'b',role:'assistant',title:'associate'}]);
  signed(o,'michigan');
  a.fire('michigan','a',open);
  a.setTerms('michigan','b',open,'assistant',70000,0);
  o.dismiss('michigan',open,'misconduct');
  assert.equal(o.headAt('michigan','2026-06-22').id.startsWith('vacant:'),true);
});

test('expired contract and carried searches generate no new-year buyout',()=>{
  const {SchoolOffice:o}=game();
  for(const [id,date,resolve] of [['virginia',open,'2026-07-13'],['michigan','2027-06-01','2027-06-29']]){
    o.initialize(id,date,{loss:8});
    const unlikely={...cheap,salary:500000,budget:3000000,rank:40,commitments:0,continuity:0};
    for(let n=0;n<3;n++)o.propose(id,date,unlikely);
    o.compromise(id,date);
    o.onWeek(id,resolve,{});
    o.resolveSearch(id,resolve);
    assert.equal(o.get(id,o.period(resolve)).terminationPay,0);
  }
});

test('a recruited head keeps their identity on the next move; cancelling a replacement restores the sitting contract',()=>{
  const {SchoolOffice:o}=game();
  for(const id of ['stanford','michigan','minnesota'])signed(o,id);
  const accepted=(id,date,candidate,terms,after=false)=>{
    const p=o.offerMarket(id,date,candidate,terms,after);
    return o.decideMarket(id,date,p.key);
  };
  const hire=accepted('stanford',open,morgan,cheap);
  const current=o.headAt('stanford',hire.start);
  const next=accepted('michigan',hire.start,{kind:'head',team:'stanford',id:current.id},cheap,true);
  assert.equal(next.key,hire.key,'personal credit survives school changes');
  o.withdrawHire('michigan',hire.start,next.key,'coach');
  assert.equal(o.credit(hire.key),80);
  const second=accepted('stanford','2027-06-07',{kind:'head',team:'minnesota',id:'player'},cheap,true);
  assert(second.start);
  o.withdrawHire('stanford','2027-06-07',second.key,'school');
  assert.equal(o.contractAt('stanford',hire.start).salary,cheap.salary);
});

test('a cross-school hire updates both payroll and the shared coaching calendar after save restore',()=>{
  const {AssistantTeam:a,SchoolOffice:o,CoachEnergy:e,CoachFinance:f,localStorage}=game();
  const profiles=[
    {name:'Associate',position:'Associate Head Coach'},
    {name:'Assistant',position:'Assistant Coach'},
    {name:'Diving',position:'Assistant Diving Coach'}
  ];
  e.selectTeam('minnesota',profiles);
  const c=a.active('minnesota',open).find(x=>x.title==='associate');
  assert.equal(a.active('minnesota',open).length,2);
  signed(o,'virginia');
  o.dismiss('virginia',open,'performance');
  const interviewDay='2026-07-13';
  const offer=o.offerMarket('virginia',interviewDay,{kind:'staff',team:'minnesota',id:c.id},cheap);
  o.interview('virginia',interviewDay,offer.key);
  const appointment=o.selectFinalist('virginia',interviewDay);
  assert.equal(appointment.start,'2027-06-21');
  assert.equal(appointment.terminationPay,0);
  assert.equal(o.get('virginia',2026).terminationPay,180000);
  const reopened=game();
  for(const k of [a.key,o.key,e.key])reopened.localStorage.setItem(k,localStorage.getItem(k));
  reopened.SchoolOffice.advanceMarket(appointment.start,{});
  assert.equal(reopened.SchoolOffice.headAt('virginia',appointment.start).name,c.name);
  assert.equal(reopened.AssistantTeam.active('minnesota',appointment.start).length,1);
  assert.equal(Math.round(reopened.CoachFinance.summary('minnesota',appointment.start,1).payroll),71557);
  reopened.CoachEnergy.selectTeam('minnesota',profiles);
  assert(reopened.CoachEnergy.spendGroup(appointment.start,24));
  assert(!reopened.CoachEnergy.hours(appointment.start).some(p=>p.id===c.id));
  assert.equal(f.summary('virginia',appointment.start,0).budget,1200000);
});

test('a late school-office error rolls back the date, payroll experience and training hours',()=>{
  const {Dynasty:d,CoachEnergy:e,SchoolOffice:o,AssistantTeam:a,localStorage}=game();
  d.selectSchool('virginia');
  e.selectTeam('virginia',[{name:'Assistant',position:'Assistant Coach'}]);
  signed(o,'virginia');
  const keys=[d.key,e.key,o.key,a.key];
  const before=keys.map(k=>localStorage.getItem(k));
  const original=o.onWeek;
  o.onWeek=(...args)=>{original(...args);throw Error('Simulated late save failure')};
  assert.throws(()=>d.advance(),/Simulated late save failure/);
  assert.deepEqual(keys.map(k=>localStorage.getItem(k)),before);
  o.onWeek=original;
  assert.equal(d.advance().date,'2026-06-22');
});
