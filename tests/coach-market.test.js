'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage=new Map(),localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const ctx=vm.createContext({window:{},localStorage,URLSearchParams});
for(const path of ['staff-team.js','school-office.js']) vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
const {SchoolOffice:o,AssistantTeam:a}=ctx.window;
const open='2026-06-15',terms={salary:50000,budget:1200000,rank:1,commitments:5,continuity:90};
for(const school of ['texas','stanford','usc','virginia','michigan']){
 o.initialize(school,open,{loss:8});o.accept(school,open);
}
const free={kind:'free',id:'morgan'};
let offer=o.offerMarket('texas',open,free,{...o.contractAt('texas',open),salary:179000});
assert.equal(o.decideMarket('texas',open,offer.key).status,'declined','savings do not cover immediate severance');
offer=o.offerMarket('texas',open,free,terms);
const hire=o.decideMarket('texas',open,offer.key);
assert.equal(hire.start,'2026-06-22');
assert.equal(hire.terminationPay,176548);
assert.equal(o.contractAt('texas',open).salary,180000);
assert.equal(o.contractAt('texas',hire.start).salary,50000);
const candidate={kind:'head',team:'stanford',id:'player'};
offer=o.offerMarket('usc',open,candidate,terms);
const future=o.decideMarket('usc',open,offer.key);
assert.equal(future.start,'2027-06-21');
assert.equal(o.headAt('stanford','2027-06-14').id,'player');
offer=o.offerMarket('virginia',open,candidate,terms);
assert.throws(()=>o.decideMarket('virginia',open,offer.key),/scheduled/);
o.advanceMarket(future.start,{schoolTrust:[],commitments:{}});
assert.equal(o.get('stanford',2027).replacementSearch,true);
assert.equal(o.contractAt('usc',future.start).salary,50000);
a.ensure('michigan',[{role:'assistant',id:'a'}]);
offer=o.offerMarket('virginia',open,{kind:'staff',team:'michigan',id:'a'},terms);
const promoted=o.decideMarket('virginia',open,offer.key);
assert(a.active('michigan','2027-06-14').some(c=>c.id==='a'));
assert(!a.active('michigan',promoted.start).some(c=>c.id==='a'));
assert.equal(o.market('virginia').hires.length,1);
o.withdrawHire('virginia',open,promoted.key,'coach');
assert.equal(o.credit(promoted.key),80);
assert(a.active('michigan',promoted.start).some(c=>c.id==='a'));
o.withdrawHire('usc',open,future.key,'school');
assert.equal(o.credit('school:usc'),80);
assert.equal(o.headAt('stanford',future.start).id,'player');
assert.equal(o.dismiss('michigan',open,'misconduct').terminationPay,0);
assert.equal(o.dismiss('virginia',open,'performance').terminationPay,180000);
o.initialize('ucla',open,{loss:8});o.accept('ucla',open);
o.withdrawHire('texas',open,hire.key,'coach');
offer=o.offerMarket('ucla',open,free,terms,true);
const renewal=o.decideMarket('ucla',open,offer.key);
assert.equal(renewal.start,'2027-06-21');
assert.equal(renewal.terminationPay,0);

// Two employed finalists for one post; the later, better offer wins.
for(const id of ['cal','indiana','tennessee']){
 o.initialize(id,open,{loss:8});o.accept(id,open);
}
const first=o.offerMarket('cal',open,{kind:'head',team:'indiana',id:'player'},{...terms,salary:120000});
const second=o.offerMarket('cal',open,{kind:'head',team:'tennessee',id:'player'},terms);
assert.throws(()=>o.selectFinalist('cal',open),/Interview/);
const firstInterview=o.interview('cal',open,first.key);
assert.equal(o.interview('cal','2026-06-22',first.key).date,open);
assert(o.interview('cal',open,second.key).score>firstInterview.score);
assert.equal(o.market('cal').hires.length,0);
assert.equal(o.selectFinalist('cal',open).key,second.key);
assert.equal(o.market('cal').offers.find(o=>o.key===first.key).status,'not-selected');
assert.equal(o.credit(first.key),100);
assert.equal(o.market('cal').hires.length,1);
