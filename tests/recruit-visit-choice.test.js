'use strict';
const assert=require('node:assert/strict'),ai=require('../recruit-season-ai.js');
const teams=[{id:'louisville',name:'Louisville'},{id:'texas',name:'Texas'}],data={schools:teams,schoolCosts:{Louisville:{nonresident:70000},Texas:{nonresident:70000}},people:[{id:'top',name:'Candidate',ranking2028:11,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]}]},entry={remaining26:10000,remaining27:200000,pool:200000,years:{2028:200000,2029:200000,2030:200000,2031:200000},gaps:{'100 Free':[50]},capacity:100};
let counts={texas:0,louisville:0,none:0};for(let seed=1;seed<=120;seed++){let base={louisville:structuredClone(entry),texas:structuredClone(entry)},w={recruitAI:ai.init(data,base,{seed,player:null}),commitments:{}};for(const t of Object.values(w.recruitAI.teams))t.calls.top=2;ai.step(w,'2026-08-31');let visits=w.recruitAI.contacts.top||[];assert(visits.length<=1);counts[visits[0]?.school||'none']++}
assert(counts.texas>counts.louisville*2,JSON.stringify(counts));assert(counts.louisville>0,JSON.stringify(counts));console.log('PASS: top recruits compare simultaneous invitations, with preference and variation',counts);

// A targeted visit processed earlier must not displace the chosen group visit.
let selected=0;
for(let seed=1;seed<=120;seed++){
 const trace=[];global.PlaytestTrace=e=>trace.push(e);
 const w={recruitAI:ai.init(data,{louisville:structuredClone(entry),texas:structuredClone(entry)},{seed,player:null}),commitments:{}};
 w.recruitAI.groupCalendarPlanned=true;
 for(const t of Object.values(w.recruitAI.teams))t.calls.top=2;
 w.recruitAI.teams.texas.groupDates=['2026-09-26','2026-10-03'];
 w.recruitAI.teams.louisville.groupDates=['2026-09-05','2026-09-12'];
 ai.step(w,'2026-09-28');
 if(trace.some(e=>e.stage==='group-selected'&&e.school==='texas')){
  selected++;
  assert.deepEqual((w.recruitAI.contacts.top||[]).map(v=>v.school),['texas']);
 }
}
delete global.PlaytestTrace;
assert(selected>0,'the scenario must exercise a chosen group visit');
console.log('PASS: chosen group visit takes precedence over a competing targeted visit');
