'use strict';
const assert=require('node:assert/strict');
const strategy=require('../coach-strategy');
const previous={budget:2000000,rank:8,commitments:2};
const opening=strategy.opening();
const cut=strategy.recommend(opening,{budget:1950000,rank:3,commitments:4},previous);
assert.deepEqual(cut,{recruit:'broad',training:'race',management:'economize',research:'pause'});
assert.equal(opening.management,'retain');
assert.deepEqual(strategy.opening('stanford'),strategy.opening('tennessee'));
assert.deepEqual(strategy.opponent('texas',37),strategy.opponent('texas',37));
const staff=[{id:'recruiter',ability:{recruiting:90,training:60}},{id:'trainer',ability:{recruiting:60,training:90}},
 {id:'leaving',end:'2027-08-01',ability:{recruiting:100,training:100}}];
assert.deepEqual(strategy.staffPlan({...opening,management:'reinforce'},staff),[['recruiter','recruiting'],['trainer','balanced']]);
assert.deepEqual(strategy.staffPlan(cut,staff),[['recruiter','balanced'],['trainer','balanced']]);
const fs=require('node:fs'),vm=require('node:vm');
const saved=new Map(),context={CoachStrategy:strategy,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}};
context.window=context;
vm.runInNewContext(fs.readFileSync('school-office.js','utf8'),context);
const office=context.SchoolOffice;
const draft=office.opening('stanford','2026').school;
assert.equal(office.get('stanford',2026),null);
const accepted=office.propose('stanford','2026-06-15',draft);
assert.equal(accepted.status,'signed');
assert.equal(office.get('stanford',2026).coachStrategy.management,'retain');


 // Explicit autoplay recruitment survives the player coach's inherited style.
 for(const choice of ['focus','broad','adaptive','baseline']){
  for(const style of ['title','growth','cautious','flex'])
   assert.equal(strategy.effectiveRecruitment({recruit:choice},style,true),choice);
 }
 // Opponents and spectator-controlled teams keep their head-coach defaults.
 assert.equal(strategy.effectiveRecruitment({recruit:'focus'},'growth',false),'broad');
 assert.equal(strategy.effectiveRecruitment({recruit:'broad'},'title',false),'focus');
 assert.equal(strategy.effectiveRecruitment({recruit:'adaptive'},'cautious',false),'baseline');
 assert.equal(strategy.effectiveRecruitment({recruit:'broad'},'flex',false),'broad');
