'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');

for(const lang of ['zh','en'])test('one read per replay, roster changes and complete results in '+lang,async()=>{
 const html=fs.readFileSync('training.'+lang+'.html','utf8');
 function block(begin,end){
  const a=html.indexOf(begin),b=html.indexOf(end,a);
  assert(a>=0&&b>a,begin);
  return html.slice(a,b);
 }
 let reads=0,memberReads=0,headReads=0,clock=0;
 const dateFor=n=>new Date(Date.parse('2026-06-15')+604800000*n).toISOString().slice(0,10);
 const world={date:dateFor(64),version:1,schools:{stanford:{athletes:{
  senior:{openingYear:'Senior'},retained:{openingYear:'Senior',fifthYear:true},
  moved:{openingYear:'Freshman',departedOn:'2026-08-16'}
 }}},commitments:{stanford:{visitor:{id:'transfer',name:'Transfer',entryYear:2026,
  entryDate:'2026-09-01',arrivalOn:'2027-08-16',committedOn:'2027-08-16',marks:[]}}}};
 const roster=Object.keys(world.schools.stanford.athletes).map(id=>({id,name:id,year:world.schools.stanford.athletes[id].openingYear}));
 const events=['50 Free','100 Free','200 Free'];
 const snapshot={id:'stanford',roster,results:roster.flatMap(({id})=>events.map((event,i)=>({id,event,seconds:(i+1)*24,date:'2026-02-01'}))),
  commitments:[{entryYear:2027,athleteId:'2027',name:'First year'}]};
 const main={inert:true},progress={};
 const ctx=vm.createContext({
  snapshot,start:dateFor(0),events,raceEvents:new Set(events),names:{},document:{querySelector:()=>main},
  el:()=>progress,performance:{now:()=>clock+=45},setTimeout:fn=>queueMicrotask(fn),
  localStorage:{getItem:key=>{if(key==='swim-dynasty-unified-v1'){reads++;return JSON.stringify(world)}return null}},
  gameStorage:{getItem:()=>{memberReads++;return '{}'}},
  SchoolOffice:{headAt(){headReads++;return {ability:{training:75}}}}
 });
 ctx.window=ctx;
 vm.runInContext(fs.readFileSync('dynasty-state.js','utf8'),ctx);
 vm.runInContext([
  block('const types=', 'function weeklyTrainingAdvice('),
  block('function snapshotWeek(', 'function difference('),
  block('function summerRest(', "el('advance').onclick="),
  'var game=newSave();game.training=autoTraining(game);',
  'const groupTotal=g=>Object.values(g.load).reduce((s,n)=>s+n,0);',
  'function training(){return game.training} function groupPlans(){return compileTraining(game.training)}',
 ].join('\n'),ctx);
 await ctx.restoreTraining();
 assert.equal(reads,1);
 assert.equal(memberReads,1);
 assert.equal(main.inert,false);
 assert.equal(progress.hidden,true);
 assert.match(progress.textContent,/2027-09-06/);
 assert.equal(ctx.game.week,64);
 const weekly=ctx.game.weekly;
 const trained=Array.from({length:64},(_,i)=>i+1).filter(w=>!ctx.Dynasty.rest(dateFor(w-1)));
 assert.deepEqual(Object.keys(weekly).map(Number),trained);
 assert.equal(headReads,trained.length);
 for(const w of trained){
  for(const event of events){
   const people=Array.from(weekly[w][event],r=>r.id);
   assert(people.includes('retained'));
   assert.equal(people.includes('senior'),dateFor(w-1)<'2027-06-15');
   assert.equal(people.includes('moved'),dateFor(w-1)<'2026-08-16');
  }
 }
 assert(ctx.game.athletes.retained.base.speed>50);
 assert.deepEqual(roster.map(a=>a.id).sort(),['fixed-2027','retained','transfer']);
 assert(!('senior' in ctx.game.training.assignment));
 const saved=JSON.stringify(weekly);
 ctx.catchUpTraining();
 assert.equal(JSON.stringify(weekly),saved);
 assert.equal(roster.length,3);
 world.date=dateFor(65);
 world.schools.stanford.athletes.retained.departedOn=world.date;
 ctx.catchUpTraining();
 assert.equal(reads,3,'each new action reads fresh dates and decisions');
 assert.equal(ctx.game.week,65);
 assert.deepEqual(roster.map(a=>a.id).sort(),['fixed-2027','transfer']);
});

