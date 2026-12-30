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
const beforeOffer=D.state();
for(const [base,bonus] of [[50000.005,0],[50000,1500.005]]){
 assert.throws(()=>D.offerTransfer(target,'demo',D.state().date,base,70000,100000,bonus),/precision/);
 assert.deepEqual(D.state(),beforeOffer);
}
assert.equal(D.currency.add(0.1,0.2),0.3);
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

// A legacy swimmer can transfer twice while the source entry date is still
// missing. Exercise the real packed save path, rather than only the live portal.
const legacyDate='2029-06-14',departedOn='2028-09-01',originalArrival='2027-09-01',newArrival='2028-09-01';
const marks=[{event:'100 Free',seconds:50,date:'2027-05-01',relay:false}];
const history=[{date:'2028-09-04',rest:false,delta:0.001,fatigue:10}];
function legacyPair(id,from,arrivalOn,extra={}){
 const person={id,personId:id,name:'Synthetic '+id,entryYear:2025,arrivalOn,committedOn:arrivalOn,transferFrom:from,aid:40000,marks,...extra};
 const athlete={id,name:person.name,arrivalOn,marks,history,...('entryDate' in extra?{entryDate:extra.entryDate}:{}),...('departedOn' in extra?{departedOn:extra.departedOn}:{})};
 return {person,athlete};
}
const originalHop=legacyPair('two-hop','outside',originalArrival,{departedOn});
const finalHop=legacyPair('two-hop','stanford',newArrival);
const explicit=legacyPair('explicit','stanford',newArrival,{entryDate:'2025-08-20'});
const unmatched=legacyPair('unmatched','stanford',newArrival);
unmatched.athlete.arrivalOn=originalArrival;
const notTransfer=legacyPair('not-transfer',undefined,newArrival);
const invalidYear=legacyPair('invalid-year','stanford',newArrival,{entryYear:'2025'});
const rosterDated=legacyPair('dated','outside',newArrival);
rosterDated.athlete.entryDate='2025-08-25';
const pairs=[rosterDated,finalHop,explicit,unmatched,notTransfer,invalidYear];
const legacy={version:1,date:legacyDate,activeSchool:'cal',schools:{
 stanford:{athletes:{'two-hop':originalHop.athlete},trained:[],rested:[]},
 cal:{athletes:Object.fromEntries(pairs.map(({athlete})=>[athlete.id,athlete])),trained:[],rested:[]}},
 commitments:{stanford:{'two-hop':originalHop.person},cal:Object.fromEntries(pairs.map(({person})=>[person.id,person]))}};
storage.set(D.key,D.serialize(legacy));
w=D.state();
const transferred=w.schools.cal.athletes['two-hop'],term=w.commitments.cal['two-hop'];
assert.equal(w.commitments.stanford['two-hop'].entryDate,'2025-09-01');
assert.equal(term.entryDate,'2025-09-01');
assert.equal(transferred.entryDate,'2025-09-01');
assert(D.eligible(transferred,legacyDate,null));
assert(!D.eligible(transferred,'2029-06-15',null));
assert(D.recruitsAt('cal',legacyDate,w).some(a=>a.id==='two-hop'));
assert(!D.recruitsAt('cal','2029-06-15',w).some(a=>a.id==='two-hop'));
assert.equal(term.aid,40000);assert.equal(term.arrivalOn,newArrival);
assert.equal(JSON.stringify(transferred.marks),JSON.stringify(marks));
assert.equal(JSON.stringify(transferred.history),JSON.stringify(history));
assert.equal(w.commitments.cal.dated.entryDate,'2025-08-25');
assert.equal(w.schools.cal.athletes.explicit.entryDate,'2025-08-20');
assert.equal(w.commitments.cal.explicit.entryDate,'2025-08-20');
assert.equal(w.commitments.cal.unmatched.entryDate,'2025-09-01');
for(const id of ['unmatched','not-transfer','invalid-year'])assert.equal(w.schools.cal.athletes[id].entryDate,undefined);
for(const id of ['not-transfer','invalid-year'])assert.equal(w.commitments.cal[id].entryDate,undefined);
console.log('PASS two-hop legacy packed save and migration safeguards');
