'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),dump:()=>JSON.stringify([...m])}};
const localStorage=store(),sessionStorage=store();localStorage.setItem('swim-dynasty-unified-v1',JSON.stringify({version:1,date:'2027-03-01',schools:{}}));const before=localStorage.dump();
const context=vm.createContext({window:{},localStorage,sessionStorage,location:{search:'?quick=1'},URLSearchParams,Date});for(const file of ['coach-energy.js','coach-finance.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);context.CoachEnergy=context.window.CoachEnergy;const d=context.window.Dynasty;d.syncDate('2026-09-28');context.window.CoachEnergy.selectTeam('demo',[]);assert.equal(d.advance().date,'2026-10-05');context.window.CoachFinance.spend('demo','2026-09-28','travel',100);assert.equal(localStorage.dump(),before);assert.equal(d.state().date,'2026-10-05');
for(const f of ['index.html','en.html'])assert.match(fs.readFileSync(f,'utf8'),/training\.(zh|en)\.html\?quick=1/);
console.log('PASS quick demo advances one week without writing the main save');

// The demo is fictional; describe the explicit scoring step and localize only the generic player label.
const en=fs.readFileSync('training.en.html','utf8'),zh=fs.readFileSync('training.zh.html','utf8');
assert.match(en,/advance one week, then choose Simulate and score meet on the Meet tab/);
assert.match(zh,/推进一周后，在比赛页点击「模拟并结算比赛」/);
const label=zh.match(/CoachEnergy\.hours\(dateFor\(game\.week\)\)\.map\(c=>\(([^\n]+?)\)\+' '/)[1];
const display=vm.runInNewContext('(c)=>'+label);
assert.equal(display({role:'head',headIdentity:'player',name:'Head coach'}),'主教练');
assert.equal(display({role:'head',headIdentity:'coach-9',name:'Coach Morgan'}),'Coach Morgan');
assert.equal(display({role:'assistant',name:''}),'助教');
