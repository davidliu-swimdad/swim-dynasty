'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const storage=new Map(),c={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
c.window=c;vm.createContext(c);
for(const file of ['coach-energy','coach-finance','school-office','dynasty-state'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),c);
const D=c.Dynasty;storage.set(D.key,JSON.stringify({version:1,date:'2027-06-14',activeSchool:'demo',schools:{demo:{athletes:{},trained:[],rested:[]}}}));
const pool=Array.from({length:8},(_,i)=>({id:'real-'+i,name:'Candidate '+i,entryYear:i===7?2027:2025,originalSchool:'Example',rosterGrade:'SO',rosterYear:'2026-27',seenSeasons:['30'],marks:[{event:'100 Free',seconds:50,date:'2026-12-01',relay:false},{event:'200 Free',seconds:105,date:'2028-01-01',relay:false}]}));
D.registerTransferFunding({schools:[],externalTransferPool:pool});assert(D.advance().ok);
const portals=Object.values(D.state().transferPortal);assert.equal(portals.length,6);
for(const p of portals){assert.equal(p.simulatedPortal,true);assert.equal(p.source.originalSchool,'Example');assert.equal(p.source.marks.length,1);assert.equal(p.source.marks[0].date,'2026-12-01');assert(p.entryYear<2027)}
assert.equal(Object.keys(JSON.parse(storage.get(D.key)).transferPortal).length,6);
console.log('PASS real outside pool, season eligibility, dates, simulated status and save');

// An outside pool may have an entryYear without an entryDate (as above).
const target=portals[0].personId;
D.offerTransfer(target,'demo',D.state().date,70000,70000,100000,1500);
D.syncDate('2027-08-16');assert(D.advance().ok);
let w=D.state(),p=w.commitments.demo[target];
assert.equal(w.transferPortal[target].to,'demo');
assert.equal(p.entryDate,'2025-09-01');
assert.equal(p.arrivalOn,'2027-09-01');
assert.equal(p.aid,71500);
D.syncDate('2027-09-06');assert(D.advance().ok);
w=D.state();let athlete=w.schools.demo.athletes[p.id];
assert.equal(athlete.entryDate,'2025-09-01');
assert(D.eligible(athlete,'2029-06-14',null));
assert(!D.eligible(athlete,'2029-06-15',null));
assert(!D.recruitsAt('demo','2029-06-15',w).some(a=>a.id===p.id));
// Migration of an existing accepted/enrolled transfer preserves any explicit
// entry date, marks, award, arrival and training history; no new training is
// added after graduation.
const expectedHistory=JSON.stringify(athlete.history),expectedMarks=JSON.stringify(athlete.marks);
delete w.commitments.demo[target].entryDate;delete athlete.entryDate;
storage.set(D.key,JSON.stringify(w));
w=D.state();athlete=w.schools.demo.athletes[p.id];
assert.equal(w.commitments.demo[target].entryDate,'2025-09-01');
assert.equal(athlete.entryDate,'2025-09-01');
assert.equal(JSON.stringify(athlete.history),expectedHistory);
assert.equal(JSON.stringify(athlete.marks),expectedMarks);
assert.equal(w.commitments.demo[target].aid,71500);
D.syncDate('2029-06-18');assert(D.advance().ok);
assert.equal(JSON.stringify(D.state().schools.demo.athletes[p.id].history),expectedHistory);
// An explicitly dated fifth-year transfer retains its date and extra year.
w=D.state();w.commitments.demo[target].entryDate='2025-08-20';
w.commitments.demo[target].fifthYear=true;
athlete=w.schools.demo.athletes[p.id];athlete.entryDate='2025-08-20';athlete.fifthYear=true;
storage.set(D.key,JSON.stringify(w));
w=D.state();athlete=w.schools.demo.athletes[p.id];
assert.equal(w.commitments.demo[target].entryDate,'2025-08-20');
assert.equal(athlete.entryDate,'2025-08-20');
assert(D.eligible(athlete,'2029-06-15',null));
assert(!D.eligible(athlete,'2030-06-15',null));
console.log('PASS real outside transfer enrollment, graduation eligibility, legacy save repair');
