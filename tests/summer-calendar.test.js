'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
const context=vm.createContext({Date,localStorage,window:{},CoachEnergy:{spend:()=>true}});
vm.runInContext(fs.readFileSync('dynasty-state.js','utf8'),context);
const d=context.window.Dynasty;
assert.equal(d.rest('2026-08-24'),true);assert.equal(d.rest('2026-08-31'),true);assert.equal(d.rest('2026-09-07'),false);assert.equal(d.rest('2027-08-30'),true);assert.equal(d.rest('2027-09-06'),true);
d.register({id:'stanford',roster:[{id:'s1',name:'A',discipline:'swimming'},{id:'s2',name:'B',discipline:'swimming'},{id:'d1',name:'Diver',discipline:'diving'}]});
for(let i=0;i<13;i++)assert.equal(d.advance().ok,true);
const schools=Object.values(d.state().schools);assert.equal(schools.length,16);
for(const s of schools){assert.equal(s.trained.length,11);assert.equal(s.rested.length,2)}
assert(d.factor('stanford')<1);
const swimmers=d.state().schools.stanford.athletes;assert.equal(Object.keys(swimmers).length,2);assert.equal(swimmers.s1.history.length,13);assert.equal(swimmers.s1.history.filter(h=>h.rest).length,2);assert.notEqual(d.athleteFactor('stanford','s1'),d.athleteFactor('stanford','s2'));assert.equal(d.athleteFactor('stanford','s1','2026-06-15'),1);
d.register({id:'texas',roster:[{id:'t1',name:'Late import',discipline:'swimming'}]});assert.equal(d.state().schools.texas.athletes.t1.history.length,13);d.register({id:'texas',roster:[{id:'t1',name:'Late import',discipline:'swimming'}]});assert.equal(d.state().schools.texas.athletes.t1.history.length,13);
console.log('PASS: 16 schools, shared summer calendar, two rest weeks and training effect');

// A 2028 recruit starts after the 2028 summer and participates the next summer.
d.commit('stanford',{id:'candidate',name:'New swimmer',marks:[{event:'100 Free',date:'2026-06-01',seconds:50,course:'SCY'},{event:'50 Free',date:'2027-01-01',seconds:22,course:'SCY'}]},{cost:70000,percent:100},'2026-10-01');
assert.equal(d.recruitsAt('stanford','2028-08-31').length,0);const r=d.recruitsAt('stanford','2028-09-01')[0];assert.equal(r.aid,70000);assert.equal(r.marks.length,1);assert.equal(d.recruitsAt('stanford','2032-03-01').length,1);assert.equal(d.recruitsAt('stanford','2032-09-01').length,0);
while(d.state().date<'2029-09-10')assert.equal(d.advance().ok,true);const rookie=d.state().schools.stanford.athletes['recruit-candidate'];assert(rookie);assert(rookie.history.length>0);assert(rookie.history.every(h=>h.date>='2028-09-01'));
console.log('PASS commitment entry date, known marks and later individual summer training');
