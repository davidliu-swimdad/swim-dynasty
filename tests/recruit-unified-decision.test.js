'use strict';
const assert=require('assert'),ai=require('../recruit-season-ai.js');
const person={id:'p',name:'P',ranking2028:5,marks:[{event:'100 Free',seconds:49,date:'2026-01-01',course:'SCY'}]};
const school={id:'s',name:'Stanford'},base={s:{remaining26:10000,remaining27:100000,years:{2028:100000,2029:100000,2030:100000,2031:100000},pool:100000,gaps:{'100 Free':[55]},capacity:100}};
for(let seed=1;seed<=100;seed++){
 const data={schools:[school],people:[person]};const a=ai.init(data,base,{seed,player:null}),b=ai.init(data,base,{seed,player:'s'});const wa={recruitAI:a,commitments:{}},wb={recruitAI:b,commitments:{},recruitVisits:{p:[{school:'s',date:'2026-09-05'}]}};
 a.teams.s.calls.p=2;a.teams.s.offers.push({person:'p',cost:70000,amount:70000,percent:100,status:'pending',reserved:[]});a.contacts.p=[{school:'s',date:'2026-09-05'}];
 const ps={people:{s:{p:{offered:true,visit:'2026-09-05',cost:70000,percent:100,calls:2}}}};
 const ra=ai.tryDecision(wa,a,'p','2026-11-28',null),rb=ai.tryDecision(wb,b,'p','2026-11-28',ps);assert.equal(ra,rb,'same offer, team and seed must choose equally');if(rb==='s')assert(wb.commitments.s.p);if(rb==='outside')assert.equal(ps.people.s.p.offered,false);
}
// A player's offer alone must be considered and can release competing offers.
const data={schools:[school,{id:'t',name:'Texas'}],people:[person]},both={...base,t:structuredClone(base.s)};let a=ai.init(data,both,{seed:1,player:'s'}),w={recruitAI:a,commitments:{},recruitVisits:{p:[{school:'s',date:'2026-09-05'}]}};a.teams.t.offers.push({person:'p',cost:70000,amount:35000,percent:50,status:'pending',reserved:[]});let ps={people:{s:{p:{offered:true,visit:'2026-09-05',cost:70000,percent:100,calls:2}}}};assert.equal(ai.tryDecision(w,a,'p','2026-11-28',ps),'s');assert.equal(a.teams.t.offers[0].status,'released');assert.equal(a.teams.t.pool,135000);assert(w.commitments.s.p);
console.log('PASS shared player/opponent comparison, solo offers and release');
// Player-only offline saves use the same comparison and persist the outcome.
const vm=require('vm'),fs=require('fs'),mem=new Map(),ctx=vm.createContext({window:{},Date,URLSearchParams,localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)}});for(const f of ['coach-energy.js','recruit-season-ai.js','dynasty-state.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);const d=ctx.window.Dynasty;d.syncDate('2026-11-28');const player={people:{s:{p:{offered:true,visit:'2026-09-05',cost:70000,percent:100,calls:2}}}};const chosen=d.requestRecruitDecision(person,'s','Stanford','2026-11-28',player);assert(['s','outside'].includes(chosen));assert.equal(d.state().recruitSolo.decisions.p,chosen);if(chosen==='s')assert(d.state().commitments.s.p);else assert.equal(player.people.s.p.offered,false);
console.log('PASS standalone offline player decision persists');
vm.runInContext(fs.readFileSync('skills.js','utf8'),ctx);
const edited={academics:40,swimming:30,aid:20,region:10,trainingShare:.6};
d.editSwimmerPreferences(person,edited);
assert.equal(d.swimmerPreferences(person).academics,40);
// Recruiting evaluates the state it was given, without reloading another save.
const currentWorld=d.state();
currentWorld.profilePreferences.p={...edited,academics:25,swimming:45};
assert.equal(d.swimmerPreferences(person,currentWorld).academics,25);
assert.equal(d.swimmerPreferences(person).academics,40);
assert.throws(()=>d.editSwimmerPreferences(person,{...edited,aid:19}));
d.editSwimmerBase(person,{endurance:55,speed:65,technique:60});
d.editRecruitSkills(person,Object.fromEntries(ctx.window.DynastySkills.domains.map(k=>[k,12])));
assert.equal(d.state().profileBase.p.speed,65);
assert.equal(d.state().profileSkills.p.dolphin,12);
console.log('PASS edited recruit profile persists and validates weights');
// Project the entering class against eligible swimmers, using only marks known
// on the decision date; an already graduated swimmer cannot occupy a place.
const mark=(seconds,date='2026-01-01')=>({event:'100 Free',seconds,date,course:'SCY'});
const projectionWorld={schools:{s:{athletes:{fresh:{id:'fresh',openingYear:'Freshman',marks:[mark(48)]},senior:{id:'senior',openingYear:'Senior',marks:[mark(45)]},later:{id:'later',openingYear:'Freshman',marks:[mark(46,'2027-01-01')]}}}},commitments:{}};
const projected=d.recruitProjection(projectionWorld,{...person,entryYear:2028},'s','2026-11-28');
assert.equal(projected.ranked[0].rank,2);
assert(Math.abs(projected.opportunity-6/7)<1e-9);
console.log('PASS projected opportunity uses eligible roster and known marks');
const multiWorld={schools:{s:{athletes:{a:{id:'a',openingYear:'Freshman',marks:[mark(48),{...mark(59),event:'100 Breast'}]},b:{id:'b',openingYear:'Freshman',marks:[mark(50),{...mark(60),event:'100 Breast'}]}}}},commitments:{}};
const multi=d.recruitProjection(multiWorld,{id:'candidate',entryYear:2028,marks:[mark(47),{...mark(90),event:'100 Breast'}]},'s','2026-11-28');
assert.equal(multi.ranked[0].event,'100 Free','field competitiveness takes priority over a weak event');
assert.equal(multi.ranked[0].fieldRank,1);
console.log('PASS projected events prioritize strength against the NCAA field');
// Opponent NPC experience is saved inside its own AI world and does not mutate baseline inputs.
const coaches=[{id:'head',role:'head',capacity:60},{id:'npc',role:'assistant',capacity:60,assignment:'recruiting',ability:{recruiting:90},experience:{training:0,recruiting:0}}];const rosterBase={s:{...base.s,coaches}},opp=ai.init({schools:[school],people:[person]},rosterBase,{seed:7}),ow={recruitAI:opp,commitments:{}};ai.step(ow,'2026-06-15');const npc=opp.teams.s.coaches.find(c=>c.id==='npc');assert.equal(npc.experience.training,24);assert.equal(npc.experience.recruiting,1);assert.equal(coaches[1].experience.training,0);const roundtrip=JSON.parse(JSON.stringify(opp));assert.equal(roundtrip.teams.s.coaches[1].experience.recruiting,1);console.log('PASS opponent NPC category experience persists without mutating the baseline');
