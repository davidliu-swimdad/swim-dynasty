'use strict';
// Effective workload capacity, not a claim about real-world working hours.
(function(root){
 const key='swim-dynasty-coach-hours-v3',prior='swim-dynasty-coach-hours-v2',legacy='swim-dynasty-coach-energy-v1';
 const headHours=60,assistantHours=60,efficiency=.75,salary=70000,trainingHours=24,visitHours=8;
 const store=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 let team='demo',coaches=profiles([]),selectedStaff=[],lastWorkerId=null;
 function week(date){let d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime()))throw Error('Invalid date');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
 function profiles(staff){
  const head=staff.find(s=>/head coach|director of (women|swim)/i.test(s.position||'')&&!/associate|assistant|diving coach/i.test(s.position||''));
  const assistants=staff.filter(s=>/associate|assistant/i.test(s.position||'')&&!(/diving/i.test(s.position||'')&&!/swimm/i.test(s.position||'')));
  const seen=new Map();
  return [{id:'head',role:'head',name:head?.name||'',capacity:headHours},...assistants.map(s=>{
   const token=String(s.id||s.name||s.position||'assistant').trim().toLowerCase();
   const n=(seen.get(token)||0)+1;seen.set(token,n);
   return {id:'assistant:'+token+':'+n,role:'assistant',title:/associate/i.test(s.position||'')?'associate':'assistant',name:s.name||'',capacity:assistantHours};
  })];
 }
 // Historic AI saves had only a team capacity, not individual records.
 function legacyProfiles(capacity){
  const n=Math.max(0,Math.round(((Number(capacity)||40)-40)/30));
  return profiles(Array.from({length:n},()=>({position:'Assistant Coach'})));
 }
 function read(k){try{return JSON.parse(store().getItem(k)||'null')}catch{return null}}
 function load(){return read(key)||{teams:{},migrated:{}}}
 function write(v){try{store().setItem(key,JSON.stringify(v));return true}catch{return false}}
 function selectTeam(id,staff){
  team=String(id||'demo').replace(/-w-2026$/,'');selectedStaff=staff;coaches=profiles(staff);
  if(root.AssistantTeam&&(team==='demo'||staff.length||root.AssistantTeam.get(team))){root.AssistantTeam.ensure(team,coaches);let date;try{date=JSON.parse(store().getItem('swim-dynasty-unified-v1')||'{}').date}catch{}date||='2026-06-15';coaches=coachesAt(date)}
  const v=load();
  if(v.migrated[team])return;
  const before=read(prior),old={...(before?.teams?.[team]||{})},teamData={used:{},visits:{}};
  if(!before?.migrated&&!v.legacyMigrated){
   for(const [w,n] of Object.entries(read(legacy)||{}))old[w]=(old[w]||0)+n*4;
   v.legacyMigrated=true;
  }
  for(const [w,n] of Object.entries(old))if(Number.isFinite(n)&&n>0){
   const used={};let left=n;
   for(const c of coaches){const amount=Math.min(left,c.capacity);if(amount)used[c.id]=amount;left-=amount}
   if(left)used.head=(used.head||0)+left;
   teamData.used[w]=used;
  }
  v.teams[team]??=teamData;v.migrated[team]=true;write(v);
 }
 function roster(){return coaches.map(c=>({...c}))}
 function coachesAt(date){const base=profiles(selectedStaff),head=root.SchoolOffice?.headAt(team,date);if(head)base[0]={...base[0],name:head.name,ability:head.ability,headIdentity:head.id};return root.AssistantTeam?.get(team)?[base[0],...root.AssistantTeam.active(team,date).filter(c=>c.id!==head?.sourceId)]:base}
 function booked(hosting,id){return typeof hosting==='number'?hosting:hosting[id]||0}
 function breakdown(list,used={},hosting=0){return list.map(c=>{
  const bookedForCoach=booked(hosting,c.id),regular=used[c.id]||0;
  return {...c,used:regular,hosting:bookedForCoach,remaining:Math.max(0,c.capacity-regular-bookedForCoach)};
 })}
 // Phone and funding actions go to one coach; divisible work like training can be shared.
 function allocate(list,used={},n,hosting=0,split=false){
  if(!Number.isFinite(n)||n<=0)return null;
  const rows=breakdown(list,used,hosting).sort((a,b)=>(b.assignment==='recruiting')-(a.assignment==='recruiting')||b.remaining-a.remaining);
  if(!split){const c=rows.find(c=>c.remaining>=n);return c?{...used,[c.id]:(used[c.id]||0)+n}:null}
  if(rows.reduce((sum,c)=>sum+c.remaining,0)<n)return null;
  const next={...used};let left=n;
  while(left>0){
   rows.sort((a,b)=>b.remaining-a.remaining);
   const c=rows[0],part=Math.min(1,left,c.remaining);
   if(!part)return null;
   next[c.id]=(next[c.id]||0)+part;c.remaining-=part;left-=part;
  }
  return next;
 }
 // Group activities occupy the same actual time for every participating coach.
 function allocateGroup(list,used={},n,hosting=0){
  if(!Number.isFinite(n)||n<=0||!breakdown(list,used,hosting).every(c=>c.remaining>=n))return null;
  const result={...used};for(const c of list)result[c.id]=(result[c.id]||0)+n;return result;
 }
 function canHost(list,used,hosting=0,training=0){
  return breakdown(list,used,hosting).every(c=>c.remaining>=visitHours+training);
 }

 function teamData(v,id=team){return v.teams[id]??={used:{},visits:{}}}
 function visitBookings(t,w,except,school=team,staff){
  const out={},sessions=new Map();
  for(const [id,visit] of Object.entries(t.visits)){
   if(id===except||week(visit.date)!==w)continue;
   const set=sessions.get(visit.date)||new Set(),acting=root.SchoolOffice?.headAt(school,visit.date)?.sourceId;const active=new Set((staff||coachesAt(visit.date)).map(coach=>coach.id));
   for(const coach of visit.coaches){const worker=coach===acting?'head':coach;if(active.has(worker))set.add(worker)}
   sessions.set(visit.date,set);
  }
  for(const coaches of sessions.values())for(const coach of coaches)out[coach]=(out[coach]||0)+visitHours;
  return out;
 }

 // AI works on a transaction-local copy of the same used hours as manual actions.
 function runWeek(ai,date,rest,run,decisionOnly=false){
  const book=load(),w=week(date),entries=[];
  for(const school of Object.values(ai.teams||{})){
   if(school.id===ai.player||!school.coaches?.length)continue;
   const t=teamData(book,school.id),staff=school.coaches;
   const work={...t.used[w]},reserved=visitBookings(t,w,null,school.id,staff);
   for(const [id,n] of Object.entries(reserved))work[id]=(work[id]||0)+n;
   const row=(school.workWeeks??={})[w]={work,visits:0,bonus:{}};
   entries.push({school,t,staff,row,reserved,prior:{...work}});
   if(!rest&&!t.trained?.[w]){
    row.work=allocateGroup(staff,work,trainingHours);
    if(!row.work)throw Error('Training exceeds available hours: '+school.id+' '+w);
   }
   row.trained=!rest;
  }
  run();
  const reports=[];
  for(const {school,t,staff,row,reserved,prior} of entries){
   const training=rest?0:trainingHours;
   if(decisionOnly){
    for(const [id,n] of Object.entries(row.bonus)){
     const used=t.used[w]??={},actions=((t.actions??={})[w]??={})[id]??={};
     used[id]=(used[id]||0)+n;
     actions.bonusResearch=(actions.bonusResearch||0)+n;
    }
    delete school.workWeeks[w];
    continue;
   }
   const used=t.used[w]={...row.work};
   const coaches=staff.map(c=>{
    const id=c.id,host=row.visits?visitHours:0,visits=host+(reserved[id]||0);
    used[id]=(used[id]||0)+host-(reserved[id]||0);
    const total=used[id]+(reserved[id]||0),bonus=row.bonus[id]||0;
    const supervision=id==='head'?(row.supervision||0):0;
    const calls=total-supervision-host-(prior[id]||0)-(t.trained?.[w]?0:training)-bonus;
    const otherActions={...t.actions?.[w]?.[id]};
    if(supervision)otherActions.supervision=(otherActions.supervision||0)+supervision;
    otherActions.bonusResearch=(otherActions.bonusResearch||0)+bonus;
    otherActions.unclassified=total-training-visits-calls-Object.values(otherActions).reduce((a,b)=>a+b,0);
    if(total>c.capacity||calls<0||otherActions.unclassified<0)throw Error('Invalid hours: '+school.id+' '+w+' '+id);
    return {id,name:c.name||id,role:c.role,training,trainingSource:'recorded',recruitingCalls:calls,visits,otherActions,total,capacity:c.capacity};
   });
   if(training)(t.trained??={})[w]=true;
   reports.push({kind:'coach-week',team:school.id,date:w,rest,coaches,extraCalls:row.extraCalls||0});
   delete school.workWeeks[w];
  }
  if(entries.length&&!write(book))throw Error('Cannot save coach hours');
  return reports;
 }
 function hours(date){const t=teamData(load()),w=week(date);return breakdown(coachesAt(date),t.used[w],visitBookings(t,w))}
 function capacity(){return coaches.reduce((sum,c)=>sum+c.capacity,0)}
 function remaining(date){return hours(date).reduce((sum,c)=>sum+c.remaining,0)}
 function spend(date,n,{split=n>2,keep=0,headOnly=false,kind='recruiting',worker=null,group=false}={}){
  coaches=coachesAt(date);const v=load(),t=teamData(v),w=week(date),next=group?allocateGroup(coaches,t.used[w],n,visitBookings(t,w)):allocate(worker?coaches.filter(c=>c.id===worker):headOnly?coaches.filter(c=>c.role==='head'):coaches,t.used[w],n,visitBookings(t,w),split);
  if(!next||(keep&&!t.trained?.[w]&&!allocateGroup(coaches,next,keep,visitBookings(t,w))))return false;const worked=Object.keys(next).filter(id=>(next[id]||0)>(t.used[w]?.[id]||0));for(const id of worked){
   const bucket=((t.actions??={})[w]??={})[id]??={};
   bucket[kind]=(bucket[kind]||0)+next[id]-(t.used[w]?.[id]||0);
  }
  lastWorkerId=worked.length===1?worked[0]:null;t.used[w]=next;if(!write(v))return false;if(kind==='recruiting')root.AssistantTeam?.addExperience(team,date,'recruiting',worked.map(id=>id==='head'?(root.SchoolOffice?.headAt(team,date)?.sourceId||id):id),n);return true;
 }
 function spendGroup(date,n){
  coaches=coachesAt(date);const v=load(),t=teamData(v),w=week(date);t.trained??={};if(t.trained[w])return true;
  const next=allocateGroup(coaches,t.used[w],n,visitBookings(t,w));
  if(!next)return false;t.used[w]=next;t.trained[w]=true;if(!write(v))return false;root.AssistantTeam?.addExperience(team,date,'training',coaches.map(c=>c.id==='head'?(root.SchoolOffice?.headAt(team,date)?.sourceId||c.id):c.id),n);return true;
 }
 function canReserveVisit(id,date,training=trainingHours){
  const t=teamData(load()),w=week(date);
  return t.visits[id]?.date===date||Object.entries(t.visits).some(([key,v])=>key!==id&&v.date===date)||canHost(coachesAt(date),t.used[w],visitBookings(t,w,id),t.trained?.[w]?0:training);
 }
 function reserveVisit(id,date,training=trainingHours){
  if(!canReserveVisit(id,date,training))return false;
  const v=load();teamData(v).visits[id]={date,coaches:coachesAt(date).map(c=>c.id)};return write(v);
 }
 function updateUpcomingStaff(id,effective,adding){const v=load(),t=teamData(v);for(const visit of Object.values(t.visits)){if(visit.date<effective)continue;visit.coaches=(visit.coaches||[]).filter(c=>c!==id);if(adding)visit.coaches.push(id)}return write(v)}
 function hasUpcomingVisits(date){return Object.values(teamData(load()).visits).some(v=>v.date>=date)}
 function visitReservation(id){return teamData(load()).visits[id]||null}
 function restoreVisit(id,visit,school=team){
  const v=load(),t=v.teams[school];if(!t)return;
  if(visit)t.visits[id]=visit;else if(t.visits[id])delete t.visits[id];else return;
  return write(v);
 }
 const refresh=()=>selectTeam(team,selectedStaff);
 const assistantCount=()=>coaches.length-1;
 const api={runWeek,remaining,spend,week,selectTeam,capacity,assistantCount,annualSalaryEstimate:()=>assistantCount()*salary,headHours,efficiency,
  trainingHours,visitHours,profiles,legacyProfiles,roster,refresh,lastWorker:()=>lastWorkerId,hours,allocate,allocateGroup,spendGroup,breakdown,canHost,canReserveVisit,reserveVisit,visitReservation,restoreVisit,hasUpcomingVisits,updateUpcomingStaff};
 root.CoachEnergy=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
