'use strict';
// Incremental opponent recruiting. All state is serializable in the unified save.
(function(root){
function next(s){s.random=(Math.imul(s.random,1664525)+1013904223)>>>0;return s.random/4294967296}
const VISIT_COST=1500;
const BONUS_LIMIT=10000,BONUS_HOURS=3;
const annualBonus=offer=>(Number(offer?.bonus)||0)/4;
function canAddBonus(ai,id,team,offer,date,playerState){
 if(!ai||ai.decisions[id]||!offer||offer.percent!==100||offer.bonus)return false;
 const player=playerState?.people?.[ai.player]?.[id];
 if(team!==ai.player&&player?.offered&&player.percent===100&&player.visit<=date&&(!player.deadline||player.deadline>=date))return true;
 return Object.values(ai.teams).some(t=>t.id!==team&&t.offers.some(o=>o.person===id&&o.percent===100&&o.status==='pending'&&o.date<=date));
}
function validBonus(amount,annualRoom){
 return Number.isInteger(amount)&&amount>=500&&amount<=BONUS_LIMIT&&amount/4<=annualRoom;
}
function opponentBonuses(ai,id,date,playerState){
 for(const team of Object.values(ai.teams)){
  const offer=team.offers.find(o=>o.person===id&&o.status==='pending'&&o.date<=date);
  if(!canAddBonus(ai,id,team.id,offer,date,playerState))continue;
  const chance=outsideRoll(ai.outsideSeed,id+'|bonus|'+team.id,date);
  const willingness=.35;
  if(chance>=willingness)continue;
  const annualRoom=Math.min(team.pool,...aidYears(ai).map(year=>team.years[year]??0));
  const ceiling=Math.min(8000,500*Math.floor(annualRoom*4/500));
  if(!validBonus(ceiling,annualRoom))continue;
  const floor=Math.min(2000,ceiling);
  const amount=floor+500*Math.floor(chance/willingness*((ceiling-floor)/500+1));
  const week=workWeek(team,date), hours=coachTime();
  const work=hours.allocate(staff(team),week.work,BONUS_HOURS,week.hosting||0);
  if(!work)continue;
  for(const [id,n] of Object.entries(work)){
   const delta=n-(week.work[id]||0);
   if(delta)(week.bonus??={})[id]=(week.bonus[id]||0)+delta;
  }
  week.work=work;
  offer.bonus=amount;
  offer.amount+=annualBonus(offer);
  team.pool-=annualBonus(offer);
  for(const year of aidYears(ai))team.years[year]-=annualBonus(offer);
 }
}
const recruitingYear=ai=>(ai.entryYear||2028)-2;
const aidYears=ai=>Array.from({length:4},(_,i)=>(ai.entryYear||2028)+i);
const seasonDate=(ai,monthDay)=>recruitingYear(ai)+'-'+monthDay;
function groupVisitDates(ai,team){
 if(team.groupDates)return team.groupDates;
 const date=new Date(seasonDate(ai,team.name==='Stanford'?'09-19':'09-01')+'T12:00:00Z');
 date.setUTCDate(date.getUTCDate()+(6-date.getUTCDay()+7)%7);
 const first=date.toISOString().slice(0,10);
 date.setUTCDate(date.getUTCDate()+21);
 return [first,date.toISOString().slice(0,10)];
}
const coachTime=()=>root.CoachEnergy||(typeof module!=='undefined'?require('./coach-energy.js'):null);
function staff(t){return t.coaches??=coachTime().legacyProfiles(t.capacity)}
function workWeek(t,date){const w=coachTime().week(date);return (t.workWeeks??={})[w]??={work:{},visits:0}}
function addHost(x,t,date,p){
 const week=workWeek(t,date),hours=coachTime();
 const domains=week.domains??=[];
 domains.push(hours.visitDomain(p,date));
 const hosts=hours.hosts(staff(t),week.work,0,0,domains,x,t.id);
 if(!hosts)throw Error('No available visit hosts: '+t.id);
 week.hosting=Object.fromEntries(hosts.map(id=>[id,hours.visitHours]));
 week.visits=1;
}
function canHost(t,date){
 const w=workWeek(t,date),hours=coachTime();
 return w.visits>0||hours.canHost(staff(t),w.work,0);
} // Estimated airfare 800, lodging 400, meals/local transport 300.
function grade(p){return Number(p.ranking2028)||9999}
function init(data,baseline,options){let teams={};for(const s of data.schools){let b=baseline[s.id];if(!b)continue;teams[s.id]={id:s.id,name:s.name,cost:data.schoolCosts?.[s.name]||{},remaining26:b.remaining26,remaining27:b.remaining27,years:{...b.years},basis:b.basis||Object.fromEntries([(options.entryYear||2028)-2,(options.entryYear||2028)-1,...Object.keys(b.years||{})].map(y=>[y,{budget:root.SchoolOffice?.budget(s.id,Number(y))??2000000,payroll:root.AssistantTeam?.annualPayroll(s.id,Number(y))??null}])),pool:b.pool,gaps:JSON.parse(JSON.stringify(b.gaps)),capacity:b.capacity,coaches:JSON.parse(JSON.stringify(b.coaches??coachTime().legacyProfiles(b.capacity))),strategy:options.strategies?.[s.id]||options.strategy||'baseline',workWeeks:{},calls:{},visits:[],offers:[],commits:[]}}let people=data.people.filter(p=>grade(p)<=300).map(p=>({id:p.id,name:p.name,profile:p.profile,datahubProfile:p.datahubProfile,ranking2028:p.ranking2028,entryYear:p.entryYear,synthetic:!!p.synthetic,estimatedClass:!!p.estimatedClass,classEvidence:p.classEvidence,ageGroups:p.ageGroups,club:p.club||p.clubName,locationState:p.locationState,marks:(p.marks||[]).filter(m=>m.date&&m.date<=((options.entryYear||2028)-2)+'-06-15'&&(!m.relay||m.relayLeadOff)&&!m.flag&&(!m.course||m.course==='SCY'))}));return {version:1,cohorts:Object.fromEntries(Object.entries(data.cohorts||{}).map(([year,people])=>[year,people.filter(p=>grade(p)<=300)])),entryYear:options.entryYear||2028,random:Number(options.seed)>>>0||1,outsideSeed:Number(options.seed)>>>0||1,player:options.player||null,teams,people,contacts:{},decisions:{},processed:[],log:[]}}
// Later classes use anonymous simulated athletes, never a real swimmer's name or profile.
function generateClass(templates,entryYear,seed){
 if(!Number.isInteger(entryYear)||entryYear<2029)throw Error('Invalid simulated class');
 const usable=templates.filter(p=>Array.isArray(p.marks)&&p.marks.some(m=>Number.isFinite(m.seconds)&&m.seconds>0)).sort((a,b)=>grade(a)-grade(b));
 if(!usable.length)throw Error('No source distribution available');
 let random=Number(seed)>>>0||1;
 const roll=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296};
 return usable.map((_,i)=>{
  const near=Math.max(0,Math.min(usable.length-1,i+Math.round((roll()-.5)*Math.min(30,usable.length/5)))),template=usable[near],variation=.98+roll()*.04;
  return {id:'sim-'+entryYear+'-'+(i+1),name:'Simulated '+entryYear+' #'+(i+1),entryYear,synthetic:true,ranking2028:i+1,locationState:template.locationState,marks:template.marks.filter(m=>Number.isFinite(m.seconds)&&m.seconds>0).map(m=>({event:m.event,date:(entryYear-2)+'-06-01',seconds:Math.round(m.seconds*variation*100)/100,course:'SCY',kind:'simulated',relay:!!m.relay,relayLeadOff:!!m.relayLeadOff}))};
 });
}
// Candidate marks are stable during one synchronous step. Never persist this
// cache: edits, imported saves and later weeks must see the current marks.
let stepBestCache=null;
function best(p){if(stepBestCache?.has(p))return stepBestCache.get(p);let out={},real=new Set();for(const m of p.marks){if(!Number.isFinite(m.seconds))continue;if(m.kind!=='converted'){if(!real.has(m.event)||m.seconds<out[m.event])out[m.event]=m.seconds;real.add(m.event)}else if(!real.has(m.event)&&(!out[m.event]||m.seconds<out[m.event]))out[m.event]=m.seconds}stepBestCache?.set(p,out);return out}
// Pending offers reserve needs as well as money; they remain valid promises.
function availableGaps(team){let gaps=JSON.parse(JSON.stringify(team.gaps));for(const offer of team.offers)if(offer.status==='pending')for(const r of offer.reserved||[]){let list=gaps[r.event]||[],i=list.indexOf(r.threshold);if(i>=0)list.splice(i,1)}return gaps}
function reservations(team,p,followUp=false){let gaps=followUp?JSON.parse(JSON.stringify(team.gaps)):availableGaps(team),result=[];for(const [event,time] of Object.entries(best(p))){let list=gaps[event]||[],i=list.findIndex(x=>time<=x*1.05);if(i>=0)result.push({event,threshold:list.splice(i,1)[0]})}return result}
function fit(team,p){return reservations(team,p).length}
function playerCommitted(x,id){let ai=x.recruitAI;if(!ai||ai.decisions[id])return;ai.decisions[id]='committed';for(const t of Object.values(ai.teams))for(const o of t.offers)if(o.person===id&&o.status==='pending'){o.status='released';t.pool+=o.amount;for(const y of aidYears(ai))t.years[y]+=o.amount}}
const schoolRank={'Virginia':1,'Stanford':2,'Texas':3,'California':4,'Tennessee':5,'Michigan':6,'Indiana':7,'Louisville':8,'NC State':9,'Florida':10,'Alabama':11,'Ohio St':12,'Wisconsin':13,'Southern California':14,'Georgia':15,'Minnesota':16};
function offerPreference(world,person,team,date,uncovered,role){
 // Once attendance is fully funded, extra allowances have less pull than avoiding tuition costs.
 const effectiveCost=uncovered<0?uncovered*.25:uncovered;
 const D=root.Dynasty;
 if(!D?.swimmerPreferences||!world.schools)
  return -effectiveCost/7000+(40-(schoolRank[team?.name]||30))/(grade(person)<=25?40:60);
 const w=D.swimmerPreferences(person,world);
 const development=team?D.expectedDevelopment(world,team.id,date,person):.44;
 const academics=D.academicFit(person,team?.id||'outside');
 const region=team?(D.regionalFit?.(person,team.id,team.cost?.state,w.regionMode)??0):0;
 const swimming=w.trainingShare*development+(1-w.trainingShare)*role;
 return -effectiveCost/7000*(.55+1.35*w.aid/100)+3.6*w.swimming/100*swimming+2*w.academics/100*academics+3*(w.region??0)/100*region;
}
const OFFER_CALL_WEIGHT=.09, OFFER_RANDOM_WEIGHT=.225;
function finish(x,ai,id,date,playerState){
 const entries=[];
 for(const t of Object.values(ai.teams))for(const o of t.offers){
  if(o.person===id&&o.status==='pending'&&(!o.date||o.date<=date))entries.push({t,o});
 }
 const p=ai.people.find(x=>x.id===id);
 if(!p)return;
 const player=playerState?.people?.[ai.player]?.[id];
 const canComparePlayer=player?.offered&&player.visit&&player.visit<=date&&(!player.deadline||player.deadline>=date);
 if(!entries.length&&!canComparePlayer)return;
 const outsideCost=next(ai)<.12?0:25000+next(ai)*45000,outsideRank=5+next(ai)*35;
 let choice={id:'outside',score:(root.Dynasty?.swimmerPreferences&&x.schools?
  offerPreference(x,p,null,date,outsideCost,.5):-outsideCost/7000+(40-outsideRank)/(grade(p)<=25?40:60))+next(ai)*OFFER_RANDOM_WEIGHT};
 // Capture the already-drawn scores only after coaching decisions are over.
 // A private diagnostic reports a margin, never a rival's preferences.
 let own,other=choice.score;
 function compare(team,score){
  if(team===root.PlaytestFocus)own=score;
  else other=Math.max(other,score);
  if(score>choice.score)choice={id:team,score};
 }
 for(const {t,o} of entries){
  const role=root.Dynasty?.recruitProjection&&x.schools?
   root.Dynasty.recruitProjection(x,{...p,entryYear:p.entryYear||ai.entryYear},t.id,date).opportunity:
   Math.min(1,(o.reserved?.length||0)/4);
  const score=offerPreference(x,p,t,date,o.cost-o.amount,role)+
   Math.min(2,Math.max(0,(t.calls[id]||0)-2))*OFFER_CALL_WEIGHT*(t.recruitingQuality?.[id]??1)+next(ai)*OFFER_RANDOM_WEIGHT;
  compare(t.id,score);
 }
 if(canComparePlayer){
  const amount=(player.cost||0)*(player.percent||0)/100+annualBonus(player);
  const role=root.Dynasty?.recruitProjection&&x.schools?
   root.Dynasty.recruitProjection(x,{...p,entryYear:p.entryYear||ai.entryYear},ai.player,date).opportunity:
   ai.teams[ai.player]?Math.min(1,fit(ai.teams[ai.player],p)/4):.5;
  const score=offerPreference(x,p,ai.teams[ai.player],date,(player.cost||0)-amount,role)+
   Math.min(2,Math.max(0,(player.calls||0)-2))*OFFER_CALL_WEIGHT*(player.recruitingQuality??1)+next(ai)*OFFER_RANDOM_WEIGHT;
  compare(ai.player,score);
 }
 ai.decisions[id]=choice.id;
 if(own!==undefined&&root.PlaytestFocus)root.PlaytestTrace?.({kind:'recruit-decision',date,year:ai.entryYear,
  team:root.PlaytestFocus,person:id,name:p.name,destination:choice.id,margin:Math.round((own-other)*1000)/1000});
 for(const {t,o} of entries){o.status=t.id===choice.id?'accepted':'released';if(o.status==='released'){t.pool+=o.amount;for(const y of aidYears(ai))t.years[y]+=o.amount;continue}t.commits.push({person:id,date,percent:o.percent,amount:o.amount});if(o.reserved){for(const r of o.reserved){let g=t.gaps[r.event]||[],j=g.indexOf(r.threshold);if(j>=0)g.splice(j,1)}}else{for(const [e,time] of Object.entries(best(p))){let g=t.gaps[e]||[],j=g.findIndex(v=>time<=v);if(j>=0)g.splice(j,1)}}x.commitments??={};x.commitments[t.id]??={};x.commitments[t.id][id]={id:'recruit-'+id,personId:id,ranking2028:p.ranking2028,name:p.name,profile:p.profile,datahubProfile:p.datahubProfile,locationState:p.locationState,entryYear:ai.entryYear||2028,entryDate:(ai.entryYear||2028)+'-09-01',committedOn:date,fullCost:o.cost,aid:o.amount,bonus:o.bonus||0,marks:p.marks};root.Dynasty?.addCommitmentAffinity?.(x,x.commitments[t.id][id],t.id);ai.log.push({date,person:id,team:t.id,percent:o.percent,bonus:o.bonus||0})}if(player?.offered&&player.visit&&player.visit<=date&&(!player.deadline||player.deadline>=date)){player.offered=false;if(choice.id===ai.player){player.committed=true;player.committedOn=date;player.interest='committed';x.commitments??={};x.commitments[ai.player]??={};x.commitments[ai.player][id]={id:'recruit-'+id,personId:id,ranking2028:p.ranking2028,name:p.name,profile:p.profile,datahubProfile:p.datahubProfile,locationState:p.locationState,entryYear:ai.entryYear||2028,entryDate:(ai.entryYear||2028)+'-09-01',committedOn:date,fullCost:player.cost,aid:(player.cost||0)*(player.percent||0)/100+annualBonus(player),bonus:player.bonus||0,marks:p.marks};root.Dynasty?.addCommitmentAffinity?.(x,x.commitments[ai.player][id],ai.player);ai.log.push({date,person:id,team:ai.player,percent:player.percent,bonus:player.bonus||0})}else player.interest='unsure'}}
// A lightweight outside-school opportunity, independent of modeled-team offers.
// These probabilities are provisional gameplay parameters, not observed placements.
function outsideRoll(seed,id,date){let h=(Number(seed)>>>0)||1;for(const c of String(id)+'|'+date)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296}
function contactQuality(world,team,date,person,ability=1,club=person.club||person.clubName){
 return ability*(root.SchoolOffice?.recruitingTrust(team,date,world,club)??1);
}
function acceptsVisit(world,seed,team,person,date,club){
 const trust=contactQuality(world,team,world.date||date,person,1,club);
 return outsideRoll(seed,person.id+'|visit-trust|'+team,date)<trust;
}
// Signals are indications based on contact, need and available aid, not binding offers.
function indicativeTopFull(ai,p,visits){
 return Object.values(ai.teams).filter(t=>{
  if(t.id===ai.player||(schoolRank[t.name]||30)>5||(t.calls[p.id]||0)<2||t.remaining26<VISIT_COST||t.capacity<29||t.remaining27<0||!fit(t,p)||visits.some(v=>v.school===t.id))return false;
  const c=t.cost,cost=(p.locationState&&p.locationState===c.state?c.resident:c.nonresident)||70000;
  return Math.min(t.pool,...Object.values(t.years))>=cost;
 });
}
// A top prospect compares simultaneous invitations; processing order is not a preference.
// Budget and need are checked again before the visit is charged.
function preferredVisit(ai,p,date,world,visited){
 let choices=[];
 for(const t of Object.values(ai.teams)){
  if(t.id===ai.player||t.remaining26<VISIT_COST||!canHost(t,date)||visited.has(p.id)||(t.calls[p.id]||0)<2)continue;
  const groupDates=groupVisitDates(ai,t);
  if(date<groupDates.at(-1)&&!groupDates.includes(date))continue;
  if((ai.contacts[p.id]||[]).some(v=>v.school===t.id)||(world.recruitVisits?.[p.id]||[]).some(v=>v.date===date)||!fit(t,p)||
     !acceptsVisit(world,ai.outsideSeed,t.id,p,date))continue;
  let c=t.cost,cost=(p.locationState&&p.locationState===c.state?c.resident:c.nonresident)||70000,available=t.remaining27<0?0:Math.max(0,Math.min(t.pool,...Object.values(t.years)));
  let want=grade(p)<=25?1:.75,pct=Math.max(...[0,.25,.5,.75,1].filter(v=>v<=want&&v*cost<=available));
  if((grade(p)<=25&&pct<.75)||(grade(p)<=50&&pct<.5))continue;
  const score=(root.Dynasty?.swimmerPreferences&&world.schools?offerPreference(world,p,t,date,cost*(1-pct),Math.min(1,fit(t,p)/4)):-(cost*(1-pct))/7000+(40-(schoolRank[t.name]||30))/30)+outsideRoll(ai.outsideSeed,p.id+'|visit|'+t.id,date)*.35;
  choices.push({id:t.id,score});
 }
 choices.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 // Before October, some top recruits hold a visit slot for a stronger option.
 // This is probabilistic and never uses a candidate's real commitment.
 const choice=choices[0],team=choice&&ai.teams[choice.id];
 if(choice&&grade(p)<=10&&(schoolRank[team.name]||30)>5){
  const existing=Object.values(ai.teams).some(t=>(schoolRank[t.name]||30)<=5&&t.offers.some(o=>o.person===p.id&&o.status==='pending'&&o.percent===100));
  const signals=date<seasonDate(ai,'11-01')&&indicativeTopFull(ai,p,ai.contacts[p.id]||[]).length>0;
  if((existing||signals)&&outsideRoll(ai.outsideSeed,p.id+'|signal-wait|'+team.id,date)<.97)return;
 }
 if(choice&&grade(p)<=25&&date<seasonDate(ai,'10-01')&&(schoolRank[team.name]||30)>=8&&outsideRoll(ai.outsideSeed,p.id+'|wait|'+team.id,date)<.65)return;
 return choice?.id;
}
function outsideOpportunities(ai,date,playerState){
 if(date<seasonDate(ai,'09-01')||date>seasonDate(ai,'11-30'))return;
 for(const p of ai.people){
  const playerRecruit=playerState?.people?.[ai.player]?.[p.id];
  if(ai.decisions[p.id]||(playerRecruit?.offered&&(!playerRecruit.deadline||playerRecruit.deadline>=date)))continue;
  if(Object.values(ai.teams).some(t=>t.offers.some(o=>o.person===p.id&&o.status==='pending')))continue;
  const daysUntilVisit=(Date.parse(playerRecruit?.visit)-Date.parse(date))/86400000;
  if(Math.abs(daysUntilVisit)<=7)continue;
  const rank=grade(p),late=date>=seasonDate(ai,'11-01');
  const probability=rank<=25?(late?.025:.012):rank<=50?(late?.035:.02):rank<=100?(late?.07:.045):rank<=200?(late?.18:.12):(late?.25:.20);
  const bookingFactor=daysUntilVisit>7?.5:1;
  if(outsideRoll(ai.outsideSeed,p.id,date)<probability*bookingFactor){ai.decisions[p.id]='outside';ai.log.push({date,person:p.id,team:'outside',kind:'outside-opportunity'})}
 }
}
// A request and the weekly calendar use the same candidate timing and comparison.
function availableWeekend(ai,p,date){
 return outsideRoll(ai.outsideSeed,p.id+'|weekend-availability',date)<.70;
}
function groupFit(world,t,p,date){
 const needs=reservations(t,p,true),times=best(p),par=root.Dynasty?.strokePar;
 if(!par)return needs.length>0;
 const primary=Object.keys(times).filter(e=>par[e]).sort((a,b)=>times[a]/par[a]-times[b]/par[b]).slice(0,3);
 const match=needs.some(n=>primary.includes(n.event));
 if(match&&grade(p)<=25)return true;
 const terms=offerTerms(world.recruitAI,t,p,1,Math.max(0,...t.offers.filter(o=>o.status==='pending').map(o=>o.amount)));
 if(!terms.viable||(!terms.pct&&grade(p)<=100))return false;
 if(match)return true;
 return grade(p)<=100&&needsInsurance(t)&&primary.some(e=>times[e]<=par[e])&&
  (root.Dynasty.recruitAffinity?.(world,p,t.id)??50)>=55;
}
function planGroupWeekends(world,ai,date){
 if(ai.groupCalendarPlanned||Object.keys(ai.teams).length!==16)return;
 ai.groupCalendarPlanned=true;
 if(Object.values(ai.teams).some(t=>t.visits.length))return;
 const saturdays=[];
 for(const day=new Date(date+'T12:00:00Z');day.toISOString().slice(0,10)<=seasonDate(ai,'10-31');day.setUTCDate(day.getUTCDate()+1)){
  const value=day.toISOString().slice(0,10);
  if(day.getUTCDay()===6&&value>=seasonDate(ai,'09-01'))saturdays.push(value);
 }
 const taken=new Set();
 const teams=Object.values(ai.teams).filter(t=>t.id!==ai.player)
  .sort((a,b)=>outsideRoll(ai.outsideSeed,a.id,'calendar')-outsideRoll(ai.outsideSeed,b.id,'calendar'));
 for(const t of teams){
  const dates=saturdays.filter(d=>(t.name!=='Stanford'||d>=seasonDate(ai,'09-19'))&&canHost(t,d));
  const prospects=ai.people.filter(p=>p.marks.length&&!ai.decisions[p.id]&&(t.calls[p.id]||0)>=2&&groupFit(world,t,p,date));
  const availability=new Map(dates.map(d=>[d,prospects.filter(p=>availableWeekend(ai,p,d)&&
   !(world.recruitVisits?.[p.id]||[]).some(v=>v.date===d)&&acceptsVisit(world,ai.outsideSeed,t.id,p,d))]));
  const pairs=dates.flatMap((a,i)=>dates.slice(i+1).map(b=>{
   const candidates=new Set([...availability.get(a),...availability.get(b)]);
   const clear=[...candidates].filter(p=>[a,b].some(d=>availability.get(d).includes(p)&&!taken.has(p.id+'|'+d))).length;
   return {dates:[a,b],candidates,clear};
  })).sort((a,b)=>b.clear-a.clear||b.candidates.size-a.candidates.size);
  if(!pairs.length)continue;
  const pair=pairs[0];
  const third=dates.filter(d=>!pair.dates.includes(d)&&d>pair.dates[1]).map(d=>({date:d,extra:availability.get(d).filter(p=>!pair.candidates.has(p)).length})).sort((a,b)=>b.extra-a.extra||a.date.localeCompare(b.date))[0];
  if(third&&third.extra>=5&&third.extra>=pair.candidates.size*.1){pair.dates.push(third.date);for(const p of availability.get(third.date))pair.candidates.add(p)}
  t.groupDates=pair.dates;
  // Hold enough cash for the second group weekend and a small targeted-visit
  // reserve. The reserve is bookkeeping only until a later visit is booked.
  t.visitPlan={groupDates:pair.dates,groupBudget:pair.dates.length*VISIT_COST,targetedReserve:2*VISIT_COST};
  for(const p of pair.candidates){
   const choices=pair.dates.filter(d=>availability.get(d).includes(p));
   const slot=choices.find(d=>!taken.has(p.id+'|'+d))||choices[0];
   taken.add(p.id+'|'+slot);
  }
 }
}
function visitTrace(ai,p,date,stage,school){
 if(root.PlaytestTrace&&grade(p)<=25)root.PlaytestTrace({kind:'visit-audit',year:ai.entryYear,date,id:p.id,name:p.name,rank:grade(p),stage,school});
}
function groupInvitations(world,ai,date){
 const teams=Object.values(ai.teams).filter(t=>t.id!==ai.player&&t.groupDates?.includes(date)&&t.remaining26>=VISIT_COST&&canHost(t,date));
 const invitations=new Map();
 if(!teams.length)return invitations;
 for(const p of ai.people){
  const visits=ai.contacts[p.id]||[],manual=world.recruitVisits?.[p.id]||[];
  if(ai.decisions[p.id]||!p.marks.length||visits.length+manual.length>=5||
     manual.some(v=>v.date===date)||!availableWeekend(ai,p,date))continue;
  const choices=teams.filter(t=>(t.calls[p.id]||0)>=2&&!visits.some(v=>v.school===t.id)&&groupFit(world,t,p,date)).filter(t=>{
   visitTrace(ai,p,date,'group-invited',t.id);
   const willing=acceptsVisit(world,ai.outsideSeed,t.id,p,date);
   visitTrace(ai,p,date,willing?'group-willing':'group-declined',t.id);
   return willing;
  }).map(t=>({id:t.id,score:offerPreference(world,p,t,date,0,.5)+outsideRoll(ai.outsideSeed,p.id+'|group|'+t.id,date)*.225}))
   .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  if(choices.length){
   invitations.set(p.id,choices[0].id);
   visitTrace(ai,p,date,'group-selected',choices[0].id);
  }
 }
 return invitations;
}
function tryDecision(x,ai,id,date,playerState){
 if(ai.decisions[id])return ai.decisions[id];const prospect=ai.people.find(p=>p.id===id);if(!prospect)return null;
 const player=playerState?.people?.[ai.player]?.[id];const playerOffer=player?.offered&&player.visit&&player.visit<=date&&(!player.deadline||player.deadline>=date);
 const offers=Object.values(ai.teams).flatMap(t=>t.offers.filter(o=>o.person===id&&o.status==='pending'&&(!o.date||o.date<=date)));if(!offers.length&&!playerOffer)return null;
 const visits=[...(ai.contacts[id]||[]),...(x.recruitVisits?.[id]||[])].filter(v=>v.date<=date);
 const wait=reason=>{visitTrace(ai,prospect,date,reason);return null};
 if(visits.some(v=>v.date===date))return wait('visit-day');
 const deadlineDue=playerOffer&&player.deadline&&Date.parse(player.deadline)-Date.parse(date)<7*86400000;
 if(!deadlineDue&&visits.length<5&&Object.keys(ai.teams).length===16){
  const acceptedFutureVisit=(x.recruitVisits?.[id]||[]).some(v=>v.date>=date&&v.date<=seasonDate(ai,'11-30')&&
   v.date!==date&&Object.values(ai.teams).some(t=>t.id===v.school&&t.remaining26>=VISIT_COST));
  if(acceptedFutureVisit)return wait('accepted-future-visit');
 }
 const waitRoll=reason=>ai.groupCalendarPlanned?outsideRoll(ai.outsideSeed,id+'|wait|'+reason,date):next(ai);
 const playerNet=playerOffer?(player.cost||0)*(1-player.percent/100):Infinity;
 const currentBest=Math.min(playerNet,...offers.map(o=>o.cost-o.amount));
 // Compare against the best rank at the cheapest price, not a costlier offer.
 const bestRank=Math.min(...Object.values(ai.teams).filter(t=>
  (playerOffer&&t.id===ai.player&&playerNet===currentBest)||
  t.offers.some(o=>o.cost-o.amount===currentBest&&offers.includes(o))
 ).map(t=>schoolRank[t.name]||30));
 const pendingVisits=Object.values(ai.teams).filter(t=>t.id!==ai.player&&t.remaining26>=VISIT_COST&&t.capacity>=29&&(t.calls[id]||0)>=2&&!visits.some(v=>v.school===t.id)&&fit(t,prospect)>0).filter(t=>{
  if(!ai.groupCalendarPlanned)return true;
  const {pct,cost,viable}=offerTerms(ai,t,prospect,1);
  return viable&&(cost*(1-pct)<currentBest||(cost*(1-pct)===currentBest&&(schoolRank[t.name]||30)<bestRank));
 }).length;
 const full=offers.some(o=>o.percent===100)||(playerOffer&&player.percent===100);
 const eligible=deadlineDue||visits.length>=2||date>=seasonDate(ai,'11-21')||(full&&waitRoll("early")<(grade(prospect)<=25?.04:.1));if(!eligible)return wait('too-early');
 if(!deadlineDue&&grade(prospect)<=10&&visits.length<3&&date<seasonDate(ai,'11-01')){
  const ranks=offers.map(o=>schoolRank[Object.values(ai.teams).find(t=>t.offers.includes(o))?.name]||30);if(playerOffer)ranks.push(schoolRank[ai.teams[ai.player]?.name]||30);
  if(indicativeTopFull(ai,prospect,visits).some(t=>(schoolRank[t.name]||30)<Math.min(...ranks))&&waitRoll("stronger")<.98)return wait('stronger-signal');
 }
 if(!deadlineDue&&date<seasonDate(ai,'11-21')&&visits.length<5&&pendingVisits>0&&waitRoll("possible")<(grade(prospect)<=25?.95:grade(prospect)<=50?.85:.65))return wait('possible-visit');
 opponentBonuses(ai,id,date,playerState);
 finish(x,ai,id,date,playerState);return ai.decisions[id]||null;
}
function settleWeek(x,ai,date,comparisonDate,playerState){
 const players=playerState?.people?.[ai.player]||{};
 const candidates=new Set([...Object.keys(ai.contacts),...Object.keys(players)]);
 const rankingCache=new Map();
 promoteBackups(ai,comparisonDate,x,rankingCache);
 for(const id of candidates){
  const player=players[id];
  // The player acts on Mondays. Give this weekend's visitor a chance to receive an offer first.
  if(player?.visit>=date&&player.visit<=comparisonDate&&!player.offered)continue;
  if(tryDecision(x,ai,id,comparisonDate,playerState))promoteBackups(ai,comparisonDate,x,rankingCache);
 }
 outsideOpportunities(ai,date,playerState);
}
function offerTerms(ai,team,person,want,released=0){
 const c=team.cost,cost=(person.locationState&&person.locationState===c.state?c.resident:c.nonresident)||70000;
 const available=team.remaining27<0?0:Math.max(0,Math.min(team.pool,...aidYears(ai).map(y=>team.years[y]??0))+released);
 const pct=Math.max(...[0,.25,.5,.75,1].filter(v=>v<=want&&v*cost<=available));
 return {cost,pct,viable:grade(person)<=25?pct>=.75:grade(person)<=50?pct>=.5:true};
}
function likelyRelease(ai,team,person,needs,want,date){
 return team.offers.find(offer=>{
  if(offer.status!=='pending'||offer.date>date||!offer.reserved?.some(gap=>
   needs.some(match=>match.event===gap.event&&match.threshold===gap.threshold)))return false;
  if(team.visits.some(visit=>visit.backsUp===offer.person&&visit.backup!==undefined&&!ai.decisions[visit.person]))return false;
  const rival=Object.values(ai.teams).some(other=>other!==team&&other.offers.some(bid=>
   bid.person===offer.person&&bid.status==='pending'&&bid.date<=date&&bid.cost-bid.amount<=offer.cost-offer.amount));
  const terms=offerTerms(ai,team,person,want,offer.amount);
  return rival&&terms.viable&&(want===0||terms.pct>0);
 });
}
function planClass(world,ai,team,date){
 const target=root.SchoolOffice?.get?.(team.id,ai.entryYear-2)?.contract?.commitments||0;
 const committed=Object.values(world.commitments?.[team.id]||{}).filter(p=>p.entryYear===ai.entryYear&&!p.transferFrom);
 const qualified=new Set((root.SchoolOffice?.classAssessment?.(world,team.id,ai.entryYear,date)||[])
  .filter(row=>row.qualified).map(row=>row.personId));
 const risk=team.strategy==='broad'?1.25:team.strategy==='focus'?.8:1;
 const expected=committed.filter(p=>qualified.has(p.personId??p.id)).reduce((total,p)=>{
  const affinity=root.Dynasty?.recruitAffinity?.(world,p,team.id)??50;
  return total+Math.min(.98,Math.max(.5,.8+(affinity-65)/100));
 },0);
 const room=Math.max(0,Math.min(team.pool,...aidYears(ai).map(y=>team.years[y]??0)));
 const extra=target?Math.ceil(risk*Math.max(target*.15,qualified.size-expected)):0;
 const desired=target+Math.min(extra,Math.floor(room/((team.cost?.nonresident||70000)*.5)));
 return {target,desired,qualified:qualified.size,expected,room};
}
function needsInsurance(t){
 const plan=t.classPlan;
 if(!plan||plan.room<=0)return false;
 const pending=t.offers.filter(o=>o.status==='pending'&&o.insurance).length;
 return plan.qualified+pending<plan.desired;
}
function submitOffer(ai,t,p,date,want){
 const reserved=reservations(t,p);
 const insurance=!reserved.length&&grade(p)<=100&&needsInsurance(t);
 if(!reserved.length&&!insurance)return false;
 const {cost,pct,viable}=offerTerms(ai,t,p,want);
 if(!viable||(insurance&&pct===0))return false;
 const amount=pct*cost;
 t.pool-=amount;
 for(const y of aidYears(ai))t.years[y]-=amount;
 t.offers.push({person:p.id,date,cost,amount,percent:pct*100,status:'pending',reserved,insurance});
 return true;
}
function promoteBackups(ai,date,world,rankingCache=new Map()){
 for(const t of Object.values(ai.teams)){
  const last=t.groupDates?.at(-1);
  const score=visit=>{const p=ai.people.find(q=>q.id===visit.person);return p?reservations(t,p,true).length*2+(301-grade(p))/30+(root.Dynasty?.recruitAffinity?.(world,p,t.id)??50)/20:-Infinity};
  let visits=t.visits;
  if(last&&date>=last){
   if(!rankingCache.has(t.id))rankingCache.set(t.id,t.visits.filter(v=>v.deferred!==undefined||v.backup!==undefined).map(v=>({visit:v,score:score(v)})).sort((a,b)=>b.score-a.score||a.visit.person.localeCompare(b.visit.person)).map(x=>x.visit));
   visits=rankingCache.get(t.id);
  }
  for(const visit of visits){
  const wanted=visit.deferred??visit.backup;
  if(wanted===undefined||ai.decisions[visit.person]||visit.date>date)continue;
  if(visit.session==='group'&&last&&date<last)continue;
  const p=ai.people.find(p=>p.id===visit.person);
  if(p&&submitOffer(ai,t,p,date,wanted)){delete visit.deferred;delete visit.backup;}
 }
 }
}
// Use only the school's live offers and its own conversations. The first two
// calls are the existing slots for delegated work or head-coach supervision.
function targetedFollowups(followups,team,world){
 const options=[];
 for(const row of followups){
  const {p,offer}=row;
  if(!(offer?.amount>0))continue;
  const cost=offer.cost-offer.amount;
  const direct=team.calls[p.id]<4;
  if(!direct){
   // After the direct call term saturates, prioritize only a fully funded
   // offer with room to build affinity. Regular follow-up remains possible.
   const last=world.recruitAffinity?.[p.id]?.[team.id]?.callHistory?.at(-1);
   if(cost>0||last&&last.affinityAfter<=last.affinityBefore)continue;
  }
  options.push({row,cost,direct});
 }
 return options.sort((a,b)=>b.direct-a.direct||a.cost-b.cost||b.row.score-a.row.score)
  .slice(0,2).map(item=>item.row);
}
function stepInternal(x,date,playerState){
 let ai=x.recruitAI;
 if(!ai||ai.processed.includes(date)||date<seasonDate(ai,'06-15')||date>seasonDate(ai,'12-07'))return;
 ai.processed.push(date);
 if(date>seasonDate(ai,'11-30')){settleWeek(x,ai,date,date,playerState);return}
 // Older unified saves can contain pending offers without need reservations.
 for(const team of Object.values(ai.teams))for(const offer of team.offers)if(offer.status==='pending'&&!offer.reserved){let person=ai.people.find(p=>p.id===offer.person);offer.reserved=person?reservations(team,person):[]}
 // A player commitment immediately ends all outstanding opponent offers.
 for(const people of Object.values(x.commitments||{}))for(const id of Object.keys(people))playerCommitted(x,id);
 for(const t of Object.values(ai.teams)){if(t.id===ai.player)continue;t.calls??={};
 t.classPlan=planClass(x,ai,t,date);
 const hours=coachTime(),w=workWeek(t,date);
 if(!root.Dynasty?.rest(date)){const trained=w.trained?w.work:hours.allocateGroup(staff(t),w.work,hours.trainingHours,w.hosting||0);if(trained){w.trained=true;w.work=trained;for(const coach of staff(t))if(coach.experience)coach.experience.training=(coach.experience.training||0)+hours.trainingHours}}if(root.Dynasty?.recruitingClosed?.(date))continue;let strategy=t.strategy||'baseline';if(strategy==='adaptive'){let gaps=Object.values(availableGaps(t)).reduce((n,v)=>n+v.length,0);strategy=(gaps<=12&&t.pool>=50000&&t.remaining27>=0)?'focus':'broad'}
 const insurance=needsInsurance(t);
 const priorityScore=p=>reservations(t,p,true).length*2+(301-grade(p))/125+(insurance&&grade(p)<=100?2:0);
 const prospects=ai.people.filter(p=>p.marks.length&&!ai.decisions[p.id]&&(t.calls[p.id]||0)<2&&
  !(ai.contacts[p.id]||[]).some(v=>v.school===t.id))
  .map(p=>({p,score:priorityScore(p)+(t.calls[p.id]||0)*3+next(ai)})).sort((a,b)=>b.score-a.score);
 const limit=Math.min(strategy==='baseline'?8:16,Math.max(0,t.capacity-16));
 const calls=prospects.slice(0,limit);
 const followups=[];
 const activeOffers=new Map(t.offers.filter(o=>o.status==='pending'&&(!o.date||o.date<=date)&&
  (!o.deadline||o.deadline>=date)).map(o=>[o.person,o]));
 for(const p of ai.people){
  const count=t.calls[p.id]||0;
  if(ai.decisions[p.id]||count<2)continue;
  const visited=t.visits.some(v=>v.person===p.id);
  const pending=activeOffers.get(p.id);
  if(!pending&&!visited&&!(grade(p)<=100&&(insurance||strategy==='focus')&&reservations(t,p,true).length))continue;
  const affinity=root.Dynasty?.recruitAffinity?.(x,p,t.id)??50;
  const score=(priorityScore(p)+(pending?6:0)+(visited?2:0))*Math.exp(-count/3)*(100-affinity)/50;
  followups.push({p,score,offer:pending});
 }
 followups.sort((a,b)=>b.score-a.score);
 const first=strategy==='focus'?targetedFollowups(followups,t,x):[];
 const remaining=first.length?followups.filter(row=>!first.includes(row)):followups;
 const capacity=(strategy==='focus'?6:4)-first.length;
 calls.unshift(...first);
 calls.push(...remaining.slice(0,capacity));
 const extra=x.extraRecruiting;
 if(extra?.team===t.id&&extra.date===date){
  const more=[...remaining.slice(capacity),...prospects.slice(limit)].slice(0,extra.calls);
  calls.push(...more.map(row=>({...row,additional:true})));
 }
 const role=x.schools?.[t.id]?.delegation;
 let routed=0;
 for(const row of calls){
 const {p,additional,offer}=row;
 const previous=w.work,priority=role&&routed++<2,host=w.hosting||0;
 const pool=priority?staff(t).filter(c=>(c.id==='head')===(role==='head')):staff(t);
 const context={school:t.id,world:x,athlete:p};
 const updated=hours.allocate(pool,previous,1,host,false,'recruiting',context)||hours.allocate(staff(t),previous,1,host,false,'recruiting',context);
 if(!updated)break;if(additional)w.extraCalls=(w.extraCalls||0)+1;const worker=staff(t).find(c=>(updated[c.id]||0)>(previous[c.id]||0));let quality=1;if(worker?.experience&&worker.ability){worker.experience.recruiting=(worker.experience.recruiting||0)+1;quality=Math.max(.4,Math.min(1.4,worker.ability.recruiting/75*(.75+.25*(1-Math.exp(-worker.experience.recruiting/1000)))))}if(priority&&role==='review'&&worker?.id!=='head'){
 const head=staff(t).find(c=>c.id==='head');
 if(head&&!w.supervision&&(updated.head||0)+(host.head||0)+1<=head.capacity){updated.head=(updated.head||0)+1;w.supervision=1}
 if(w.supervision)quality*=1+Math.min(.2,(head?.ability?.management??75)/650);
}
 quality=contactQuality(x,t.id,date,p,quality);
 const prior=t.calls[p.id]||0,priorityOffer=first.includes(row);
 if(root.Dynasty?.recordRecruitTopicCall){
  const topic=root.Dynasty.suggestedRecruitTopic(x,p,t.id);
  root.Dynasty.recordRecruitTopicCall(x,{...p,entryYear:p.entryYear||ai.entryYear},t.id,date,topic,quality,
   offer?{prior,priority:priorityOffer}:null);
 }else root.Dynasty?.recordRecruitAffinityCall?.(x,p,t.id,quality);
 w.work=updated;
 t.calls[p.id]=prior+1;
 t.recruitingQuality??={};
 t.recruitingQuality[p.id]=((t.recruitingQuality[p.id]??1)*prior+quality)/(prior+1);
 if(offer&&root.PlaytestFocus===t.id)root.PlaytestTrace?.({kind:'recruit-followup',date,year:ai.entryYear,
  team:t.id,person:p.id,name:p.name,prior,priority:priorityOffer,worker:worker?.id,
  supervised:!!(priority&&w.supervision&&worker?.id!=='head'),strategy});
 }
 }
 if(date<seasonDate(ai,'08-31'))return;planGroupWeekends(x,ai,date);let d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+(6-d.getUTCDay()+7)%7);let visitDate=d.toISOString().slice(0,10);if(visitDate>seasonDate(ai,'11-30')){settleWeek(x,ai,date,date,playerState);return}
 let eligible=Object.values(ai.teams).filter(t=>t.id!==ai.player);for(let i=eligible.length-1;i>0;i--){let j=Math.floor(next(ai)*(i+1));[eligible[i],eligible[j]]=[eligible[j],eligible[i]]}const invited=groupInvitations(x,ai,visitDate);let visitedThisWeek=new Set();for(const t of eligible){
 const trace=root.PlaytestFocus===t.id&&root.PlaytestTrace;
 const paused=t.name==='Stanford'&&visitDate<seasonDate(ai,'09-19');
 const audit=trace?{kind:'recruit-week',date:visitDate,year:ai.entryYear,strategy:t.strategy,
  contacted:Object.values(t.calls).filter(calls=>calls>=2).length,
  pendingOffers:t.offers.filter(o=>o.status==='pending').length,
  travelRoom:t.remaining26,aidRoom:Math.min(t.pool,...aidYears(ai).map(year=>t.years[year]??0)),
  openNeeds:Object.values(availableGaps(t)).reduce((n,list)=>n+list.length,0),
  totalNeeds:Object.values(t.gaps).reduce((n,list)=>n+list.length,0),blocked:{},visits:0,offers:0,backups:0}:null;
 const block=reason=>{if(audit)audit.blocked[reason]=(audit.blocked[reason]||0)+1};
 const groupDates=groupVisitDates(ai,t);
 const group=groupDates.includes(visitDate);
 const broadGroup=group&&!!t.groupDates;
 if(paused||(!group&&visitDate<groupDates.at(-1))){
  block(paused?'visit season starts later':'between group visit weekends');
  if(audit)trace(audit);
  continue;
 }
 let sessionSize=0;
 let candidates=ai.people.filter(p=>p.marks.length&&!ai.decisions[p.id]&&(t.calls[p.id]||0)>=2&&!visitedThisWeek.has(p.id)&&!(x.recruitVisits?.[p.id]||[]).some(v=>v.date===visitDate)&&(ai.contacts[p.id]||[]).length+(x.recruitVisits?.[p.id]||[]).length<5&&!(ai.contacts[p.id]||[]).some(v=>v.school===t.id));if(audit)audit.reachable=candidates.length;
 const reserve=t.visitPlan?.targetedReserve||0;
 candidates=candidates.filter(p=>broadGroup?invited.get(p.id)===t.id:
   !invited.has(p.id) && (t.remaining26<=reserve ? t.visits.some(v=>v.person===p.id) : true) &&
   (reservations(t,p,true).length>0||(grade(p)<=100&&needsInsurance(t)))).map(p=>({p,score:(t.remaining26<=reserve&&t.visits.some(v=>v.person===p.id)?5:0)+reservations(t,p,true).length*1.5+(301-grade(p))/80+(grade(p)<=25?3:grade(p)<=50?1.5:0)+next(ai)*2})).sort((a,b)=>b.score-a.score);
 if(audit)audit.matched=candidates.length;
 for(const {p} of candidates){
  if(!group&&sessionSize>=3)break;
  if(t.remaining26<VISIT_COST){block('visit budget exhausted');break}
  if(broadGroup&&t.visitPlan?.groupDates?.[0]===visitDate&&t.remaining26<VISIT_COST+(t.visitPlan.targetedReserve||0)){
   block('reserved for second group and targeted visits');break;
  }
  if(!canHost(t,visitDate)){block('insufficient hosting hours');break}
  if(!broadGroup)visitTrace(ai,p,visitDate,'targeted-invited',t.id);
  if(!acceptsVisit(x,ai.outsideSeed,t.id,p,visitDate)){visitTrace(ai,p,visitDate,'targeted-declined',t.id);block('visitor declined');continue}
  if(!broadGroup)visitTrace(ai,p,visitDate,'targeted-willing',t.id);
  const rank=grade(p),want=rank<=25?1:rank<=50?.75:rank<=100?.5:rank<=200?.25:(next(ai)<.5?.25:0);
  if(broadGroup){
   addHost(x,t,visitDate,p);
   t.remaining26-=VISIT_COST;
   visitTrace(ai,p,visitDate,group?'group-completed':'targeted-completed',t.id);
  visitedThisWeek.add(p.id);
   (ai.contacts[p.id]??=[]).push({school:t.id,date:visitDate});
   t.visits.push({person:p.id,callsBeforeVisit:t.calls[p.id],date:visitDate,cost:VISIT_COST,session:'group',affinity:root.Dynasty?.recruitAffinity?.(x,p,t.id)??null,conversation:root.Dynasty?.recruitConversation?.(x,p,t.id)??{},callHistory:(x.recruitAffinity?.[p.id]?.[t.id]?.callHistory||[]).filter(call=>call.date<=visitDate),deferred:want});
   if(audit)audit.visits++;
   continue;
  }
  const open=reservations(t,p),potential=reservations(t,p,true);
  if(!potential.length&&!(grade(p)<=100&&needsInsurance(t))){block('no remaining match');continue}
  if(open.length&&rank<=50&&preferredVisit(ai,p,visitDate,x,visitedThisWeek)!==t.id){block('candidate preferred another visit or waited');continue}
  const release=open.length?null:likelyRelease(ai,t,p,potential,want,visitDate);
  if(!open.length&&!release&&!(grade(p)<=100&&needsInsurance(t))){block('no competitive pending offer with affordable backup');continue}
  const offered=submitOffer(ai,t,p,visitDate,want);
  if(!offered&&open.length){block('scholarship below visit threshold');continue}
  if(audit){audit.visits++;if(offered)audit.offers++;else audit.backups++}
  addHost(x,t,visitDate,p);
  t.remaining26-=VISIT_COST;
  visitTrace(ai,p,visitDate,group?'group-completed':'targeted-completed',t.id);
  visitedThisWeek.add(p.id);
  (ai.contacts[p.id]??=[]).push({school:t.id,date:visitDate});
  sessionSize++;
  t.visits.push({person:p.id,callsBeforeVisit:t.calls[p.id],date:visitDate,cost:VISIT_COST,session:group?'group':'targeted',affinity:root.Dynasty?.recruitAffinity?.(x,p,t.id)??null,conversation:root.Dynasty?.recruitConversation?.(x,p,t.id)??{},callHistory:(x.recruitAffinity?.[p.id]?.[t.id]?.callHistory||[]).filter(call=>call.date<=visitDate),...(offered?{}:{backup:want,backsUp:release?.person})});
 }
 if(audit)trace(audit);
 }

 settleWeek(x,ai,date,visitDate,playerState);
}
function step(x,date,playerState){
 const previous=stepBestCache;
 stepBestCache=new WeakMap();
 try{return stepInternal(x,date,playerState)}finally{stepBestCache=previous}
}
root.RecruitSeasonAI={init,step,playerCommitted,tryDecision,visitCost:VISIT_COST};
Object.assign(root.RecruitSeasonAI,{generateClass,annualBonus,canAddBonus,validBonus,opponentBonuses,contactQuality,acceptsVisit,bonusHours:BONUS_HOURS});
if(typeof module!=='undefined')module.exports=root.RecruitSeasonAI;
})(typeof window==='undefined'?globalThis:window);
