'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
require('../skills.js');
const meet=require('../ncaa-2029.js');
const skills=global.DynastySkills;
const packs=JSON.parse(fs.readFileSync(0,'utf8'));
const teams=packs.map(pack=>{
 const by=new Map(pack.roster.filter(p=>p.discipline==='swimming').map(p=>[p.id,{id:p.id,name:p.name,times:{}}]));
 for(const m of pack.history||pack.results||[]){
  const p=by.get(m.id);
  if(p&&m.date&&m.date<='2026-06-15'&&(!m.course||m.course==='SCY')&&!m.flag&&(!m.relay||m.relayLeadOff)&&m.seconds>0)
   p.times[m.event]=Math.min(p.times[m.event]||Infinity,m.seconds);
 }
 return {id:pack.id,name:pack.name,swimmers:[...by.values()]};
});
const focuses=['start','turn','dolphin','exchange'];
function train(teams,concentrated){
 const world={};
 for(let week=0;week<24;week++)skills.research(world,'coach','coach',concentrated?'turn':focuses[week%4],4,0,false);
 const knowledge=Object.fromEntries(focuses.map(f=>[f,skills.knowledge(world,['coach'],f)]));
 const trained=teams.map(team=>({...team,swimmers:team.swimmers.map((p,i)=>{
  const athlete={...p,fatigue:30};
  for(let week=0;week<24;week++)skills.practice(athlete,focuses[(week+i)%4],knowledge[focuses[(week+i)%4]]);
  return athlete;
 })}));
 return {trained,knowledge};
}
const focus=train(teams,true), spread=train(teams,false);
const score=roster=>meet.settle(roster,roster[0].id,meet.automatic(roster[0])).events;
const baseline=score(teams), results=score(spread.trained), focused=score(focus.trained);
const lineupTrap={swimmers:[
 {id:'both',times:{'50 Back':24,'50 Breast':27}},
 {id:'back',times:{'50 Back':24.1}},
 {id:'breast',times:{'50 Breast':32}},
 {id:'fly',times:{'50 Fly':24}},
 {id:'free',times:{'50 Free':23}},
]};
assert.deepEqual(meet.automatic(lineupTrap)['200 Medley Relay'],['back','both','fly','free']);
for(const event of Object.keys(meet.relay)){
 const old=new Map(baseline[event].map(r=>[r.teamId,r]));
 const rows=results[event];
 assert(rows.length>0,event);
 const changed=rows.filter(r=>r.legs.join()!==old.get(r.teamId)?.legs.join());
 const replacements=changed.filter(r=>[...r.legs].sort().join()!==[...old.get(r.teamId).legs].sort().join());
 const moved=rows.filter(r=>r.place!==old.get(r.teamId)?.place);
 const mean=entries=>entries.reduce((n,r)=>n+old.get(r.teamId).cs-r.cs,0)/(100*entries.length);
 console.log(JSON.stringify({event,teams:rows.length,changed:changed.length,replacements:replacements.length,
  moved:moved.map(r=>[r.teamId,old.get(r.teamId)?.place,r.place]),focusedMoved:focused[event].filter(r=>r.place!==old.get(r.teamId)?.place).length,
  focus:mean(focused[event]),spread:mean(rows)}));
}
console.log(JSON.stringify({focus:focus.knowledge,spread:spread.knowledge}));
