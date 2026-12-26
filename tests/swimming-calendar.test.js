'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{},localStorage:{getItem:()=>null},Date});
for(const file of ['coach-energy.js','recruit-season-ai.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const {Dynasty:d,RecruitSeasonAI:ai}=ctx.window;
for(const date of ['2026-08-17','2026-08-23','2026-12-18','2027-01-07','2027-02-07','2027-02-20']){
 assert(d.recruitingClosed(date));
 assert.throws(()=>d.recordManualAffinityCall({},'demo',date,'training'),/shutdown/);
}
for(const date of ['2026-08-16','2026-08-24','2026-11-09','2027-01-08','2027-02-21','2027-08-17'])assert(!d.recruitingClosed(date));
assert(d.recruitingClosed('2026-11-12',true));
assert(!d.recruitingClosed('2026-11-14',true));
const school={id:'cal',name:'California'},p={id:'a',name:'A',ranking2028:1,marks:[{event:'100 Free',seconds:48,date:'2026-01-01',course:'SCY'}]};
const w={commitments:{},recruitVisits:{},recruitAI:ai.init({schools:[school],people:[p],schoolCosts:{}},{cal:{remaining26:50000,remaining27:100000,years:{2028:200000},pool:200000,gaps:{'100 Free':[55]},capacity:190}},{seed:12,player:'stanford'})};
ai.step(w,'2026-08-17');
assert(!w.recruitAI.teams.cal.calls.a);
ai.step(w,'2026-08-24');
assert.equal(w.recruitAI.teams.cal.calls.a,1);
