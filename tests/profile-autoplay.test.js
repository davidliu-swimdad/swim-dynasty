'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('base abilities change actual autoplay times, preserve PB and survive takeover and reload',async()=>{
 const bundle=await require('../bundle-import.js').read(new Blob([fs.readFileSync('packs/complete-16.zip')]));
 function run(profileTemplates,origin){
  let save;
  const c={WorkerGlobalScope:function(){},structuredClone,performance,console,postMessage(m){
   if(m.type==='error')throw Error(m.message);
   if(m.type==='fork')save=m.result;
  }};
  c.self=c;vm.createContext(c);
  c.importScripts=(...files)=>files.forEach(file=>vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file}));
  c.importScripts('auto-play-worker.js');
  c.onmessage({data:{bundle:structuredClone(bundle),focus:'stanford',strategy:c.CoachStrategy.opening(),
   seed:11,targetWeek:1,takeover:'stanford',profileTemplates,origin}});
  assert.ok(save);
  return {save,c,roster:c.Dynasty.state().schools.stanford.athletes};
 }
 const before=run(),a=Object.values(before.roster).find(a=>a.marks?.some(m=>m.event==='50 Free'));
 const id=a.id,template={profileBase:{[id]:{speed:100}},profileTraits:{[id]:{developmentTraits:{potential:.88},learning:{Fly:1.3}}},
  profileCoaches:{stanford:{head:{ability:{training:75,management:75,recruiting:75,communication:99,raceStyle:'growth'},levels:Object.fromEntries(before.c.DynastySkills.domains.map(k=>[k,k==='Fly'?70:0]))}}}};
 const after=run(template),b=after.roster[id],date='2026-06-15';
 const time=(ctx,x)=>ctx.swimmerTimes(x,date)['50 Free'];
 assert.ok(time(after.c,b)>0);
 assert.equal(time(after.c,b),time(after.c,{...b,baseAttributes:undefined})*.9945);
 assert.equal(JSON.stringify(a.marks),JSON.stringify(b.marks));
 assert.equal(after.c.Dynasty.coachingStyle('stanford',date),'growth');
 const reopened=run({profileBase:{[id]:{speed:0}}},after.save),r=reopened.roster[id];
 assert.equal(r.baseAttributes.speed,100);
 assert.equal(reopened.c.Dynasty.developmentTrait(r,'potential'),.88);
 assert.equal(reopened.c.DynastySkills.fit(r,'Fly'),1.3);
 assert.equal(reopened.c.SchoolOffice.headAt('stanford',date).ability.communication,99);
 assert.equal(reopened.c.Dynasty.baseFactor(r,'50 Free'),.9945);
 console.log(a.name,time(before.c,a),time(after.c,b),time(reopened.c,r));
});

test('new manual games inherit profile defaults once, recruits carry traits through enrollment',()=>{
 const mem=new Map(),ctx={structuredClone,localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['school-office.js','staff-team.js','skills.js','dynasty-state.js']){
  vm.runInContext(fs.readFileSync(file,'utf8').replace('return {swimmerPreferences,','return {enroll,swimmerPreferences,'),ctx);
 }
 const D=ctx.Dynasty,coach={ability:{training:75,recruiting:75,management:75,negotiation:94},levels:{turn:60}};
 mem.set(D.defaultsKey,JSON.stringify({profileCoaches:{stanford:{head:coach,asst:coach}},
  profileSkills:{p:{turn:42}},profileBase:{p:{endurance:91}},profileTraits:{p:{developmentTraits:{recovery:.78},learning:{turn:1.42}}}}));
 D.register({id:'stanford',roster:[],commitments:[{entryYear:2027,athleteId:'p',name:'Recruit'}]});
 const x=D.state();
 ctx.AssistantTeam.ensure('stanford',[{id:'asst',role:'assistant'}]);
 assert.equal(ctx.AssistantTeam.active('stanford',x.date)[0].ability.negotiation,94);
 assert.equal(ctx.SchoolOffice.headAt('stanford',x.date).ability.negotiation,94);
 assert.ok(Math.abs(ctx.DynastySkills.level(x.research['stanford:player'].turn)-60)<1e-9);
 D.enroll(x,'2027-09-01');
 const a=x.schools.stanford.athletes['fixed-p'];
 assert.equal(a.baseAttributes.endurance,91);
 assert.equal(D.developmentTrait(a,'recovery'),.78);
 assert.equal(ctx.DynastySkills.fit(a,'turn'),1.42);
 assert.equal(a.skills.turn,42);
 a.skills.turn=51;D.enroll(x,'2027-09-08');
 assert.equal(a.skills.turn,51);
 assert.equal(x.profileSkills.p.turn,42);
 mem.set(D.key,D.serialize(x));mem.delete(D.defaultsKey);
 D.editAttributes(a,null,'stanford',{mind:{morale:87,confidence:65}},72);
 const saved=D.state().schools.stanford.athletes['fixed-p'];
 assert.equal(saved.skills.turn,51);
 assert.equal(saved.mind.morale,87);
 assert.equal(D.recruitAffinity(D.state(),saved,'stanford'),72);
 assert.equal(D.regionalFit({locationState:'CA'},'stanford',undefined,'far'),-.5);
 assert.equal(D.regionalFit({locationState:'CA'},'stanford',undefined,'neutral'),0);
});
