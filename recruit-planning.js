'use strict';
// Shared recruiting projections for the dashboard and offline playtest.
const years={'Fr.':1,'Freshman':1,'1st Year':1,'So.':2,'Sophomore':2,'2nd Year':2,'R-So.':2,'Jr.':3,'Junior':3,'3rd Year':3,'Sr.':4,'Senior':4,'4th Year':4,'Gr.':5,'Fifth Year':5,'5th Year':5};
function best(marks){let out={};for(const m of marks||[]){if(!m.date||m.date>state.date||(m.relay&&!m.relayLeadOff)||m.flag||(m.course&&m.course!=='SCY')||!Number.isFinite(m.seconds))continue;let old=out[m.event],converted=m.kind==='converted';if(!old||(old.kind==='converted'&&!converted)||((old.kind==='converted')===converted&&m.seconds<old.seconds))out[m.event]=m}return out}
const eventSearchStrokes={free:['freestyle','自由泳','自'],back:['backstroke','仰泳','仰'],breast:['breaststroke','蛙泳','蛙'],fly:['butterfly','蝶泳','蝶'],im:['individual medley','混合泳','混']};
const normalizeSearch=text=>text.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
function matchesEventSearch(event,query){
 if(!query)return false;
 const distanceQuery=query.match(/^(\d+)\s*(?:(?:yards?|yds?|码)\s*)?(.*)$/);
 const needle=(distanceQuery?distanceQuery[2]:query).replace(/ /g,'');
 const raw=normalizeSearch(event),[distance,stroke]=raw.split(' ');
 if(distanceQuery&&distance!==distanceQuery[1])return false;
 return (!distanceQuery&&raw.includes(query))||[stroke,...(eventSearchStrokes[stroke]||[])]
  .some(label=>label?.replace(/ /g,'').includes(needle));
}
function matchesCandidateSearch(p,query){
 if(!query||normalizeSearch(p.name).includes(query))return true;
 return Object.keys(best(p.marks)).some(event=>matchesEventSearch(event,query));
}
function candidateDisplayMarks(p,query){
 const marks=Object.values(best(p.marks));
 if(!query)return marks;
 return marks.sort((a,b)=>Number(matchesEventSearch(b.event,query))-Number(matchesEventSearch(a.event,query)));
}
function initialAid(){return Object.fromEntries(Object.entries(CoachFinance.rosterAid(school(),data.schoolCosts?.[school().name])).map(([id,p])=>[id,p.amount]))}
function ms(a){state.members[state.school]??={};return state.members[state.school][a.id]??={aidSource:'estimated',retention:'unknown'}}
function memberAid(a,estimates){return CoachFinance.rosterAidAmount(estimates[a.id],ms(a))}
function buffer(year){const world=typeof Dynasty!=='undefined'?Dynasty.state():{},entry=year||world.recruitAI?.entryYear||world.recruitSolo?.entryYear||2028;return CoachFinance.classBuffer(state.school,entry,state)}
function recruit2027Aid(a){return CoachFinance.fixedRecruitAid(a,data.schoolCosts?.[school().name])}
function releasedBudget(){let s=school(),estimates=CoachFinance.rosterAid(s,data.schoolCosts?.[s.name]),depart=s.roster.filter(a=>a.discipline==='swimming'&&years[a.year]>=3);let senior=depart.filter(a=>years[a.year]>=4).reduce((sum,a)=>sum+memberAid(a,estimates),0),junior=depart.filter(a=>years[a.year]===3&&ms(a).retention!=='retain').reduce((sum,a)=>sum+memberAid(a,estimates),0);let desired=(s.recruits2027||[]).reduce((sum,a)=>sum+recruit2027Aid(a),0);return Math.max(0,senior-desired)+junior+buffer()}
function yearBudget(){const world=typeof Dynasty!=='undefined'?Dynasty.state():{},ai=world.recruitAI,entry=ai?.entryYear||world.recruitSolo?.entryYear||2028;if(entry>2028){const pool=ai?.teams[state.school]?.pool??Math.max(0,budgetFor(entry).remaining-budgetFor(entry-1).remaining);return Math.min(pool,Math.max(0,Math.min(...Array.from({length:4},(_,i)=>budgetFor(entry+i).remaining+reserved()))))}return Math.min(releasedBudget(),Math.max(0,Math.min(...[2028,2029,2030,2031].map(y=>budgetFor(y).remaining+reserved()))))}
function reserved(){const world=typeof Dynasty!=='undefined'?Dynasty.state():{},entry=world.recruitAI?.entryYear||world.recruitSolo?.entryYear||2028;return Object.values(state.people[state.school]||{}).reduce((sum,p)=>sum+((p.entryYear||2028)===entry&&(p.committed||(p.offered&&CoachFinance.offerOpen(p,world,state.date)))?(p.cost||0)*(p.percent||0)/100+(Number(p.bonus)||0)/4:0),0)}
function aidFor(year){let s=school(),estimates=CoachFinance.rosterAid(s,data.schoolCosts?.[s.name]);let existing=s.roster.filter(a=>a.discipline==='swimming').reduce((sum,a)=>{const grade=years[a.year];if(!grade)return sum;const max=grade===5||ms(a).retention==='retain'?5:4;return sum+(grade+year-2026<=max?memberAid(a,estimates):0)},0);let incoming=year>=2027&&year<=2030?(s.recruits2027||[]).reduce((sum,a)=>sum+recruit2027Aid(a),0):0;return existing+incoming}
function annualReserved(year){
 return CoachFinance.scholarshipReserve(state.school,year,state,typeof Dynasty!=='undefined'?Dynasty.state():null);
}
function budgetFor(year){const date=state.date&&CoachFinance.period(state.date)===year?state.date:year+'-06-15';return CoachFinance.summary(state.school,date,CoachEnergy.assistantCount(),aidFor(year),annualReserved(year),buffer(year))}

