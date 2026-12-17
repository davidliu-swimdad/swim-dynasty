'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');

const team='stanford',date='2026-06-15';
function open(db){
 const c={localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}};
 c.window=c;vm.createContext(c);
 for(const name of ['skills','coach-energy','dynasty-state'])vm.runInContext(fs.readFileSync(name+'.js','utf8'),c);
 c.CoachEnergy.selectTeam(team,[]);
 return c;
}
function play(prep,load,individual='',care=false){
 const db=new Map(),{Dynasty:d,CoachEnergy:clock}=open(db);
 d.register({id:team,roster:[{id:'a',name:'A',year:'Junior',discipline:'swimming'}]});
 d.selectSchool(team);
 const hours=clock.remaining(date);
 for(let h=0;h<prep;h+=2)assert.ok(d.planTraining(team,date));
 if(load)assert.ok(d.chooseTrainingLoad(team,date,load));
 if(individual)assert.ok(d.chooseTraining(team,date,'a',individual));
 assert.equal(hours-clock.remaining(date),prep);
 if(care){
  const w=d.state();w.schools[team].athletes.a.session={date,kind:'prevention'};
  db.set(d.key,d.serialize(w));
 }
 const reopened=open(db).Dynasty;
 assert.equal(reopened.state().schools[team].trainingLoad??'standard',load||'standard');
 assert.equal(reopened.advance().ok,true);
 const a=reopened.state().schools[team].athletes.a;
 return {plan:a.history[0].plan,delta:a.history[0].delta,fatigue:a.fatigue,strain:a.observations.strain};
}

test('preparation buys coaching quality, not hidden load',()=>{
 const base=play(2),extra=play(10),more=play(2,'increased'),both=play(10,'increased');
 assert.equal(base.plan,'standard');
 assert.equal(extra.plan,'standard');
 assert.equal(extra.strain,base.strain);
 assert.ok(extra.fatigue<base.fatigue);
 assert.ok(extra.delta>base.delta);
 assert.equal(more.plan,'push');
 assert.equal(both.plan,'push');
 assert.equal(both.strain,more.strain);
 assert.ok(more.strain>base.strain);
 assert.ok(more.fatigue>base.fatigue);
 assert.ok(both.fatigue<more.fatigue);
 assert.deepEqual(play(2,'increased','push'),more);
 assert.deepEqual(play(2,'increased','standard'),base);
 assert.equal(play(2,'increased','recover').plan,'recover');
 assert.equal(play(2,'increased','technique').plan,'technique');
 assert.equal(play(2,'increased','push',true).plan,'recover');
});

test('load changes honor the active school and week and preserve individual reviews',()=>{
 const db=new Map(),{Dynasty:d}=open(db);
 d.register({id:team,roster:['a','b'].map(id=>({id,name:id,year:'Junior',discipline:'swimming'}))});
 d.selectSchool(team);
 assert.ok(d.chooseTraining(team,date,'b','recover'));
 assert.ok(d.advance().ok);
 const now=d.state().date;
 assert.equal(d.chooseTrainingLoad(team,date,'increased'),false);
 assert.equal(d.chooseTrainingLoad('michigan',now,'increased'),false);
 assert.equal(d.chooseTrainingLoad(team,now,'unknown'),false);
 assert.ok(d.chooseTrainingLoad(team,now,'increased'));
 const club=d.state().schools[team];
 assert.equal(club.athletes.a.planCycle,undefined);
 assert.equal(club.athletes.b.planCycle.weeks,1);
 assert.equal(club.athletes.b.trainingChoice,'recover');
 assert.ok(d.advance().ok);
 assert.ok(d.chooseTrainingLoad(team,d.state().date,'increased'));
 assert.equal(d.state().schools[team].athletes.a.planCycle.weeks,1);
 assert.ok(d.chooseTrainingLoad(team,d.state().date,'standard'));
 assert.equal(open(db).Dynasty.state().schools[team].trainingLoad,'standard');
});

test('autoplay load survives a manual fork and spectator settings cannot overwrite it',async()=>{
 const bundle=await require('../bundle-import.js').read(new Blob([fs.readFileSync('packs/complete-16.zip')]));
 function playWorker(load,origin){
  let save;
  const c={WorkerGlobalScope:function(){},structuredClone,performance,console,postMessage(m){
   if(m.type==='error')throw Error(m.message);
   if(m.type==='fork')save=m.result;
  }};
  c.self=c;vm.createContext(c);
  c.importScripts=(...files)=>files.forEach(file=>vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file}));
  c.importScripts('auto-play-worker.js');
  c.onmessage({data:{bundle:structuredClone(bundle),focus:team,strategy:c.CoachStrategy.opening(),
   seed:11,targetWeek:1,takeover:team,trainingPlan:'prep',trainingLoad:load,origin}});
  assert.ok(save);
  const x=c.Dynasty.state(),club=x.schools[team];
  assert.equal(club.preparation.hours,10);
  assert.equal(club.trainingLoad,'increased');
  assert.ok(Object.values(club.athletes).some(a=>a.history.at(-1)?.plan==='push'));
  assert.equal(x.schools.michigan.trainingLoad,undefined);
  return save;
 }
 const save=playWorker('increased');
 playWorker('standard',save);
});

