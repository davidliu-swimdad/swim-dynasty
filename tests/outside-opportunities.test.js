'use strict';
const assert=require('node:assert/strict'),ai=require('../recruit-season-ai.js');
const data={schools:[],schoolCosts:{},people:Array.from({length:200},(_,i)=>({id:'p'+i,name:'P'+i,ranking2028:i+1,marks:[]}))};
function run(){const world={recruitAI:ai.init(data,{}, {seed:42,player:null})};for(const date of ['2026-09-07','2026-09-14','2026-09-21','2026-09-28','2026-10-05','2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-23'])ai.step(world,date);return world.recruitAI}
const a=run(),b=run();assert.deepEqual(a.decisions,b.decisions);const count=Object.values(a.decisions).filter(x=>x==='outside').length;assert(count>0&&count<200);assert(a.log.every(x=>x.team==='outside'&&x.kind==='outside-opportunity'));assert(Object.keys(a.decisions).length<200);
console.log('PASS: outside outcomes can arise without modeled offers and are reproducible');
