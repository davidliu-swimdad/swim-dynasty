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
function start(bundle,focus,strategy,seed,origin,profileTemplates){
 data=bundle.recruiting;
 if(origin)for(const [key,value] of Object.entries(origin.local||{}))records.set(key,value);
 if(!origin&&profileTemplates)Dynasty.applyProfileTemplates(profileTemplates);
 const initial=Dynasty.state().date;
 state=JSON.parse(records.get('swim-dynasty-recruit-v2')||'null')??
  {date:initial,school:focus,members:{},people:{},buffers:{}};
 state.buffers??={};
 const packs=new Map(bundle.schools.map(({pack})=>[pack.id,pack]));
 const baseline={};
 for(const item of data.schools){
  if(!Object.keys(Dynasty.state().schools[item.id]?.athletes||{}).length)Dynasty.register(packs.get(item.id)||item);
  select(item.id);
  if(!origin&&profileTemplates){
   Dynasty.applyProfileTemplates(profileTemplates);
   for(const [id,edit] of Object.entries(profileTemplates.profileCoaches?.[item.id]||{})){
    if(id==='head')SchoolOffice.editHeadAbility(item.id,initial,edit.ability);else if(AssistantTeam.active(item.id,initial).some(c=>c.id===id))AssistantTeam.editAbility(item.id,id,edit.ability);else continue;
    const coach=Dynasty.skillStaff(item.id,initial).find(c=>c.worker===id);if(coach)Dynasty.editCoachResearch(DynastySkills.identity(item.id,coach),edit.levels);
   }
   select(item.id);
  }
  state.members[item.id]??=Object.fromEntries(Object.entries(initialAid()).map(([id,aid])=>[id,{aid,retention:'unknown'}]));
  const year=CoachFinance.period(initial);
  baseline[item.id]={remaining26:budgetFor(year).remaining,remaining27:budgetFor(year+1).remaining,
   years:Object.fromEntries([2,3,4,5].map(offset=>[year+offset,budgetFor(year+offset).remaining])),
   pool:releasedBudget(),gaps:Object.fromEntries(Object.entries(gaps()).map(([event,list])=>[event,list.map(row=>row.t)])),
   capacity:CoachEnergy.capacity(),coaches:CoachEnergy.roster()};
 }
 Dynasty.registerTransferFunding(data);
 select('demo');
 localStorage.setItem('swim-dynasty-recruit-v2',JSON.stringify(state));
 const world=Dynasty.state();
 if(!world.recruitAI){
  const year=CoachFinance.period(initial);
  const people=year>2026?(data.cohorts?.[String(year+2)]?.length?data.cohorts[String(year+2)]:RecruitSeasonAI.generateClass(data.people,year+2,seed)):data.people;
  world.recruitAI=RecruitSeasonAI.init({...data,people},baseline,{seed,entryYear:year+2,player:'demo',
   strategies:Object.fromEntries(data.schools.map(item=>[item.id,item.id===focus?strategy.recruit:CoachStrategy.opponent(item.id,seed).recruit]))});
 }
 world.recruitAI.player='demo';
 const year=CoachFinance.period(initial);
 const projection=SchoolEvidence.projection(data.schools,world,state,initial,focus,null,{season:year});
 for(const item of data.schools){
  const index=projection?.standings.findIndex(row=>row.id===item.id)??-1;
  const office=SchoolOffice.initialize(item.id,initial,SchoolOffice.metrics(item,world,state,initial),index>=0?index+1:undefined);
  if(office.status==='negotiating')SchoolOffice.accept(item.id,initial);
 }
 const opening=SchoolOffice.get(focus,year);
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
 const style=Dynasty.coachingStyle(focus,date,Dynasty.state().schools[focus]);
 if(style!=='flex')strategy={...strategy,training:style==='title'?'race':style==='growth'?'development':'balanced',research:style==='cautious'?'balanced':'focus'};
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
  const role=club.delegation;
  const coach=role==='head'?'head':CoachEnergy.pick(date,'research',hours,{domain,world:Dynasty.state()},!!role);
  if(!coach)return {plan};
  const available=CoachEnergy.hours(date);
  if(available.some(worker=>worker.remaining<CoachEnergy.trainingHours+(worker.id===coach?hours:0)))return {plan};
  Dynasty.planSkills(focus,date,coach,domain,hours,null,role==='review');
  return {domain,hours,plan};
 }finally{select('demo')}
}
// Weekly team hours, never carried forward. All schools start with two hours of planning.
const experiments={noSupport:[0,0,0,0,false],base:[0,0,0],calls:[10,0,0],prep:[0,10,0],study:[0,0,10],mix:[4,3,3],mind:[0,0,0,10],dynamic:null};
function extraWork(team,date,allocation,totals){
 const world=Dynasty.state(),club=world.schools[team];
 const style=Dynasty.coachingStyle(team,date,club);
 const priorityMind=a=>a.mind.morale-(style==='growth'&&a.mind.issue==='progress'?20:style==='cautious'&&a.health?.stage==='warning'?20:style==='title'&&a.mind.confidence<55?15:0);
 const concerns=Object.values(club.athletes||{}).filter(a=>a.mind?.issue&&Dynasty.eligible(a,date,state.members[team]?.[a.id]))
  .sort((a,b)=>priorityMind(a)-priorityMind(b)||a.id.localeCompare(b.id));
 if(!allocation){
  const md=date.slice(5),season=md>='06-15'&&md<='11-30',peak=md>='02-01'&&md<='03-25';
  const support=Dynasty.rest(date)?0:Math.min(4,2*concerns.length);
  const follow=season?(Dynasty.rest(date)?10:md>='09-01'?5:3):0;
  const study=peak?0:Math.min(2,10-support-follow,Math.floor(Math.max(0,...Object.values(club.researchNotes||{}))));
  allocation=[follow,10-support-follow-study,study,support];
 }
 const [calls,prep,study,mind=0,provideSupport=true]=allocation;
 const supportLimit=mind+(style==='growth'||style==='cautious'?4:2);
 if(calls)world.extraRecruiting={team,date,calls};
 if(Dynasty.rest(date))return;
 select(team);
 try{
  Dynasty.staffCare(team,date,!club.ignoreWarnings);
  let counseling=0;const conversations=[];
  for(const a of concerns){
   if(!provideSupport||counseling>=supportLimit)break;
   const {morale,confidence,issue}=a.mind;
   const role=club.delegation;
   const worker=role==='head'?'head':role?CoachEnergy.pick(date,'psychology',2,{world,athlete:a},true):null;
   if(role&&!worker)continue;
   if(Dynasty.counsel(team,a.id,date,worker,role==='review')){
    counseling+=2;
    conversations.push({name:a.name,issue,morale:[morale,a.mind.morale],confidence:[confidence,a.mind.confidence]});
   }
  }
  club.counseling={date,hours:counseling,base:supportLimit-mind,conversations};
  let planned=0;
  for(;planned<2+prep;planned++){
   if(!CoachEnergy.spend(date,1,{keep:CoachEnergy.trainingHours,kind:'preparation'}))break;
  }
  club.preparation={date,hours:planned};
  if(club.individualHours){
   const priority=a=>(style==='title'?{adapt:0,plateau:4,normal:2,break:4}:style==='growth'?{adapt:4,plateau:3,normal:1,break:0}:{adapt:2,plateau:3,normal:1,break:0})[Dynasty.phaseFor(a)]+(style==='title'&&Dynasty.phaseFor(a)==='plateau'?
     Math.max(0,...a.marks.filter(m=>m.date<=date&&m.seconds>0&&Dynasty.strokePar[m.event]).map(m=>Dynasty.strokePar[m.event]/m.seconds)):0)-.2*a.history.slice(-6).filter(w=>w.tutor).length;
   const targets=Object.values(club.athletes).filter(a=>!(style==='cautious'&&a.health?.stage==='warning')&&!['out','rehab'].includes(a.health?.stage)&&Dynasty.eligible(a,date,state.members[team]?.[a.id])&&a.marks?.length)
    .sort((a,b)=>priority(b)-priority(a)||a.id.localeCompare(b.id));
   club.tutors={date,ids:[],workers:{}};
   for(const a of targets.slice(0,Math.floor(club.individualHours/2)))if(CoachEnergy.spend(date,2,{split:false,kind:'tutor',context:{athlete:a,world},keep:24})){
    club.tutors.ids.push(a.id);
    club.tutors.workers[a.id]=CoachEnergy.lastWorker();
   }
  }
  if(!study)return;
  let left=study;
  const practiced=new Set(Object.values(club.athletes||{}).filter(a=>Dynasty.eligible(a,date,state.members[team]?.[a.id])).map(a=>a.skillFocus));
  for(const [domain,notes] of Object.entries(club.researchNotes||{}).sort((a,b)=>b[1]-a[1])){
   if(!practiced.has(domain))continue;
   const coach=club.delegation==='head'?'head':CoachEnergy.pick(date,'research',1,{world,domain},!!club.delegation);
   if(!coach)continue;
   const free=CoachEnergy.hours(date).find(c=>c.id===coach)?.remaining||0;
   const hours=Math.min(8,left,Math.floor(notes),free-CoachEnergy.trainingHours);
   if(hours<=0)continue;
   Dynasty.planSkills(team,date,coach,domain,hours,null,club.delegation==='review');
   totals[domain]=(totals[domain]||0)+hours;
   left-=hours;
   if(!left)break;
  }
  club.extraStudy={date,hours:study-left};
 }finally{select('demo')}
}
function swimmerTimes(athlete,date){
 if(['out','rehab'].includes(athlete.health?.stage)||athlete.history?.at(-1)?.medical)return {};
 const times={};
 for(const m of athlete.marks||[]){
  if(m.date<=date&&m.seconds>0&&(!m.course||m.course==='SCY')&&!m.flag&&(!m.relay||m.relayLeadOff))
   times[m.event]=Math.min(times[m.event]??Infinity,m.seconds);
 }
 const factor=Math.max(.97,1-(athlete.history||[]).filter(week=>week.date<date).reduce((total,week)=>total+week.delta,0));
 return Object.fromEntries(Object.entries(times).map(([event,time])=>[event,time*factor*Dynasty.baseFactor(athlete,event)*DynastySkills.readiness(athlete,true)]));
}
function meet(world,date,focus,kind,group){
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
 const league=kind==='ncaa'?'NCAA':group===acc?'ACC':group===sec?'SEC':'Big Ten';
 (world.autoplayMeets??=[]).push({kind,date,league,standings:result.standings,events:result.events});
 return {kind,date,league,
  teams:teams.map(team=>team.id),standings:result.standings,highlights:Object.entries(result.events).flatMap(([event,rows])=>
   rows.filter(row=>row.place<=8).map(row=>({event,team:row.teamId,name:row.name,place:row.place,points:row.points})))};
}
function pursueFlip(focus,date,plans,output,diagnostics){
 if(Dynasty.recruitingClosed?.(date)||date.slice(5)<'01-04'||date.slice(5)>'02-21')return;
 const world=Dynasty.state(),year=Number(date.slice(0,4)),entryYear=year+1;
 const ledger=world.recruitAI.teams[focus];
 const room=Math.max(0,Math.min(...[0,1,2,3].map(offset=>ledger.years[entryYear+offset]??0)));
 const season=world.recruitAI.entryYear===entryYear?world.recruitAI:
  world.recruitAI.archive?.find(cohort=>cohort.entryYear===entryYear);
 if(!season)return;
 const plan=(plans[focus]??={})[year]??={tried:new Set(),target:null};
 const visits=season.teams?.[focus]?.visits??[];
 const gaps=Dynasty.futureDepth(world,focus,date,entryYear,state.members[focus]).gaps;
 const prices=ledger.cost;
 const costOf=p=>(p.locationState&&p.locationState===prices.state?prices.resident:prices.nonresident)||70000;
 const candidates=Object.entries(world.commitments||{}).filter(([team])=>team!==focus).flatMap(([from,people])=>
  Object.values(people).filter(p=>p.entryYear===entryYear&&!Dynasty.flipLocked(p,date)).map(p=>{
   const matches=Object.entries(gaps).flatMap(([event,thresholds])=>{
    const quality=(p.marks||[]).filter(m=>m.event===event&&m.date&&m.date<=date&&!m.flag&&
     (!m.relay||m.relayLeadOff)&&(!m.course||m.course==='SCY')&&Number.isFinite(m.seconds)&&m.seconds>0)
     .flatMap(m=>thresholds.filter(threshold=>m.seconds<=threshold*1.05).map(threshold=>1-m.seconds/threshold));
    return quality.length?[{event,margin:Math.max(...quality)}]:[];
   });
   return {p,from,needs:matches.map(m=>m.event),margin:matches.reduce((sum,m)=>sum+m.margin,0),cost:costOf(p)};
  }));
 const ordered=candidates.filter(c=>c.needs.length&&c.cost<=room&&!c.p.preSigning?.offers?.[focus]&&!plan.tried.has(c.p.personId))
  .sort((a,b)=>b.needs.length-a.needs.length||b.margin-a.margin||a.cost-b.cost||a.p.personId.localeCompare(b.p.personId));
 if(candidates.length)diagnostics?.push({kind:'flip-queue',team:focus,date,year:entryYear,room,
  candidates:candidates.map(c=>({id:c.p.personId,needs:c.needs,cost:c.cost,rank:ordered.indexOf(c)+1,
   tried:plan.tried.has(c.p.personId)}))});
 select(focus);
 try{
  const canAct=()=>!CoachEnergy.hours||CoachEnergy.hours(date).some(c=>c.remaining>=(Dynasty.rest(date)?0:CoachEnergy.trainingHours)+2);
  if(plan.target){
   const target=ordered.find(c=>c.p.personId===plan.target);
   if(target&&!canAct())return;
   plan.tried.add(plan.target);
   plan.target=null;
   if(target){
    Dynasty.preSignAction(target.from,target.p.personId,focus,date,'flip',
     {aid:target.cost,cost:target.cost,room});
   }
  }
  const next=ordered.find(c=>!plan.tried.has(c.p.personId));
  if(!next||date.slice(5)>'02-14'||!canAct())return;
  Dynasty.preSignAction(next.from,next.p.personId,focus,date,'contact',{topic:Dynasty.suggestedRecruitTopic?.(world,next.p,focus),aid:next.cost,cost:next.cost,room,visited:visits.some(v=>v.person===next.p.personId),needs:next.needs});
  plan.target=next.p.personId;

 }finally{select('demo')}
}

