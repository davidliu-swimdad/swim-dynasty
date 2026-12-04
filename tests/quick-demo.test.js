'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),dump:()=>JSON.stringify([...m])}};
const localStorage=store(),sessionStorage=store();localStorage.setItem('swim-dynasty-unified-v1',JSON.stringify({version:1,date:'2027-03-01',schools:{}}));const before=localStorage.dump();
const context=vm.createContext({window:{},localStorage,sessionStorage,location:{search:'?quick=1'},URLSearchParams,Date});for(const file of ['coach-energy.js','coach-finance.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);context.CoachEnergy=context.window.CoachEnergy;const d=context.window.Dynasty;d.syncDate('2026-09-28');context.window.CoachEnergy.selectTeam('demo',[]);assert.equal(d.advance().date,'2026-10-05');context.window.CoachFinance.spend('demo','2026-09-28','travel',100);assert.equal(localStorage.dump(),before);assert.equal(d.state().date,'2026-10-05');
for(const f of ['index.html','en.html'])assert.match(fs.readFileSync(f,'utf8'),/training\.(zh|en)\.html\?quick=1/);
console.log('PASS quick demo advances one week without writing the main save');
