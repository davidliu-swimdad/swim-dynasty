'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=fs.readFileSync('auto-play.js','utf8');
for(const world of [null,{date:'2026-06-22'},{activeSchool:'demo'},{activeSchool:'georgia'}]){
 const ctx={window:{addEventListener(){}},URLSearchParams,location:{search:'',replace:url=>ctx.redirect=url},document:{documentElement:{lang:'zh'},addEventListener(){}},
 localStorage:{getItem:()=>JSON.stringify(world)},SchoolOffice:{departure:(team,date)=>team==='demo'&&date>='2026-06-15'?{reason:'nonrenewal'}:null}};
 vm.runInNewContext(fs.readFileSync('career-gate.js','utf8'),ctx);
 const demo=world?.activeSchool!=='georgia';
 assert.equal(ctx.redirect,demo?'index.html':undefined);
 assert.equal(vm.runInNewContext(src.slice(src.indexOf('function demoDeparture'),src.indexOf('async function loadBundle'))+'!!demoDeparture()',ctx),demo);
}