function maintainCommitments(team,date){
 if(Dynasty.recruitingClosed?.(date)||date.slice(5)<'01-04'||date.slice(5)>'02-21')return;
 const world=Dynasty.state(),year=Number(date.slice(0,4))+1;
 const people=Object.values(world.commitments?.[team]||{}).filter(p=>p.entryYear===year&&!Dynasty.flipLocked(p,date));
 people.sort((a,b)=>Dynasty.recruitAffinity(world,a,team)-Dynasty.recruitAffinity(world,b,team));
 select(team);
 try{
  for(const p of people.slice(0,2)){
   if(!CoachEnergy.hours(date).some(c=>c.remaining>=(Dynasty.rest(date)?0:CoachEnergy.trainingHours)+2))break;
   try{Dynasty.preSignAction(team,p.personId,team,date,'contact',{topic:Dynasty.suggestedRecruitTopic?.(world,p,team)})}
   catch(error){if(!['Contact limit','Signing is locked'].includes(error.message))throw error}
  }
 }finally{select('demo')}
}

// Portal recruitment is a relationship action before it becomes a scholarship
// action.  The coach spends time on the strongest eligible replacements first,
// while the portal remains open to every school.
function cultivateTransferTargets(focus,date,output,credit=true){
 const md=date.slice(5);
 if(md<'06-15'||md>='08-16')return;
 const world=Dynasty.state(), year=CoachFinance.period(date);
 const candidates=[];
 for(const [key,portal] of Object.entries(world.transferPortal||{})){
  if(portal.closed||portal.to||portal.from===focus||CoachFinance.period(portal.openedOn)!==year)continue;
  const offer=portal.offers?.[focus];
  const prepared=Object.values(world.schools[focus]?.transferPlans||{}).some(plan=>Object.values(plan).includes(key));
  if(!prepared&&(!offer||offer.accepted!==undefined))continue;
  candidates.push({key,portal,score:offer?.impactScore??0});
 }
 candidates.sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
 select(focus);
 try{
  for(const {key,portal} of candidates){
   const hours=CoachEnergy.hours(date);
   if(!hours?.some(c=>c.remaining>=(Dynasty.rest(date)?0:CoachEnergy.trainingHours)+2))break;
   if(world.transferContacts?.[key]?.[focus]?.date===date)continue;
   try{
    const topic=Dynasty.suggestedRecruitTopic(world,portal,focus);
    const result=Dynasty.contactTransfer(portal.from,portal.athleteId,focus,date,topic,key);
    const offer=portal.offers?.[focus];
    // A possible release justifies asking for a bridge. Do not spend it before settlement.
    const potential=Object.values(world.transferPortal||{}).filter(p=>p.from===focus&&!p.closed&&!p.to&&!p.fifthYear&&CoachFinance.period(p.openedOn)===year)
     .reduce((n,p)=>n+(p.priorAward||0),0);
    if(credit&&potential>0&&offer?.impactScore>=7&&offer.amount<offer.fullCost&&offer.amount>=.75*offer.fullCost&&
       Object.entries(portal.offers).some(([id,o])=>id!==focus&&o.amount>=o.fullCost)){
     const bonus=500+250*Math.min(4,offer.impactScore-4);
     for(const h of [2,4,8]){
      const ledger=world.recruitAI.teams[focus],balances=[ledger.remaining26-Dynasty.visitReserve(ledger,date)];
      const quote=Dynasty.creditQuote(world,focus,key,date,h,bonus,balances);
      if(quote&&quote.principal<=Math.min(potential,offer.fullCost*.15)&&Dynasty.financeTransfer(focus,key,date,h,bonus,balances))break;
     }
    }
    output.push({kind:'transfer-affinity',date,transferKey:key,name:portal.name,from:portal.from,to:focus,hours:2,affinity:result.affinityAfter,...result});
   }catch(error){if(error.message!=='Contact unavailable'&&error.message!=='Contact limit'&&error.message!=='Insufficient coaching hours')throw error}
  }
 }finally{select('demo')}
}

