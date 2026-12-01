'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
const context=vm.createContext({Date,localStorage,window:{},CoachEnergy:{spend:()=>true}});
vm.runInContext(fs.readFileSync('dynasty-state.js','utf8'),context);
const d=context.window.Dynasty;
assert.equal(d.rest('2026-08-24'),true);assert.equal(d.rest('2026-08-31'),true);assert.equal(d.rest('2026-09-07'),false);assert.equal(d.rest('2027-08-30'),true);assert.equal(d.rest('2027-09-06'),true);
for(let i=0;i<13;i++)assert.equal(d.advance().ok,true);
const schools=Object.values(d.state().schools);assert.equal(schools.length,16);
for(const s of schools){assert.equal(s.trained.length,11);assert.equal(s.rested.length,2)}
assert(d.factor('stanford')<1);
console.log('PASS: 16 schools, shared summer calendar, two rest weeks and training effect');
