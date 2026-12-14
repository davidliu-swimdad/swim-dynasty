'use strict';
// Annual team envelope. Values are gameplay assumptions, not actual university budgets.
window.CoachFinance=(()=>{
 const gameStorage=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const key='swim-dynasty-team-budget-v1',budget=2000000,salary=70000,annualEquipment=30000,annualTeamTravel=75000;
 function load(){try{return JSON.parse(gameStorage.getItem(key))||{}}catch{return {}}}
 function period(date){const y=Number(date.slice(0,4)),md=date.slice(5);return md<'06-15'?y-1:y}
 function teamKey(team){return String(team||'demo').replace(/-w-2026$/,'')}
 let cachedWorld=null,cachedVisits={},cachedState;
 function automaticVisits(team,year){
  if(!window.Dynasty?.state)return 0;
  const raw=gameStorage.getItem('swim-dynasty-unified-v1');
  if(raw===null||raw!==cachedWorld){
   cachedState=window.Dynasty.state();const ai=cachedState?.recruitAI;cachedVisits={};
   for(const cohort of ai?[...(ai.archive||[]),ai]:[])for(const [id,t] of Object.entries(cohort.teams||{}))for(const v of t.visits||[]){
    if(!v.date)continue;const key=id+'|'+period(v.date);cachedVisits[key]=(cachedVisits[key]||0)+(Number(v.cost)||0);
   }
   cachedWorld=raw;
  }
  return cachedVisits[teamKey(team)+'|'+year]||0;
 }
 function baselineTransferAid(world,team,year,id){
  let delta=0;
  for(const athlete of Object.values(world?.schools?.[team]?.athletes||{})){
   if(id&&athlete.id!==id)continue;
   for(const [start,raise] of Object.entries(athlete.retentionRaises||{}))
    if(raise.team===team&&year>=Number(start)&&year<raise.endYear)delta+=raise.increase;
  }
  for(const p of Object.values(world?.transferPortal||{})){
   if(!p.source||!p.closed||!p.to||p.from!==team||(id&&p.athleteId!==id)||
      year<period(p.openedOn)||year>=p.entryYear+4)continue;
   delta+=p.to===team?(p.baselineAidChange||0):-p.priorAward;
  }
  return delta;
 }
 function offerOpen(offer,world,date=world?.date){
  const current=Math.max(date?period(date)+2:2028,world?.recruitAI?.entryYear||2028,world?.recruitSolo?.entryYear||2028);
  return (Number(offer.entryYear)||2028)>=current&&(!date||!offer.deadline||date<=offer.deadline);
 }
 function annualRecruitAid(recruit,year){
  const term=Object.keys(recruit.annualAid||{}).map(Number).filter(y=>y<=year).sort((a,b)=>b-a)[0];
  return Number(recruit.annualAid?.[term]??recruit.aid)||0;
 }
 // Future years project the latest annual award. Confirmed records supersede tentative offers.
 function scholarshipReserve(team,year,state,world){
  const id=teamKey(team),signed=world?.commitments?.[id]||{};
  const withdrawn=new Set((world?.revokedCommitments?.[id]||[]).map(p=>String(p.personId)));
  const date=state?.date&&(!world?.date||state.date>world.date)?state.date:world?.date;
  const enrolled=p=>year>=(p.arrivalOn?period(p.arrivalOn):(Number(p.entryYear)||2028))&&year<(Number(p.entryYear)||2028)+(p.fifthYear?5:4)&&
   (!p.departedOn||year<period(p.departedOn));
  let total=0;
  for(const p of Object.values(signed))if(enrolled(p))total+=annualRecruitAid(p,year);
  for(const people of Object.values(world?.commitments||{}))
   for(const p of Object.values(people))if(!p.signedOn&&enrolled(p))total+=p.preSigning?.offers?.[id]?.aid??0;
  for(const athlete of Object.values(world?.schools?.[id]?.athletes||{}))
   if(athlete.fifthYearAward?.year===year&&!athlete.departedOn)total+=athlete.fifthYearAward.amount;
  const cohort=world?.recruitAI;
  if(cohort?.player===id&&year>=cohort.entryYear&&year<cohort.entryYear+4)
   for(const offer of cohort.teams?.[id]?.offers||[])if(offer.status==='pending')total+=offer.amount;
  for(const p of Object.values(world?.transferPortal||{})){
   const offer=p.offers?.[id];
   if(!p.to&&!p.closed&&offer?.fullCost>0&&offer.accepted===undefined&&year>=period(p.openedOn)&&year<p.entryYear+(p.fifthYear?5:4))total+=offer.reserved??offer.amount;
  }
  for(const [person,p] of Object.entries(state?.people?.[id]||{})){
   if(Object.entries(world?.commitments||{}).some(([other,people])=>other!==id&&people[person]?.flippedFrom===id))continue;
   if(signed[person]||withdrawn.has(person)||!(p.committed||(p.offered&&offerOpen(p,world,date)))||!enrolled(p))continue;
   total+=(Number(p.cost)||0)*(Number(p.percent)||0)/100+(Number(p.bonus)||0)/4;
  }
  return total;
 }
 function tuitionRate(athlete,costs){
  if(costs.resident===costs.nonresident&&costs.nonresident>0)return 'same-rate';
  const evidence=athlete.tuitionResidency;
  if(evidence?.status==='verified-resident'&&evidence.source&&costs.state&&evidence.state===costs.state&&costs.resident>0)return 'resident';
  return 'nonresident';
 }
 function fixedRecruitAid(recruit,costs={}){
  const full=(recruit.locationState&&recruit.locationState===costs.state?costs.resident:costs.nonresident)||70000;
  const rank=recruit.ranking2027||10000;
  return full*(rank<=50?1:rank<=150?.75:rank<=500?.5:.25);
 }
 function rosterAid(school,costs={}){
  const members=school.roster.filter(a=>a.discipline==='swimming'),marks=new Map(),points=new Map();
  for(const r of school.history||[]){
   if(!r.date||r.date>'2026-06-15'||(r.relay&&!r.relayLeadOff)||r.flag||(r.course&&r.course!=='SCY'))continue;
   if(!marks.has(r.event))marks.set(r.event,new Map());
   const event=marks.get(r.event);
   if(!event.has(r.id)||r.seconds<event.get(r.id))event.set(r.id,r.seconds);
  }
  for(const event of marks.values())Array.from(event).sort((a,b)=>a[1]-b[1]).slice(0,8).forEach(([id],i)=>points.set(id,(points.get(id)||0)+8-i));
  members.sort((a,b)=>(points.get(b.id)||0)-(points.get(a.id)||0)||a.name.localeCompare(b.name));
  const outOfState=costs.nonresident||70000;
  return Object.fromEntries(members.map((a,i)=>{
   const fraction=points.get(a.id)?(i<4?1:i<10?.75:.5):.25;
   const rate=tuitionRate(a,costs),price=rate==='resident'?costs.resident:outOfState;
   return [a.id,{amount:price*fraction,fraction,legacyAmount:outOfState*fraction,rate}];
  }));
 }
 function rosterAidAmount(estimate,record){
  if(!record||record.aidSource==='estimated'||record.aid==null)return estimate?.amount??0;
  // Old saves stored the calculated amount without indicating its origin.
  if(!record.aidSource&&record.aid===estimate?.legacyAmount)return estimate.amount;
  return record.aid;
 }
 function classBuffer(team,year,state){
  const value=state?.buffers?.[teamKey(team)];
  return typeof value==='number'?(year===2028?value:0):(value?.[year]||0);
 }
 function salaryRoom(start,lastYear,balance){
  const first=period(start);
  let limit=Infinity;
  for(let y=first;y<=Math.max(first+1,lastYear);y++){
   const end=Date.parse((y+1)+'-06-15');
   const fraction=y===first?(end-Date.parse(start))/(end-Date.parse(y+'-06-15')):1;
   limit=Math.min(limit,balance(y)/fraction);
  }
  return Math.floor(limit);
 }
 function summary(team,date,count,aid=0,reserved=0,extra=0){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(count)||count<0||[aid,reserved,extra].some(n=>!Number.isFinite(n)||n<0))throw Error('Invalid budget input');const y=period(date),recorded=load()[teamKey(team)]?.[y]||{},expenses={...recorded,equipment:(recorded.equipment||0)+annualEquipment,travel:(recorded.travel||0)+annualTeamTravel,visits:(recorded.visits||0)+automaticVisits(team,y)},payroll=window.AssistantTeam?.annualPayroll(team,y)??count*salary,spent=Object.values(expenses).reduce((s,n)=>s+n,0),annualBudget=window.SchoolOffice?.budget(team,y,date)??budget,adjustedAid=Math.max(0,aid+baselineTransferAid(cachedState,teamKey(team),y)),books=cachedState?.credit?.[teamKey(team)],credit=(books?.[y]?.debt||0)+(books?.[y]?.carry||0)-(books?.[y-1]?.debt||books?.[y-1]?.carry||0),remaining=annualBudget+credit+extra-payroll-adjustedAid-reserved-spent;return {year:y,budget:annualBudget,credit,extra,assistants:count,payroll,expense:payroll,aid:adjustedAid,reserved,expenses,spent,remaining}}
 function spend(team,date,category,amount,count=0,aid=0,reserved=0,extra=0){if(!['recruiting','travel','equipment','visits','athleteSupport','teamBuilding'].includes(category)||!Number.isFinite(amount)||amount<=0)return false;const b=summary(team,date,count,aid,reserved,extra);if(b.remaining<amount)return false;let x=load(),id=teamKey(team),y=period(date);x[id]??={};x[id][y]??={};x[id][y][category]=(x[id][y][category]||0)+amount;gameStorage.setItem(key,JSON.stringify(x));return true}
 function settle(team,date,count){return summary(team,date,count)}
 return {fixedRecruitAid,baselineTransferAid,annualRecruitAid,offerOpen,scholarshipReserve,rosterAid,rosterAidAmount,classBuffer,salaryRoom,summary,spend,settle,period,budget,salary,annualEquipment,annualTeamTravel,key};
})();