function gaps(){let world=typeof Dynasty!=='undefined'?Dynasty.state():{},ai=world.recruitAI;if((ai?.entryYear||world.recruitSolo?.entryYear||2028)>2028){const entry=ai?.entryYear||world.recruitSolo.entryYear,depth=ai?.teams[state.school]?.gaps||Dynasty.futureDepth(world,state.school,state.date,entry,state.members[state.school]).gaps;const result=Object.fromEntries(Object.entries(depth).map(([event,rows])=>[event,rows.map(t=>({t}))]));for(const p of (ai?.people||data.people)){const x=state.people[state.school]?.[p.id];if(!x?.offered&&!x?.committed)continue;for(const m of Object.values(best(p.marks))){const list=result[m.event]||[],i=list.findIndex(v=>m.seconds<=v.t*1.03);if(i>=0)list.splice(i,1)}}return result}let s=school(),result={},times={};const events=new Set(['50 Free','100 Free','200 Free','500 Free','1650 Free','100 Back','200 Back','100 Breast','200 Breast','100 Fly','200 Fly','200 IM','400 IM']);const roster=new Map(s.roster.filter(a=>a.discipline==='swimming').map(a=>[a.id,a]));for(const r of s.history||[]){if(!events.has(r.event)||!roster.has(r.id)||!r.date||r.date>state.date||(r.relay&&!r.relayLeadOff)||r.flag||(r.course&&r.course!=='SCY')||!Number.isFinite(r.seconds))continue;let k=r.id+'|'+r.event;if(!times[k]||r.seconds<times[k])times[k]=r.seconds}let byEvent={};for(const [k,t] of Object.entries(times)){let [id,event]=k.split('|');(byEvent[event]??=[]).push({id,t})}for(const [event,rows] of Object.entries(byEvent)){rows.sort((a,b)=>a.t-b.t);const departs=x=>{let a=roster.get(x.id),grade=years[a.year];return grade>=3&&!(grade===3&&ms(a).retention==='retain')};let original=rows.slice(0,4),departed=original.filter(departs),bench=rows.slice(4).filter(x=>years[roster.get(x.id).year]&&!departs(x));result[event]=[];for(const lost of [...departed].reverse()){let i=bench.findLastIndex(x=>x.t<=lost.t*1.03);if(i>=0)bench.splice(i,1);else result[event].push(lost)}result[event].sort((a,b)=>a.t-b.t)}const cover=(marks,requiresThreshold)=>{for(const m of Object.values(best(marks))){let list=result[m.event]||[],i=list.findIndex(x=>m.seconds<=x.t*(requiresThreshold?1:1.03));if(i>=0)list.splice(i,1)}};for(const p of s.recruits2027||[])cover(p.marks,false);for(const p of data.people){let x=state.people[state.school]?.[p.id];if(x?.offered||x?.committed)cover(p.marks,true)}return result}

// Restore only completed visit evidence, not calls, offers, or candidate decisions.
function retainCompletedVisitsAfterReset(next,world,schools){
 next.date=world.date;
 const allowed=new Set(schools.map(s=>s.id));
 for(const [id,visits] of Object.entries(world.recruitVisits||{})){
  const completed=visits.filter(v=>allowed.has(v.school)&&v.date<=world.date);
  if(!completed.length)continue;
  next.visits[id]=completed.map(v=>({...v}));
  for(const v of completed){
   next.people[v.school]??={};
   next.people[v.school][id]={calls:0,interest:'new',offered:false,committed:false,visit:v.date};
  }
 }
 return next;
}
