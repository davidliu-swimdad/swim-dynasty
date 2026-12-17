'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('training.zh.html','utf8');const fn=html.slice(html.indexOf('function retentionDecisions(){'),html.indexOf('function addEnrolledRecruits(date,'));
const roster=[{id:'fifth',year:'5th Year'},{id:'senior',year:'Senior'},{id:'retained',year:'Senior'}],ids=roster.map(a=>a.id),game={training:{assignment:{fifth:0,senior:0,retained:0}}};
const ctx=vm.createContext({window:{},localStorage:{getItem:()=>null},roster,ids,game,snapshot:{id:'stanford'},gameStorage:{getItem:()=>JSON.stringify({members:{stanford:{retained:{retention:'retain'}}}})}});vm.runInContext(fs.readFileSync('dynasty-state.js','utf8'),ctx);ctx.Dynasty=ctx.window.Dynasty;vm.runInContext(fn,ctx);
ctx.removeGraduated('2026-06-15');assert(ids.includes('fifth'));ctx.removeGraduated('2027-06-15');assert(!ids.includes('fifth'));assert(!ids.includes('senior'));assert(ids.includes('retained'));ctx.removeGraduated('2028-06-15');assert(!ids.includes('retained'));roster.push({id:'new',year:'Freshman',entryDate:'2028-09-01'});ids.push('new');ctx.removeGraduated('2032-03-01');assert(ids.includes('new'));ctx.removeGraduated('2032-06-15');assert(!ids.includes('new'));
console.log('PASS fifth-year opening roster, elected retention and recruit graduation');
