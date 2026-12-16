'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const items=new Map(),localStorage={getItem:k=>items.get(k)||null,setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)};
const ctx=vm.createContext({window:{},localStorage,Date,URLSearchParams});
for(const file of ['staff-team.js','coach-energy.js','school-office.js','coach-finance.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const {AssistantTeam:a,CoachEnergy:e,SchoolOffice:o,CoachFinance:f}=ctx.window;
const staff=[{name:'Head',position:'Head Coach'},{name:'Associate',position:'Associate Head Coach'},{name:'Assistant',position:'Assistant Coach'}];
e.selectTeam('test',staff);let cs=a.active('test','2026-06-15');const associate=cs.find(c=>c.title==='associate'),assistant=cs.find(c=>c.title==='assistant');assert(associate&&assistant);assert.equal(associate.salary,95000);assert.equal(a.proficiency(associate,'training'),.85);assert.equal(a.annualPayroll('test',2026),165000);
assert.throws(()=>a.setTerms('test',assistant.id,'2026-06-15','associate',100000,0));a.setTerms('test',assistant.id,'2026-06-15','associate',100000,30000);assert.equal(a.active('test','2026-06-15').find(c=>c.id===assistant.id).salary,70000);assert.equal(a.active('test','2026-06-22').find(c=>c.id===assistant.id).salary,100000);assert.equal(a.annualPayroll('test',2027),195000);assert(a.annualPayroll('test',2026)<195000);const third=a.hire('test','2026-06-15',70000);assert.throws(()=>a.setTerms('test',third.id,'2026-06-22','associate',95000,30000));assert.equal(f.summary('test','2027-06-15',3).payroll,265000);
// Raise the associate's ability to exercise the school's preference for retaining the interim.
let raw=JSON.parse(items.get(a.key));let c=raw.test.assistants.find(x=>x.id===associate.id);c.ability={training:100,recruiting:100,management:100};items.set(a.key,JSON.stringify(raw));
o.initialize('test','2026-06-15',{loss:2});for(let i=0;i<3;i++)o.propose('test','2026-06-15',{salary:500000,budget:3000000,rank:40,commitments:0,continuity:0});o.compromise('test','2026-06-15');assert.equal(o.headAt('test','2026-06-15').id,'player');assert.equal(o.headAt('test','2026-06-22').sourceId,associate.id);items.set('swim-dynasty-unified-v1',JSON.stringify({date:'2026-06-22'}));e.selectTeam('test',staff);assert.equal(e.roster().filter(x=>x.id===associate.id).length,0,'interim does not also occupy assistant slot');assert(e.spendGroup('2026-06-22',24));assert.equal(a.active('test','2026-06-22').find(x=>x.id===associate.id).experience.training,24,'interim gains experience');assert.throws(()=>o.resolveSearch('test','2026-07-06'));const chosen=o.resolveSearch('test','2026-07-13');assert.equal(chosen.id,'promoted:'+associate.id);assert.equal(o.headAt('test','2026-07-20').id,chosen.id);assert(!a.active('test','2026-07-20').some(x=>x.id===associate.id));
console.log('PASS associate pay, dated promotion, capacity, interim appointment, experience and school decision');

// A pre-booked visit follows the interim appointment without charging the same person twice.
e.selectTeam('other',staff);const otherAssociate=a.active('other','2026-06-15').find(c=>c.title==='associate');assert(e.reserveVisit('visit','2026-07-04',0));o.initialize('other','2026-06-15',{loss:2});for(let i=0;i<3;i++)o.propose('other','2026-06-15',{salary:500000,budget:3000000,rank:40,commitments:0,continuity:0});o.compromise('other','2026-06-15');items.set('swim-dynasty-unified-v1',JSON.stringify({date:'2026-06-22'}));e.selectTeam('other',staff);const hours=e.hours('2026-06-29');assert.equal(hours.find(c=>c.id==='head').hosting,8);assert(!hours.some(c=>c.id===otherAssociate.id));assert.equal(o.resolveSearch('other','2026-07-13').id,'external:other:2026-07-13','school selects higher rated external coach');assert.equal(o.headAt('other','2026-07-20').id,'external:other:2026-07-13');assert(a.active('other','2026-07-20').some(c=>c.id===otherAssociate.id),'interim remains associate after external hire');

// Existing saves retain their historic pay and can reduce salaries even during a budget shortfall.
e.selectTeam('legacy',staff);const savedCoach=a.active('legacy','2026-06-15').find(c=>c.title==='assistant');a.setTerms('legacy',savedCoach.id,'2026-06-15','assistant',60000,-50000);assert.equal(a.active('legacy','2026-06-15').find(c=>c.id===savedCoach.id).salary,70000);assert.equal(a.active('legacy','2026-06-22').find(c=>c.id===savedCoach.id).salary,60000);assert.equal(a.annualPayroll('legacy',2027),155000);
// A selected interim cannot be removed or demoted before the appointment takes effect.
e.selectTeam('pending',staff);const pending=a.active('pending','2026-06-15').find(c=>c.title==='associate');o.initialize('pending','2026-06-15',{loss:2});for(let i=0;i<3;i++)o.propose('pending','2026-06-15',{salary:500000,budget:3000000,rank:40,commitments:0,continuity:0});o.compromise('pending','2026-06-15');assert.throws(()=>a.fire('pending',pending.id,'2026-06-15'),/interim/);assert.throws(()=>a.setTerms('pending',pending.id,'2026-06-15','assistant',70000,100000),/interim/);
// If there is no associate, the incumbent is visibly retained until the school appoints an external coach.
const lone=[{name:'Head',position:'Head Coach'},{name:'Assistant',position:'Assistant Coach'}];e.selectTeam('fallback',lone);o.initialize('fallback','2026-06-15',{loss:2});for(let i=0;i<3;i++)o.propose('fallback','2026-06-15',{salary:500000,budget:3000000,rank:40,commitments:0,continuity:0});o.compromise('fallback','2026-06-15');assert.equal(o.get('fallback',2026).interimFallback,true);assert.equal(o.headAt('fallback','2026-06-22').id,'player');assert.equal(o.resolveSearch('fallback','2026-07-13').id,'external:fallback:2026-07-13');
// Search and interim identity remain continuous when a season boundary occurs mid-search.
e.selectTeam('carry',staff);const interim=a.active('carry','2026-06-15').find(c=>c.title==='associate');o.initialize('carry','2027-06-01',{loss:2});for(let i=0;i<3;i++)o.propose('carry','2027-06-01',{salary:500000,budget:3000000,rank:40,commitments:0,continuity:0});o.compromise('carry','2027-06-01');o.onWeek('carry','2027-06-21',{commitments:{},schoolTrust:[]});assert.equal(o.headAt('carry','2027-06-21').sourceId,interim.id);assert.equal(o.get('carry',2027).replacementSearch,true);assert.equal(o.resolveSearch('carry','2027-06-29').id,'external:carry:2027-06-29');assert.equal(o.headAt('carry','2027-07-05').id,'external:carry:2027-06-29');
console.log('PASS shortfall reductions, pending interim protection, no-associate fallback and cross-season search');

// A performance search can begin under the old annual agreement but conclude
// under the new one. The player must still lose control on the effective date.
const crossing='performance-carry',weak={projection:{rank:40},trust:{score:50,coachScore:50}};
e.selectTeam(crossing,staff);
o.initialize(crossing,'2027-05-03',null);o.accept(crossing,'2027-05-03');
o.observe(crossing,'2027-05-03',weak);
o.meeting(crossing,'2027-05-03','rank','plan');
o.observe(crossing,'2027-05-31',weak);
assert.equal(o.get(crossing,2026).searchIncumbent,'player');
o.onWeek(crossing,'2027-06-21',{commitments:{},schoolTrust:[]});
assert.equal(o.get(crossing,2027).carriedSearchFrom,2026);
const crossed=o.resolveSearch(crossing,'2027-06-28');
assert.equal(crossed.start,'2027-07-05');
assert.equal(o.departure(crossing,'2027-07-04'),null);
assert.equal(o.departure(crossing,'2027-07-05')?.reason,'performance');
assert.equal(o.headAt(crossing,'2027-07-05').id,crossed.id);
