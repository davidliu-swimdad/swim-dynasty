'use strict';
// Pass a JSON array of extracted season packs on stdin.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const events=['50 Free','100 Breast','200 Back','200 Fly','400 IM','500 Free','1650 Free'];
const focuses=['start','turn','dolphin','exchange','Free','Back','Breast','Fly'];
for(const pack of JSON.parse(fs.readFileSync(0,'utf8'))){
 const storage=new Map();
 const sandbox={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
 sandbox.window=sandbox;
 vm.createContext(sandbox);
 for(const name of ['staff-team','coach-energy','school-office','skills','dynasty-state','ncaa-2029']){
  vm.runInContext(fs.readFileSync(name+'.js','utf8'),sandbox);
 }
 const {Dynasty:game,DynastySkills:skills,CoachEnergy:hours,Ncaa2029:meet}=sandbox;
 const id=pack.id;
 game.register(pack);
 game.selectSchool(id);
 hours.selectTeam(id,pack.staff||[]);
 const swimmers=Object.values(game.state().schools[id].athletes).filter(a=>
  /^(Fr\.|Freshman|1st Year|So\.|Sophomore|2nd Year|Jr\.|Junior|3rd Year)$/.test(a.openingYear)&&a.marks?.some(m=>m.event==='100 Free')).slice(0,4);
 assert.equal(swimmers.length,4,id);
 for(let week=0;week<72;week++){
  const world=game.state();
  const {date}=world;
  const domain=focuses[Math.floor(week/9)];
  if(!game.rest(date)){
   for(const swimmer of swimmers)game.planSkills(id,date,'head',domain,0,swimmer.id);
   if(world.schools[id].researchNotes?.[domain]>=4)game.planSkills(id,date,'head',domain,4,'');
  }
  assert(game.advance().ok);
 }
 const roster=game.state().schools[id].athletes;
 const team=swimmers.map(a=>({id:a.id,name:a.name,times:{'100 Free':a.marks.find(m=>m.event==='100 Free').seconds}}));
 const trained=team.map(a=>({...a,skills:roster[a.id].skills}));
 const lineup={'400 Free Relay':team.map(a=>a.id)};
 const relay=people=>meet.settle([{id,name:pack.name,swimmers:people}],id,lineup).events['400 Free Relay'][0].cs;
 const gains=events.map(event=>Number(skills.seconds(trained[0].skills,event).toFixed(3)));
 const max=Object.fromEntries(focuses.map(f=>[f,100]));
 assert(skills.seconds(max,'1650 Free')<2);
 assert(skills.seconds({exchange:100},'50 Free')===0);
 assert(skills.seconds({Breast:100},'100 Fly')===0);
 const summary={}, split={};
 const progress=[];
 for(let i=1;i<=12;i++){
  skills.research(summary,'coach','coach','turn',8,0,false);
  if([1,2,4,12].includes(i))progress.push(Number(skills.level(summary.research.coach.turn).toFixed(2)));
 }
 for(let i=0;i<96;i++)skills.research(split,'coach','coach','turn',1,0,false);
 assert.equal(summary.research.coach.turn,split.research.coach.turn);
 console.log(JSON.stringify({id,events,gains,relay:(relay(team)-relay(trained))/100,reviewHours:[8,16,32,96],progress}));
}
