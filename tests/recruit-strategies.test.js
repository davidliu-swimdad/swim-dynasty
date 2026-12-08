'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({window:{},localStorage:{getItem:()=>null,setItem:()=>{}},Date,URLSearchParams});
for(const f of ['coach-energy.js','dynasty-state.js','recruit-season-ai.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const ai=ctx.window.RecruitSeasonAI;
const data={schools:[{id:'s',name:'Test'}],people:Array.from({length:25},(_,i)=>({id:'p'+i,ranking2028:i+1,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]}))};
const base={s:{remaining26:100000,remaining27:100000,years:{2028:100000,2029:100000,2030:100000,2031:100000},pool:100000,gaps:{'100 Free':[55]},capacity:190}};
function run(strategy,money=100000){let b=JSON.parse(JSON.stringify(base));b.s.remaining26=money;let world={recruitAI:ai.init(data,b,{seed:42,strategy}),commitments:{}};for(const date of ['2026-06-15','2026-06-22','2026-06-29','2026-07-06'])ai.step(world,date);return world.recruitAI.teams.s}
let baseline=run('baseline'),broad=run('broad'),focus=run('focus');
assert(Object.values(broad.calls).reduce((a,b)=>a+b,0)>Object.values(baseline.calls).reduce((a,b)=>a+b,0));
assert(Object.values(broad.calls).every(n=>n<=2));
assert(Object.values(focus.calls).some(n=>n>2));
assert(Object.values(focus.calls).every(n=>n<=4));
assert.equal(focus.remaining26,100000);
let tight=run('focus',0);assert(Object.values(tight.calls).reduce((a,b)=>a+b,0)>1);assert.equal(tight.remaining26,0);
let restored=JSON.parse(JSON.stringify(focus));assert.equal(restored.strategy,'focus');
console.log('PASS: strategy breadth, repeated follow-up, budget and serialization');
for(const t of [baseline,broad,focus])for(const week of Object.values(t.workWeeks))for(const coach of t.coaches)assert((week.work[coach.id]||0)+(week.visits?8:0)<=coach.capacity,'recruiting must fit individual coach hours');
