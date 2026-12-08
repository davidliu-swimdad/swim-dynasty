'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},ctx=vm.createContext({window:{},localStorage,Date});
vm.runInContext(fs.readFileSync('coach-energy.js','utf8'),ctx);ctx.CoachEnergy=ctx.window.CoachEnergy;vm.runInContext(fs.readFileSync('dynasty-state.js','utf8'),ctx);const e=ctx.CoachEnergy,d=ctx.window.Dynasty;
e.selectTeam('stanford',[{name:'Head',position:'Head Coach'},{name:'A',position:'Assistant Coach'},{name:'B',position:'Assistant Coach'}]);const week='2026-06-15';for(let i=0;i<10;i++)assert(e.reserveVisit('p'+i,'2026-06-20'));assert(d.advance().ok);let rows=Array.from(e.hours(week));assert.deepEqual(rows.map(c=>c.used),[24,24,24]);assert.deepEqual(rows.map(c=>c.hosting),[8,8,8]);assert.deepEqual(rows.map(c=>c.used+c.hosting),[32,32,32]);assert.equal(e.remaining(week),84);assert.equal(d.state().date,'2026-06-22');
console.log('PASS: calendar settles 24 training hours per coach and one 8-hour group visit');
