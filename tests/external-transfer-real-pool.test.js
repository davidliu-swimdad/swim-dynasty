'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const storage=new Map(),c={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
c.window=c;vm.createContext(c);
for(const file of ['coach-energy','coach-finance','school-office','dynasty-state'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),c);
const D=c.Dynasty;storage.set(D.key,JSON.stringify({version:1,date:'2027-06-14',activeSchool:'demo',schools:{}}));
const pool=Array.from({length:8},(_,i)=>({id:'real-'+i,name:'Candidate '+i,entryYear:i===7?2027:2025,originalSchool:'Example',rosterGrade:'SO',rosterYear:'2026-27',seenSeasons:['30'],marks:[{event:'100 Free',seconds:50,date:'2026-12-01',relay:false},{event:'200 Free',seconds:105,date:'2028-01-01',relay:false}]}));
D.registerTransferFunding({schools:[],externalTransferPool:pool});assert(D.advance().ok);
const portals=Object.values(D.state().transferPortal);assert.equal(portals.length,6);
for(const p of portals){assert.equal(p.simulatedPortal,true);assert.equal(p.source.originalSchool,'Example');assert.equal(p.source.marks.length,1);assert.equal(p.source.marks[0].date,'2026-12-01');assert(p.entryYear<2027)}
assert.equal(Object.keys(JSON.parse(storage.get(D.key)).transferPortal).length,6);
console.log('PASS real outside pool, season eligibility, dates, simulated status and save');