function recapPeople(season){
 if(Array.isArray(season.people))return season.people;
 if(season.entryYear===2028)return data.people;
 const candidates=data.cohorts?.[String(season.entryYear)]||[];
 // Old saves can contain fictional cohorts with no matching bundled roster.
 // Don't attribute their outcomes or ranks to an unrelated class.
 const evidence=new Set(Object.keys(season.decisions||{}));
 for(const team of Object.values(season.teams||{}))
  for(const entry of [...team.visits,...team.offers,...team.commits])evidence.add(entry.person);
 return candidates.some(person=>evidence.has(person.id))?candidates:[];
}
function recruitingTop25(season,people){
 return people.filter(p=>Number(p.ranking2028)>0&&Number(p.ranking2028)<=25)
  .sort((a,b)=>a.ranking2028-b.ranking2028).map(p=>{
   const visits=[],offers=[];
   for(const [schoolId,team] of Object.entries(season.teams)){
    for(const visit of team.visits)if(visit.person===p.id)visits.push({schoolId,date:visit.date,session:visit.session});
    for(const offer of team.offers)if(offer.person===p.id)offers.push({schoolId,...offer});
   }
   return {rank:p.ranking2028,name:p.name,destination:season.decisions[p.id],
    visits:visits.sort((a,b)=>a.date.localeCompare(b.date)),offers:offers.sort((a,b)=>a.date.localeCompare(b.date))};
  });
}
function addRecruitEvents(output,season,focus,seen,finished){
 const team=season.teams[focus];
 const people=recapPeople(season);
 for(const offer of team.commits){
  const key=season.entryYear+':'+offer.person;
  if(seen.has(key))continue;
  seen.add(key);
  const person=people.find(p=>p.id===offer.person);
  const offers=Object.entries(season.teams).flatMap(([schoolId,t])=>t.offers.filter(o=>o.person===offer.person)
   .map(o=>({schoolId,visit:t.visits.find(v=>v.person===offer.person)?.date,...o})));
  output.push({kind:'recruit',gain:Dynasty.state().recruitAffinity?.[offer.person]?.[focus]?.commitmentGain,date:offer.date,year:season.entryYear,name:person?.name??offer.person,offers});
 }
 const summary=season.entryYear+':summary';
 if(finished&&season.entryYear<=2030&&!seen.has(summary)){
  seen.add(summary);
  output.push({kind:'recruit-summary',date:(season.entryYear-2)+'-12-07',year:season.entryYear,
   visits:team.visits.length,offers:team.offers.length,commits:team.commits.length,
   top25:recruitingTop25(season,people),names:team.commits.map(o=>people.find(p=>p.id===o.person)?.name??o.person)});
 }
}
function manageRoster(focus,date,strategy,output){
 const world=Dynasty.state(),year=CoachFinance.period(date),md=date.slice(5);
 const summer=md>='06-15'&&md<'06-22';
 const followUp=md>='02-28'&&md<='03-14';
 const renew=md>='07-06'&&md<='07-12';
 if(!summer&&!followUp&&!renew)return;
 select(focus);
 try{
  const members=state.members[focus];
  const funds=()=>({members,aid:aidFor(year),reserved:annualReserved(year),extra:buffer(year)});
  const room=()=>Math.min(budgetFor(year).remaining,world.recruitAI.teams[focus].remaining26)-Dynasty.visitReserve(world.recruitAI.teams[focus],date);
  if(renew){
   const candidates=Dynasty.retentionCandidates(focus,date,members)
    .filter(candidate=>candidate.contribution>=7&&candidate.base<candidate.fullCost)
    .sort((a,b)=>b.contribution-a.contribution||a.base/a.fullCost-b.base/b.fullCost||a.id.localeCompare(b.id));
   for(const candidate of candidates.slice(0,2)){
    const years=Array.from({length:candidate.years},(_,i)=>year+i);
    const budgetRoom=Math.min(...years.map(y=>budgetFor(y).remaining),room());
    const before=budgetFor(year).remaining;
    // Offers are in cents. Preserve the historical allowance floor and never exceed full cost.
    const base=Math.floor(candidate.fullCost*100+1e-7)/100;
    const bonus=Math.ceil(candidate.bonus*100-1e-7)/100;
    const total=(Math.round(base*100)+Math.round(bonus*100))/100;
    const priorCents=Math.round(candidate.award*100);
    const increase=Number.isSafeInteger(priorCents)&&Math.abs(candidate.award*100-priorCents)<1e-6?
     (Math.round(total*100)-priorCents)/100:total-candidate.award;
    if(base<candidate.base||bonus>10000||increase<=0||increase>budgetRoom||
       !CoachEnergy.hours(date).some(coach=>coach.remaining>=(Dynasty.rest(date)?0:CoachEnergy.trainingHours)+2))continue;
    try{
     const result=Dynasty.negotiateRetention(focus,candidate.id,date,base,bonus,budgetRoom,members);
     output.push({kind:'retention-talk',date,team:focus,...result,before,after:budgetFor(year).remaining});
    }catch(error){
     if(error.message!=='Insufficient scholarship room')throw error;
    }
   }
   return;
  }
  if(summer){
   const threshold={title:.45,growth:.8,cautious:.7,flex:.6}[Dynasty.coachingStyle(focus,date,world.schools[focus])];
   const candidates=Dynasty.fifthYearCandidates(focus,date,members).sort((a,b)=>b.opportunity-a.opportunity||a.aid-b.aid||a.id.localeCompare(b.id));
   for(const candidate of candidates){
    const budgetRoom=room();
    const reason=candidate.opportunity<threshold?'limited projected contribution':candidate.loyalty<70?'low loyalty':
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
function run(dataBundle,focus,strategy,seed,{origin,targetWeek,takeover,profileTemplates,trainingPlan,trainingLoad,delegation,credit=true,experiment='base'}={}){
 const opening=start(dataBundle,focus,strategy,seed,origin,profileTemplates);
 const initial=Dynasty.state().date;
 let active={...strategy};
 const openingWorld=Dynasty.state();
 openingWorld.autoCoachStrategies=Object.fromEntries(data.schools.map(item=>[item.id,item.id===focus?active:CoachStrategy.opponent(item.id,seed)]));

 // Keep settled weeks out of the worker's hot JSON ledger. Restore them on takeover.
 const history=[],hoursKey='swim-dynasty-coach-hours-v3';
 function archiveHours(date){
  const book=JSON.parse(records.get(hoursKey)),week=CoachEnergy.week(date);
  for(const [team,row] of Object.entries(book.teams)){
   for(const field of ['used','actions','trained']){
    if(row[field]?.[week]===undefined)continue;
    if(takeover)history.push({team,field,week,value:row[field][week]});
    delete row[field][week];
   }
  }
  records.set(hoursKey,JSON.stringify(book));
 }
 const researchTotals={};
 const output=[{kind:'opening',date:initial,strategy,budget:opening.contract?.budget??opening.school.budget},
  {kind:'agreement',date:initial,rankBasis:opening.rankBasis,schoolOffer:opening.school,contract:opening.contract,carried:!!origin},
  {kind:'staff',date:initial,reason:'opening',assignments:applyStaff(focus,initial,active)}],seenPortals=new Set(),settled=new Set(),flipPlans={};
 for(const [id,plan] of Object.entries(openingWorld.autoCoachStrategies))if(id!==focus){
  const office=SchoolOffice.get(id,CoachFinance.period(initial));
  const team=openingWorld.recruitAI.teams[id];
  const gaps=Object.values(team.gaps||{}).reduce((n,v)=>n+v.length,0);
  Object.assign(plan,CoachStrategy.recommend(plan,office.contract,null,{room:team.pool,gaps,committed:Object.keys(openingWorld.commitments?.[id]||{}).length}));
  team.strategy=plan.recruit;
  output.push({kind:'strategy',team:id,date:initial,strategy:plan,contract:office.contract});
  output.push({kind:'agreement',team:id,date:initial,rankBasis:office.rankBasis,schoolOffer:office.school,contract:office.contract,carried:!!origin});
  output.push({kind:'staff',team:id,date:initial,reason:'opening',assignments:applyStaff(id,initial,plan)});
 }
 const focusSchool=data.schools.find(item=>item.id===focus);
 const diagnostics=[],offerStates=new Map();
 const frames=[];
 const callSummaries=new Set();
 const watchCount=new Map(),trainingBlocks=new Map();
 function watch(world,initialize=false){
  const season=world.recruitAI;
  const names=new Map(season.people.map(person=>[person.id,person.name]));
  for(const [id,team] of Object.entries(season.teams)){
   const key=id+':'+season.entryYear;
   const closing=(season.entryYear-2)+'-12-07';
   if(world.date>=closing&&!callSummaries.has(key)){
    callSummaries.add(key);
    const rows=Object.entries(team.calls||{}).filter(([,count])=>count>0).map(([person,count])=>({
     name:names.get(person)??person,count,visit:team.visits.find(v=>v.person===person)?.date,prior:team.visits.find(v=>v.person===person)?.callsBeforeVisit,affinity:world.recruitAffinity?.[person]?.[id]?.score??50,callHistory:(world.recruitAffinity?.[person]?.[id]?.callHistory||[]).filter(call=>call.date>=((season.entryYear-2)+'-06-15')&&call.date<=closing)
    })).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
    if(rows.length)frames.push({kind:'call-summary',plan:team.classPlan,team:id,date:closing,year:season.entryYear,rows});
   }
   const previous=watchCount.get(key)??{visits:0,commits:0};
   watchCount.set(key,{visits:team.visits.length,commits:team.commits.length});
   if(initialize)continue;
   const visits=team.visits.slice(previous.visits);
   if(visits.length)frames.push({kind:'school-visits',team:id,date:visits[0].date,year:season.entryYear,session:visits[0].session,
    visits:visits.map(visit=>{
     return {name:names.get(visit.person)??visit.person,affinity:visit.affinity??null,calls:visit.callsBeforeVisit??null,conversation:visit.conversation??{},callHistory:visit.callHistory??[]};
    })});
   if(id!==focus)for(const commit of team.commits.slice(previous.commits)){
    const competitors=Object.entries(season.teams).flatMap(([schoolId,rival])=>rival.offers.filter(offer=>offer.person===commit.person)
     .map(offer=>({schoolId,visit:rival.visits.find(v=>v.person===commit.person)?.date,...offer})));
    frames.push({kind:'recruit',gain:world.recruitAffinity?.[commit.person]?.[id]?.commitmentGain,team:id,date:commit.date,year:season.entryYear,
     name:names.get(commit.person)??commit.person,offers:competitors});
   }
  }
 }
 self.PlaytestFocus=focus;
 self.PlaytestTrace=event=>{
  if(event.kind==='visit-audit'||event.kind==='recruit-week')diagnostics.push(event);
  else if(['flip-offer','flip','recruit-followup','recruit-decision'].includes(event.kind)){
   if(event.team===focus)diagnostics.push(event);
  }else if(event.kind!=='commit-affinity')output.push(event);
 };
 const reportedCredit=new Set(),recruits=new Set();
 let count=0,sent=0,debugSent=0,watchSent=0;
 function flush(date,type='events'){
  if(!takeover)postMessage({type,date,count,events:output.slice(sent),diagnostics:diagnostics.slice(debugSent),watch:frames.slice(watchSent)});
  watchSent=frames.length;
  sent=output.length;
  debugSent=diagnostics.length;
 }
 if(!origin&&['head','assistant','review'].includes(delegation))Dynasty.state().schools[focus].delegation=delegation;
 if(!origin&&trainingLoad==='increased')Dynasty.state().schools[focus].trainingLoad=trainingLoad;
 if(!origin&&['prep','study','solo','mix','adaptive'].includes(trainingPlan)){
  const club=Dynasty.state().schools[focus];
  club.trainingPlan=trainingPlan;
  club.individualHours=['solo','mix','adaptive'].includes(trainingPlan)?8:0;
 }
 watch(Dynasty.state(),!!origin);
 flush(initial);
 while(Dynasty.state().date<end&&(targetWeek===undefined||count<targetWeek)){
  const before=Dynasty.state().date;
  if(count%4===0){
   const research=scheduleWork(focus,before,active,count);
   if(research?.hours)researchTotals[research.domain]=(researchTotals[research.domain]||0)+research.hours;
  }
  const current=Dynasty.state();
  for(const item of data.schools){
   const id=item.id;
   if(id!==focus&&count%4===0)scheduleWork(id,before,current.autoCoachStrategies[id],count);
   const style=Dynasty.coachingStyle(id,before,current.schools[id]);
   const aiTeam=current.recruitAI?.teams[id];
   if(aiTeam)aiTeam.strategy=CoachStrategy.effectiveRecruitment(current.autoCoachStrategies[id],style,id===focus&&!SchoolOffice.departure(id,before));
   const emphasis=current.schools[id]?.trainingPlan;
   const allocation=emphasis?[0,['prep','mix','adaptive'].includes(emphasis)?8:0,['study','mix','adaptive'].includes(emphasis)?8:0]:id===focus?experiments[experiment]:experiments.base;
   extraWork(id,before,allocation,researchTotals);
   if(aiTeam&&before.slice(5)>='06-15'&&before.slice(5)<='11-24'){
    const summer=before.slice(5)<'08-25';
    const interested=Object.values(aiTeam.calls||{}).filter(n=>n>=2).length;
    const target=summer?0:Math.min(Dynasty.visitReserve(aiTeam,before),1500*Math.max(0,interested-aiTeam.visits.length));
    if(aiTeam.remaining26<target){
     select(id);
     try{
      for(const amount of [...new Set([target,Math.min(target,1500),0])]){
       let funded=false;
       for(const h of [2,4,8])if(Dynasty.financeExpense(id,before,h,amount,null,amount?'visits':'other')){funded=true;break}
       if(funded)break;
      }
     }finally{select('demo')}
    }
   }
  }
  const step=Dynasty.advance();
  for(const row of step.workload||[]){
   const club=current.schools[row.team];
   row.extra={mind:club.counseling?.date===before?Math.max(0,club.counseling.hours-(club.counseling.base??2)):0,calls:row.extraCalls||0,prep:club.preparation?.date===before?Math.max(0,club.preparation.hours-2):0,study:club.extraStudy?.date===before?club.extraStudy.hours:0};
  }
  delete current.extraRecruiting;
  if(!step.ok)throw Error('Unable to advance '+step.date);
  const world=Dynasty.state(),date=world.date,monthDay=date.slice(5);
  if(monthDay>='02-21'&&monthDay<='02-27')for(const group of [acc,sec,bigTen]){
   const team=group.has(focus)?focus:[...group][0];
   const result=meet(world,date,team,'conference',group);
   output.push(result);
  }
  if(monthDay>='03-19'&&monthDay<='03-25'){
   const result=meet(world,date,focus,'ncaa');
   output.push(result);
  }
  if(monthDay>='06-15'&&monthDay<'06-22'){
   const year=CoachFinance.period(date),previous=year-1;
   const race=output.find(event=>event.kind==='ncaa'&&CoachFinance.period(event.date)===previous);
   if(race){
    const contract=SchoolOffice.get(focus,previous)?.contract;
    const outlook=SchoolEvidence.projection(data.schools,world,state,date,focus,null,{season:year});
    const projectedRank=id=>{
     const index=outlook?.standings.findIndex(row=>row.id===id)??-1;
     return index>=0?index+1:undefined;
    };
    SchoolOffice.initialize(focus,date,SchoolOffice.metrics(focusSchool,world,state,date),projectedRank(focus));
    const review=SchoolOffice.review(focus,date,previous,{
     rank:race.standings.findIndex(row=>row.id===focus)+1,rankSource:'official',
     metrics:SchoolOffice.metrics(focusSchool,world,state,year+'-06-14'),
     relay:SchoolEvidence.relayMetrics(focus,world,state,year+'-06-14',contract?.cohortYear??year+1),
     trust:SchoolOffice.trust(focus,date,world,previous+'-06-15')
    }).review;
    const agreement=SchoolOffice.opening(focus,year).status==='negotiating'?SchoolOffice.accept(focus,date):SchoolOffice.get(focus,year);
    const priorStrategy=active;
    active=CoachStrategy.recommend(priorStrategy,agreement.contract,contract);
    world.autoCoachStrategies[focus]=active;
    world.recruitAI.teams[focus].strategy=active.recruit;
    for(const item of data.schools.filter(s=>s.id!==focus)){
     const prior=SchoolOffice.get(item.id,year-1)?.contract;
     SchoolOffice.initialize(item.id,date,SchoolOffice.metrics(item,world,state,date),projectedRank(item.id));
     const result=SchoolOffice.opening(item.id,year).status==='negotiating'?SchoolOffice.accept(item.id,date):SchoolOffice.get(item.id,year);
     const roster=world.recruitAI.teams[item.id];
     const gaps=Object.values(roster.gaps||{}).reduce((n,v)=>n+v.length,0);
     const committed=Object.values(world.commitments?.[item.id]||{}).filter(p=>p.entryYear===world.recruitAI.entryYear).length;
     const plan=CoachStrategy.recommend(world.autoCoachStrategies[item.id],result.contract,prior,{room:roster.pool,gaps,committed});
     world.autoCoachStrategies[item.id]=plan;
     world.recruitAI.teams[item.id].strategy=plan.recruit;
     output.push({kind:'agreement',team:item.id,date,schoolOffer:result.school,contract:result.contract,prior,rankBasis:result.rankBasis});
     output.push({kind:'staff',team:item.id,date,reason:'renewal',assignments:applyStaff(item.id,date,plan)});
     output.push({kind:'strategy',team:item.id,date,strategy:plan,contract:result.contract});
    }
    const staff=applyStaff(focus,date,active);
    output.push({kind:'agreement',date,schoolOffer:agreement.school,contract:agreement.contract,prior:contract,rankBasis:agreement.rankBasis});
    output.push({kind:'staff',date,reason:'renewal',assignments:staff});
    output.push({kind:'strategy',date,previous:priorStrategy,strategy:active,staff:[],contract:agreement.contract,prior:contract,rankBasis:agreement.rankBasis});
    output.push({kind:'review',date,review,priorSeason:previous,baseBudget:SchoolOffice.budgetBasis(focus,year).budget,
     budget:SchoolOffice.budget(focus,year,date)});
   }
  }
  manageRoster(focus,date,active,output);
  maintainCommitments(focus,date);
  if(active.management==='reinforce')pursueFlip(focus,date,flipPlans,output,diagnostics);
  for(const item of data.schools.filter(s=>s.id!==focus)){
   const plan=world.autoCoachStrategies[item.id];
   const actions=[];
   manageRoster(item.id,date,plan,actions);
   if(plan.management!=='idle')cultivateTransferTargets(item.id,date,actions);
   for(const action of actions)frames.push({...action,team:item.id});
   maintainCommitments(item.id,date);
   if(plan?.management==='reinforce')pursueFlip(item.id,date,flipPlans,output);
  }
  if(active.management!=='idle')cultivateTransferTargets(focus,date,output,credit);
  for(const [key,portal] of Object.entries(world.transferPortal||{})){
   if(!seenPortals.has(key)&&!(portal.fifthYear&&portal.closed&&portal.to===portal.from)){
    seenPortals.add(key);output.push({kind:'portal',team:portal.from,date:portal.openedOn,name:portal.name,originalSchool:portal.source?.originalSchool,rosterGrade:portal.source?.rosterGrade,rosterYear:portal.source?.rosterYear,simulatedPortal:portal.simulatedPortal,priorAward:portal.priorAward,priorFullCost:portal.priorFullCost,priorBonus:portal.priorBonus});
   }
   if(!portal.to||settled.has(key))continue;
   settled.add(key);
   if(portal.from===focus&&portal.to===focus&&portal.fifthYear&&
    output.some(entry=>entry.kind==='fifth'&&entry.id===portal.athleteId&&entry.status==='accepted'))continue;
   output.push({kind:'transfer',date:portal.decidedOn??date,name:portal.name,from:portal.from,originalSchool:portal.source?.originalSchool,rosterGrade:portal.source?.rosterGrade,rosterYear:portal.source?.rosterYear,simulatedPortal:portal.simulatedPortal,to:portal.to,priorAward:portal.priorAward,priorFullCost:portal.priorFullCost,priorBonus:portal.priorBonus,openedOn:portal.openedOn,offers:structuredClone(portal.offers),arrival:portal.arrivalOn,fifth:!!portal.fifthYear});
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
   diagnostics.push({kind:'recruit-offer',date,year:season.entryYear,person:offer.person,offerDate:offer.date,
    name:person?.name??offer.person,percent:offer.percent,annualAid:offer.amount,bonus:offer.bonus??0,
    status:offer.status,destination:season.decisions[offer.person],
    visitDate:season.teams[focus].visits.find(v=>v.person===offer.person)?.date,
    needs:offer.reserved?.map(r=>r.event)});
  }
  const summer=before.slice(5)>='06-15'&&before.slice(5)<'09-14';
  for(const [team,club] of Object.entries(world.schools)){
   if(!world.recruitAI.teams[team])continue;
   const plan=world.autoCoachStrategies[team];
   const groups=new Map();
   let increased=0,trained=0;
   for(const athlete of Object.values(club.athletes||{})){
    const week=athlete.history?.at(-1);
    if(week?.date!==before||week.rest||week.medical)continue;
    trained++;
    if(week.plan==='push')increased++;
    const focus=week.skillPractice?athlete.skillFocus:'general';
    if(!groups.has(focus))groups.set(focus,[]);
    groups.get(focus).push(athlete.name);
   }
   const block=trainingBlocks.get(team)??[];
   const coaches=step.workload.find(w=>w.team===team)?.coaches||[];
   const spent=kind=>coaches.reduce((sum,c)=>sum+(c.otherActions[kind]||0),0);
   block.push({date:before,rest:step.rest,trainingLoad:club.trainingLoad||'standard',increased,trained,conversations:club.counseling?.date===before?club.counseling.conversations:[],tutored:club.tutors?.date===before?club.tutors.ids.map(key=>club.athletes[key]?.name):[],prep:spent('preparation'),study:spent('research'),strategy:plan.training,groups:[...groups]});
   const nextSummer=date.slice(5)>='06-15'&&date.slice(5)<'09-14';
   if(summer!==nextSummer||(!summer&&block.length>=4)||date===end){
    output.push({kind:'training',team,date:before,summer,weeks:block});
    trainingBlocks.delete(team);
   }else trainingBlocks.set(team,block);
  }
  for(const years of Object.values(world.credit||{}))for(const book of Object.values(years)){
   for(const entry of book.log)if(entry.date>=before&&entry.date<=date&&!reportedCredit.has(entry)){reportedCredit.add(entry);output.push({...entry,kind:'credit'})}
  }
  watch(world);
  diagnostics.push(...step.workload);
  archiveHours(before);
  count++;
  if(output.length>sent||frames.length>watchSent||diagnostics.length>debugSent||count%8===0)flush(date,'progress');
 }
 const world=Dynasty.state();
 if(takeover){
  const season=dataBundle.schools.find(item=>item.pack.id===takeover)?.pack;
  if(!season||count!==targetWeek)throw Error('Invalid takeover checkpoint');
  const book=JSON.parse(records.get(hoursKey));
  for(const {team,field,week,value} of history)book.teams[team][field][week]=value;
  records.set(hoursKey,JSON.stringify(book));
  select(takeover);
  SchoolOffice.takeControl(takeover,world.date);
  world.recruitAI.player=takeover;
  state.school=takeover;state.date=world.date;
  records.set('swim-dynasty-recruit-v2',JSON.stringify(state));
  records.set(Dynasty.key,Dynasty.serialize());
  return {format:'swim-dynasty-save',version:1,exportedAt:new Date().toISOString(),
   local:Object.fromEntries(records),records:{'swim-dynasty-active-season-v1':season,
    'swim-dynasty-pack-catalog-v1':dataBundle.schools,'swim-dynasty-recruit-data-v2':dataBundle.recruiting},
   training:origin?.training??{}};
 }
 output.push({kind:'research',date:world.date,hours:researchTotals});
 flush(world.date);
 return {seed,focus,date:world.date,count};
}
self.onmessage=({data:{bundle,focus,strategy,seed,origin,targetWeek,takeover,profileTemplates,trainingPlan,trainingLoad,delegation,credit,experiment}})=>{
 try{postMessage({type:takeover?'fork':'result',result:run(bundle,focus,strategy,seed,{origin,targetWeek,takeover,profileTemplates,trainingPlan,trainingLoad,delegation,credit,experiment})})}
 catch(error){postMessage({type:'error',message:error.message})}
};
