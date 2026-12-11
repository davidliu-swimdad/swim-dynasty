'use strict';
self.window=self;
const records=new Map();
self.localStorage={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value),removeItem:key=>records.delete(key)};
importScripts('coach-strategy.js','staff-team.js','coach-energy.js','school-office.js','coach-finance.js','recruit-season-ai.js',
 'skills.js','dynasty-state.js','ncaa-2029.js','school-evidence.js','recruit-planning.js');

let data,state;
const school=()=>data.schools.find(item=>item.id===state.school);
const acc=new Set(['stanford','cal','virginia','nc-state','louisville']);
const sec=new Set(['alabama','florida','georgia','tennessee','texas']);
const bigTen=new Set(['indiana','michigan','minnesota','ohio-state','usc','wisconsin']);
const end='2029-09-10';
function select(id){
 state.school=id;
 state.date=Dynasty.state().date;
 Dynasty.selectSchool(id);
 CoachEnergy.selectTeam(id,school()?.staff||[]);
}
function start(bundle,focus,strategy,seed){
 data=bundle.recruiting;
 state={date:Dynasty.start,school:focus,members:{},people:{},buffers:{}};
 const packs=new Map(bundle.schools.map(({pack})=>[pack.id,pack]));
 const baseline={};
 for(const item of data.schools){
  Dynasty.register(packs.get(item.id)||item);
  select(item.id);
  state.members[item.id]=Object.fromEntries(Object.entries(initialAid()).map(([id,aid])=>[id,{aid,retention:'unknown'}]));
  baseline[item.id]={remaining26:budgetFor(2026).remaining,remaining27:budgetFor(2027).remaining,
   years:Object.fromEntries([2028,2029,2030,2031].map(year=>[year,budgetFor(year).remaining])),
   pool:releasedBudget(),gaps:Object.fromEntries(Object.entries(gaps()).map(([event,list])=>[event,list.map(row=>row.t)])),
   capacity:CoachEnergy.capacity(),coaches:CoachEnergy.roster()};
 }
 Dynasty.registerTransferFunding(data);
 select('demo');
 localStorage.setItem('swim-dynasty-recruit-v2',JSON.stringify(state));
 Dynasty.configureRecruitAI(RecruitSeasonAI.init(data,baseline,{seed,player:'demo',strategies:Object.fromEntries(data.schools.map(item=>[item.id,item.id===focus?strategy.recruit:CoachStrategy.opponent(item.id,seed).recruit]))}));
 const focusSchool=data.schools.find(item=>item.id===focus);
 SchoolOffice.initialize(focus,Dynasty.start,SchoolOffice.metrics(focusSchool,Dynasty.state(),state,Dynasty.start));
 const opening=SchoolOffice.accept(focus,Dynasty.start);
 for(const item of data.schools.filter(s=>s.id!==focus)){
  SchoolOffice.initialize(item.id,Dynasty.start,SchoolOffice.metrics(item,Dynasty.state(),state,Dynasty.start));
  SchoolOffice.accept(item.id,Dynasty.start);
 }
 return opening;
}
function applyStaff(focus,date,strategy){
 const acting=SchoolOffice.headAt(focus,date)?.sourceId;
 const staff=AssistantTeam.active(focus,date).filter(coach=>coach.id!==acting);
 const names=new Map(staff.map(coach=>[coach.id,coach.name]));
 const assignments=CoachStrategy.staffPlan(strategy,staff);
 for(const [id,assignment] of assignments)AssistantTeam.assign(focus,id,assignment);
 return assignments.map(([id,assignment])=>[names.get(id),assignment,staff.find(c=>c.id===id)?.title]);
}
function scheduleWork(focus,date,strategy,week){
 if(Dynasty.rest(date))return;
 const specialties=DynastySkills.domains;
 const domain=strategy.research==='focus'?(strategy.training==='development'?'turn':'exchange'):
  specialties[Math.floor(week/4)%specialties.length];
 const practice=strategy.training==='race'?'exchange':strategy.training==='development'?'turn':
  (strategy.research==='pause'?null:domain);
 const club=Dynasty.state().schools[focus];
 const athletes=Object.values(club.athletes||{}).filter(a=>Dynasty.eligible(a,date,state.members[focus]?.[a.id]));
 const ranked=athletes.filter(a=>a.marks?.length).sort((a,b)=>strategy.training==='development'?
  (b.entryDate||'').localeCompare(a.entryDate||'')||0:
  Math.min(...a.marks.filter(m=>m.event==='100 Free').map(m=>m.seconds))-
  Math.min(...b.marks.filter(m=>m.event==='100 Free').map(m=>m.seconds)));
 const athlete=ranked.slice(0,4).find(a=>a.skillFocus!==practice);
 select(focus);
 try{
  if(athlete&&practice)Dynasty.planSkills(focus,date,'head',practice,0,athlete.id);
  const plan=athlete&&practice?{name:athlete.name,domain:practice,strategy:strategy.training}:null;
  if(strategy.research==='pause')return {plan};
  if(domain!==practice){
   const trainee=ranked.find(a=>!a.skillFocus);
   if(trainee)Dynasty.planSkills(focus,date,'head',domain,0,trainee.id);
  }
  const hours=Math.min(2,Math.floor(club.researchNotes?.[domain]||0));
  if(!hours)return {plan};
  const coach=Dynasty.skillStaff(focus,date).slice(1).find(c=>c.assignment!=='recruiting')?.worker??'head';
  const available=CoachEnergy.hours(date);
  if(available.some(worker=>worker.remaining<CoachEnergy.trainingHours+(worker.id===coach?hours:0)))return {plan};
  Dynasty.planSkills(focus,date,coach,domain,hours,null,false);
  return {domain,hours,plan};
 }finally{select('demo')}
}
function swimmerTimes(athlete,date){
 const times={};
 for(const m of athlete.marks||[]){
  if(m.date<=date&&m.seconds>0&&(!m.course||m.course==='SCY')&&!m.flag&&(!m.relay||m.relayLeadOff))
   times[m.event]=Math.min(times[m.event]??Infinity,m.seconds);
 }
 const factor=Math.max(.97,1-(athlete.history||[]).filter(week=>week.date<date).reduce((total,week)=>total+week.delta,0));
 return Object.fromEntries(Object.entries(times).map(([event,time])=>[event,time*factor]));
}
function meet(world,date,focus,kind){
 const group=[acc,sec,bigTen].find(league=>league.has(focus));
 const teams=data.schools.filter(item=>kind==='ncaa'||group?.has(item.id)).map(item=>({
  id:item.id,name:item.name,swimmers:Object.values(world.schools[item.id].athletes||{})
   .filter(athlete=>Dynasty.eligible(athlete,date,state.members[item.id]?.[athlete.id]))
   .map(athlete=>({id:athlete.id,name:athlete.name,skills:athlete.skills,times:swimmerTimes(athlete,date)}))
 }));
 const cuts=kind==='ncaa'?Ncaa2029.qualifyingTimes(teams):{};
 const lineups=new Map();
 for(const team of teams){
  const lineup=Ncaa2029.automatic(team,cuts,kind);
  lineups.set(team.id,lineup);
  Dynasty.recordMajorLineup(team.id,kind,date,team.swimmers.map(swimmer=>swimmer.id),
   Object.entries(lineup).map(([event,entries])=>({relay:/Free Relay$/.test(event),entries})));
 }
 const result=Ncaa2029.settle(teams,focus,lineups.get(focus),null,kind);
 if(kind==='ncaa')SchoolOffice.recordChampionship(CoachFinance.period(date),result.standings);
 return {kind,date,league:kind==='ncaa'?'NCAA':group===acc?'ACC':group===sec?'SEC':'Big Ten',
  standings:result.standings,highlights:Object.entries(result.events).flatMap(([event,rows])=>
   rows.filter(row=>row.teamId===focus&&row.place<=8).map(row=>({event,name:row.name,place:row.place,points:row.points})))};
}
function pursueFlip(focus,date,offers){
 if(date.slice(5)<'01-04'||date.slice(5)>'02-21')return;
 const world=Dynasty.state(),year=Number(date.slice(0,4));
 const ledger=world.recruitAI.teams[focus];
 const room=Math.max(0,Math.min(...[1,2,3,4].map(offset=>ledger.years[year+offset]??0)));
 if(room<=0)return;
 let target=offers[year];
 if(target?.done)return;
 if(!target){
  const choices=Object.entries(world.commitments||{}).filter(([team])=>team!==focus).flatMap(([from,people])=>
   Object.values(people).filter(p=>p.entryYear===year+1&&!Dynasty.flipLocked(p,date))
    .map(p=>({p,from,index:world.recruitAI.archive?.find(a=>a.entryYear===p.entryYear)?.teams?.[focus]?.visits.findIndex(v=>v.person===p.personId)??-1})));
  const choice=choices.filter(c=>c.index>=0).sort((a,b)=>a.index-b.index)[0];
  if(!choice)return;
  target=offers[year]={from:choice.from,id:choice.p.personId,contacted:false,done:false};
 }
 const p=world.commitments?.[target.from]?.[target.id];
 if(!p||Dynasty.flipLocked(p,date)){target.done=true;return}
 const c=ledger.cost,cost=(p.locationState===c.state?c.resident:c.nonresident)||70000;
 if(room<cost)return;
 select(focus);
 try{
  Dynasty.preSignAction(target.from,target.id,focus,date,target.contacted?'flip':'contact',{aid:cost,cost,room});
  if(target.contacted)target.done=true;
  target.contacted=true;
 }finally{select('demo')}
}
function addRecruitEvents(output,season,focus,seen,finished){
 const team=season.teams[focus];
 for(const offer of team.commits){
  const key=season.entryYear+':'+offer.person;
  if(seen.has(key))continue;
  seen.add(key);
  const person=(season.people||data.people).find(p=>p.id===offer.person);
  const offers=Object.entries(season.teams).flatMap(([schoolId,t])=>t.offers.filter(o=>o.person===offer.person)
   .map(o=>({schoolId,visit:t.visits.find(v=>v.person===offer.person)?.date,...o})));
  output.push({kind:'recruit',date:offer.date,year:season.entryYear,name:person?.name??offer.person,offers});
 }
 const summary=season.entryYear+':summary';
 if(finished&&season.entryYear<=2030&&!seen.has(summary)){
  seen.add(summary);
  output.push({kind:'recruit-summary',date:(season.entryYear-2)+'-12-07',year:season.entryYear,
   visits:team.visits.length,offers:team.offers.length,commits:team.commits.length});
 }
}
function manageRoster(focus,date,strategy,output){
 const world=Dynasty.state(),year=CoachFinance.period(date),md=date.slice(5);
 const summer=md>='06-15'&&md<'06-22';
 const followUp=md>='02-28'&&md<='03-14';
 if(!summer&&!followUp)return;
 select(focus);
 try{
  const members=state.members[focus];
  const funds=()=>({members,aid:aidFor(year),reserved:annualReserved(year),extra:buffer(year)});
  const room=()=>Math.min(budgetFor(year).remaining,world.recruitAI.teams[focus].remaining26);
  if(summer){
   const candidates=Dynasty.fifthYearCandidates(focus,date,members).sort((a,b)=>b.opportunity-a.opportunity||a.aid-b.aid||a.id.localeCompare(b.id));
   for(const candidate of candidates){
    const budgetRoom=room();
    const reason=candidate.opportunity<.6?'limited projected contribution':candidate.loyalty<70?'low loyalty':
     candidate.aid>Math.max(0,budgetRoom)?'insufficient scholarship room':
     !CoachEnergy.hours(date).some(coach=>coach.remaining>=CoachEnergy.trainingHours+2)?'insufficient coach time':null;
    if(reason){output.push({kind:'fifth',date,name:candidate.name,reason,status:'skipped',aid:candidate.aid,budgetRoom,hours:0,cost:0});continue}
    const result=Dynasty.inviteFifthYear(focus,candidate.id,date,budgetRoom,members);
    output.push({kind:'fifth',date,id:candidate.id,name:candidate.name,budgetRoom,reason:'returning lineup contributor',
     ...result,status:result.accepted?'accepted':'declined'});
   }
   return;
  }
  if(strategy.management!=='retain')return;
  const club=world.schools[focus],records=club.relationships?.[year];
  const commits=new Map(Object.values(world.commitments?.[focus]||{}).map(p=>[p.id,p]));
  const loyalty=a=>commits.get(a.id)?.loyalty??a.loyalty??100;
  const concerns=Object.values(club.athletes||{}).filter(a=>Dynasty.eligible(a,date,members?.[a.id])&&loyalty(a)<=94);
  const ability=a=>Math.min(...(a.marks||[]).filter(m=>m.event==='100 Free').map(m=>m.seconds),Infinity);
  concerns.sort((a,b)=>ability(a)-ability(b)||a.id.localeCompare(b.id));
  const target=concerns.find(a=>!records?.people?.[a.id]?.talks);
  function act(action,athlete,reason){
   const hours=action==='team'?4:action==='support'?2:1;
   const cost=action==='team'?15000:action==='support'?2500:0;
   const staff=CoachEnergy.hours(date);
   if(cost>Math.max(0,room())||!staff.some(c=>c.remaining>=CoachEnergy.trainingHours+hours)||
    (action==='team'&&staff.some(c=>c.remaining<CoachEnergy.trainingHours+hours)))return;
   const result=Dynasty.relationshipAction(focus,athlete?.id??'',date,action,funds());
   output.push({kind:'relationship',date,action,name:athlete?.name,reason,...result});
  }
  if(target)act(ability(target)<=50?'promise':'talk',target,'lineup confidence');
  const support=concerns.find(a=>loyalty(a)<95&&records?.people?.[a.id]?.talks&&!records.people[a.id].support&&ability(a)<=51);
  if(support)act('support',support,'competitive swimmer with low loyalty');
  if(concerns.length>=4&&!records?.teamEvents?.[2])act('team',null,'several swimmers with low loyalty');
 }finally{select('demo')}
}
function run(dataBundle,focus,strategy,seed){
 const opening=start(dataBundle,focus,strategy,seed);
 let active={...strategy};
 const openingWorld=Dynasty.state();
 openingWorld.autoCoachStrategies=Object.fromEntries(data.schools.map(item=>[item.id,item.id===focus?active:CoachStrategy.opponent(item.id,seed)]));
 for(const [id,plan] of Object.entries(openingWorld.autoCoachStrategies))if(id!==focus)applyStaff(id,Dynasty.start,plan);
 const researchTotals={};
 const output=[{kind:'opening',date:Dynasty.start,strategy,budget:opening.contract.budget},
  {kind:'agreement',date:Dynasty.start,schoolOffer:opening.school,contract:opening.contract},
  {kind:'staff',date:Dynasty.start,reason:'opening',assignments:applyStaff(focus,Dynasty.start,active)}],seenPortals=new Set(),settled=new Set(),signed=new Set(),flipPlans={};
 const focusSchool=data.schools.find(item=>item.id===focus);
 const diagnostics=[],offerStates=new Map();
 self.PlaytestFocus=focus;
 self.PlaytestTrace=event=>{if(event.kind==='recruit-week')diagnostics.push(event);else output.push(event)};
 const recruits=new Set(),trainingYears=new Set(),practicePlans=new Set();
 let count=0,sent=0,debugSent=0;
 function flush(date,type='events'){
  postMessage({type,date,count,events:output.slice(sent),diagnostics:diagnostics.slice(debugSent)});
  sent=output.length;
  debugSent=diagnostics.length;
 }
 flush(Dynasty.start);
 while(Dynasty.state().date<end){
  const before=Dynasty.state().date;
  if(count%4===0){
   const research=scheduleWork(focus,before,active,count);
   if(research?.hours)researchTotals[research.domain]=(researchTotals[research.domain]||0)+research.hours;
   if(research?.plan){
    const key=CoachFinance.period(before)+':'+research.plan.strategy+':'+research.plan.domain;
    if(!practicePlans.has(key)){practicePlans.add(key);output.push({kind:'practice',date:before,...research.plan});}
   }
  }
  const step=Dynasty.advance();
  if(!step.ok)throw Error('Unable to advance '+step.date);
  const world=Dynasty.state(),date=world.date,monthDay=date.slice(5);
  if(monthDay>='02-21'&&monthDay<='02-27')output.push(meet(world,date,focus,'conference'));
  if(monthDay>='03-19'&&monthDay<='03-25')output.push(meet(world,date,focus,'ncaa'));
  if(monthDay>='06-15'&&monthDay<'06-22'){
   const year=CoachFinance.period(date),previous=year-1;
   const race=output.find(event=>event.kind==='ncaa'&&CoachFinance.period(event.date)===previous);
   if(race){
    const contract=SchoolOffice.get(focus,previous)?.contract;
    SchoolOffice.initialize(focus,date,SchoolOffice.metrics(focusSchool,world,state,date));
    const review=SchoolOffice.review(focus,date,previous,{
     rank:race.standings.findIndex(row=>row.id===focus)+1,rankSource:'official',
     metrics:SchoolOffice.metrics(focusSchool,world,state,year+'-06-14'),
     relay:SchoolEvidence.relayMetrics(focus,world,state,year+'-06-14',contract?.cohortYear??year+1),
     trust:SchoolOffice.trust(focus,date,world,previous+'-06-15')
    }).review;
    const agreement=SchoolOffice.accept(focus,date);
    const priorStrategy=active;
    active=CoachStrategy.recommend(priorStrategy,agreement.contract,contract);
    world.autoCoachStrategies[focus]=active;
    world.recruitAI.teams[focus].strategy=active.recruit;
    for(const item of data.schools.filter(s=>s.id!==focus)){
     const prior=SchoolOffice.get(item.id,year-1)?.contract;
     SchoolOffice.initialize(item.id,date,SchoolOffice.metrics(item,world,state,date));
     const result=SchoolOffice.accept(item.id,date);
     const plan=CoachStrategy.recommend(world.autoCoachStrategies[item.id],result.contract,prior);
     world.autoCoachStrategies[item.id]=plan;
     world.recruitAI.teams[item.id].strategy=plan.recruit;
     applyStaff(item.id,date,plan);
    }
    const staff=applyStaff(focus,date,active);
    output.push({kind:'agreement',date,schoolOffer:agreement.school,contract:agreement.contract,prior:contract});
    output.push({kind:'staff',date,reason:'renewal',assignments:staff});
    output.push({kind:'strategy',date,previous:priorStrategy,strategy:active,staff:[],contract:agreement.contract,prior:contract});
    output.push({kind:'review',date,review,budget:SchoolOffice.budget(focus,year,date)});
   }
  }
  manageRoster(focus,date,active,output);
  if(active.management==='reinforce')pursueFlip(focus,date,flipPlans);
  for(const [key,portal] of Object.entries(world.transferPortal||{})){
   if(portal.from===focus&&!seenPortals.has(key)){
    seenPortals.add(key);output.push({kind:'portal',date:portal.openedOn,name:portal.name,priorAward:portal.priorAward});
   }
   if(!portal.to||settled.has(key)||(portal.from!==focus&&portal.to!==focus))continue;
   settled.add(key);
   if(portal.from===focus&&portal.to===focus&&portal.fifthYear&&
    output.some(entry=>entry.kind==='fifth'&&entry.id===portal.athleteId&&entry.status==='accepted'))continue;
   output.push({kind:'transfer',date,name:portal.name,from:portal.from,to:portal.to,offers:structuredClone(portal.offers),arrival:portal.arrivalOn,fifth:!!portal.fifthYear});
  }
  for(const p of Object.values(world.commitments?.[focus]||{})){
   if(!p.signedOn||signed.has(p.id))continue;
   signed.add(p.id);output.push({kind:'signed',date:p.signedOn,name:p.name,aid:p.aid,arrival:p.entryDate});
  }
  const season=world.recruitAI;
  for(const prior of season.archive||[])addRecruitEvents(output,prior,focus,recruits,true);
  addRecruitEvents(output,season,focus,recruits,date>(season.entryYear-2)+'-12-07');
  for(const offer of season.teams[focus].offers){
   const key=season.entryYear+':'+offer.person;
   const signature=offer.status+':'+(offer.bonus||0);
   if(offerStates.get(key)===signature)continue;
   offerStates.set(key,signature);
   const person=season.people.find(p=>p.id===offer.person);
   diagnostics.push({kind:'recruit-offer',date,year:season.entryYear,offerDate:offer.date,
    name:person?.name??offer.person,percent:offer.percent,annualAid:offer.amount,bonus:offer.bonus??0,
    status:offer.status,destination:season.decisions[offer.person],
    visitDate:season.teams[focus].visits.find(v=>v.person===offer.person)?.date,
    needs:offer.reserved?.map(r=>r.event)});
  }
  const year=date.slice(0,4);
  if((monthDay>='09-14'||date===end)&&!trainingYears.has(year)){
   trainingYears.add(year);
   const weeks=(world.schools[focus].calendar||[]).filter(w=>w.date.startsWith(year)&&w.date.slice(5)>='06-15'&&w.date.slice(5)<'09-14');
   if(weeks.length)output.push({kind:'training',date:weeks.at(-1).date,weeks});
  }
  count++;
  if(output.length>sent||diagnostics.length>debugSent||count%8===0)flush(date,'progress');
 }
 const world=Dynasty.state();
 output.push({kind:'research',date:world.date,hours:researchTotals});
 flush(world.date);
 return {seed,focus,date:world.date,count};
}
self.onmessage=({data:{bundle,focus,strategy,seed}})=>{
 try{postMessage({type:'result',result:run(bundle,focus,strategy,seed)})}
 catch(error){postMessage({type:'error',message:error.message})}
};
