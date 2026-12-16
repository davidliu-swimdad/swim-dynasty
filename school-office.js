'use strict';
// Game assumptions, not real university contracts or budgets.
(function(root){
 const storage=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const key='swim-dynasty-school-office-v1',baseBudget=2000000;
 const openingRanks={virginia:1,stanford:2,texas:3,cal:4,tennessee:5,michigan:6,indiana:7,louisville:8,'nc-state':9,florida:10,alabama:11,'ohio-state':12,wisconsin:13,usc:14,georgia:15,minnesota:16};
 const clean=id=>String(id||'demo').replace(/-w-2026$/,'');
 function load(){try{return JSON.parse(storage.getItem(key))||{}}catch{return {}}}
 function save(x){storage.setItem(key,JSON.stringify(x))}
 function period(date){return Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0)}
 function get(team,year){return load()[clean(team)]?.[year]||null}
 function contractAt(team,date){
  const x=get(team,period(date));
  let appointment=x?.marketAppointment;
  while(appointment){
   if(date>=appointment.start)return appointment.contract;
   if(!appointment.previousAppointment)return appointment.previousContract;
   appointment=appointment.previousAppointment;
  }
  return x?.contract;
 }
 function budgetAdjustment(review){
  if(!review?.components?.length)return 0;
  const weights={rank:4,trust:3,commitments:1,continuity:1,relay:1};
  const evaluated=review.components.filter(part=>weights[part.name]);
  const total=evaluated.reduce((sum,part)=>sum+weights[part.name],0);
  if(!total)return 0;
  const earned=evaluated.reduce((sum,part)=>sum+weights[part.name]*(part.met?1:part.near?.5:0),0);
  const change=Math.round((earned/total-.7)*20)*10000;
  const performance=evaluated.every(part=>part.name==='trust')?Math.min(0,change):change;
  return performance-(review.signingPenalty||0);
 }
 function rankBudget(rank){return baseBudget+Math.round((8.5-Math.max(1,Math.min(16,rank)))*5000/1000)*1000}
 function budgetBasis(team,year){
  for(let y=year-1;y>=2026;y--){
   const championship=load().championships?.[y],position=championship?.standings?.findIndex(row=>clean(row.id)===clean(team));
   if(Number.isInteger(position)&&position>=0)return {rank:position+1,source:championship.source||'championship',year:y,budget:rankBudget(position+1)};
   const review=get(team,y)?.review;
   if(review?.rankSource==='official'&&Number.isInteger(review.rank)&&review.rank>0)return {rank:review.rank,source:'championship',year:y,budget:rankBudget(review.rank)};
  }
  const rank=openingRanks[clean(team)];
  return rank?{rank,source:'opening-estimate',year:2026,budget:rankBudget(rank)}:{rank:null,source:'unknown',year:2026,budget:baseBudget};
 }
 function championship(year){return load().championships?.[year]}
 function recordChampionship(year,standings,source='championship'){
  if(!Number.isInteger(year)||!Array.isArray(standings)||!standings.length||standings.some(row=>!row.id))throw Error('Invalid championship standings');
  const all=load();all.championships??={};
  if(all.championships[year]?.source==='championship'&&source!=='championship')return;
  const rows=standings.map(row=>({id:clean(row.id)}));
  all.championships[year]={source,standings:rows};
  save(all);
 }
 function renewalRank(team,year,metrics,forecast){
  const previous=get(team,year-1)?.contract?.rank??(openingRanks[clean(team)]===1?1:Math.min(12,(openingRanks[clean(team)]??9)+3));
  const positions=[];
  for(let y=year-1;y>=year-2;y--){
   const meet=championship(y);
   const index=meet?.source==='championship'?meet.standings.findIndex(row=>clean(row.id)===clean(team)):-1;
   if(index>=0)positions.push({year:y,rank:index+1});
  }
  const expected=positions.length?Math.round(positions.reduce((n,row)=>n+row.rank,0)/positions.length):null;
  const rosterLoss=!!metrics&&metrics.unknown===0&&metrics.loss>=4&&metrics.filled*2<metrics.loss;
  if(year===2026&&Number.isInteger(forecast)&&forecast>0)
   return {target:Math.min(previous,forecast),previous,expected:forecast,positions,rosterLoss,source:'roster-projection'};
  if(year>2026&&Number.isInteger(forecast)&&forecast>0&&forecast<=50)
   return {target:forecast,previous,expected:forecast,positions,rosterLoss,source:'roster-projection'};
  const target=expected===null?previous:Math.max(1,previous-2,Math.min(previous+2,expected+(rosterLoss?4:2)));
  return {target,previous,expected,positions,rosterLoss};
 }
 function initialOffer(team,year,metrics){
  const previous=get(team,year-1)?.review,delta=budgetAdjustment(previous),basis=budgetBasis(team,year);
  return {salary:180000+Math.round(delta/10000)*1000,budget:basis.budget+delta,
   rank:renewalRank(team,year,metrics).target,commitments:2,continuity:70};
 }
 function opening(team,year){const saved=get(team,year);if(saved){if(!saved.anchor&&saved.status==='negotiating'){saved.anchor=saved.round?initialOffer(team,year):{...saved.school};if(saved.round)saved.school={...saved.anchor}}if(saved.status==='negotiating'&&saved.anchor&&cost(saved.school,saved.anchor)>0)saved.school={...saved.anchor};return saved}return {year,status:'negotiating',round:0,school:initialOffer(team,year),history:[]}}
 function initialize(team,date,metrics,forecast){const y=period(date),existing=get(team,y);if(existing)return existing;const x=opening(team,y),prior=get(team,y-1);x.rankBasis=renewalRank(team,y,metrics,forecast);x.school.rank=x.rankBasis.target;if(prior?.replacementSearch&&prior.contract){x.status='interim';x.contract={...prior.contract};x.replacementSearch=true;x.signedOn=prior.signedOn;x.searchOpenedOn=prior.searchOpenedOn||prior.signedOn;x.searchReason=prior.searchReason;x.interimCoach=prior.interimCoach;x.interimFallback=prior.interimFallback;x.carriedSearchFrom=y-1}else if(y>=2028&&!metrics?.modeled){x.school.commitments=0;x.school.continuity=70}else if(metrics){x.school.commitments=metrics.loss?Math.min(4,Math.max(1,Math.ceil(metrics.loss/4))):0;x.school.continuity=metrics.loss?70:0;if(metrics.modeled)x.school.cohortYear=metrics.targetYear}x.anchor={...x.school};return record(team,y,x)}
 function validate(p){if(!p||!Number.isInteger(p.salary)||p.salary<50000||p.salary>500000||!Number.isInteger(p.budget)||p.budget<1200000||p.budget>3000000||!Number.isInteger(p.rank)||p.rank<1||p.rank>50||!Number.isInteger(p.commitments)||p.commitments<0||p.commitments>10||!Number.isInteger(p.continuity)||p.continuity<0||p.continuity>100)throw Error('Invalid proposal')}
 function cost(p,base){return (p.budget-base.budget)/100000+(p.salary-base.salary)/20000+(p.rank-base.rank)*.4+(base.commitments-p.commitments)*1.5+(base.continuity-p.continuity)/10}
 // Credit at most one extra recruit, ten points of continuity and two places
 // above demonstrated or requested performance. The signed targets still stand.
 function evaluatedCost(offer,base,year,provenRank=base.rank){
  const hasClass=year<2028||base.cohortYear===year+2;
  return cost({...offer,
   commitments:hasClass?Math.min(offer.commitments,base.commitments+(base.commitments>0?1:0)):base.commitments,
   continuity:hasClass?Math.min(offer.continuity,base.continuity+(base.continuity>0?10:0)):base.continuity,
   rank:Math.max(offer.rank,Math.min(base.rank,provenRank)-2)
  },base);
 }
 function leadership(coach,goals){
  const training=goals.rank<=3?.45:.35,recruiting=goals.commitments>=3?.4:.3;
  const a=coach.ability;
  return a.training*training+a.recruiting*recruiting+a.management*(1-training-recruiting);
 }
 function record(team,year,value){const all=load();all[clean(team)]??={};all[clean(team)][year]=value;save(all);return value}
 function departure(team,date){
  const item=load()[clean(team)]?.playerDeparture;
  return item?.date<=date?item:null;
 }
 function recordDeparture(all,team,date,reason,settlement=0){
  all[clean(team)]??={};
  all[clean(team)].playerDeparture??={date,reason,settlement,review:get(team,period(date)-1)?.review??null};
 }
 function takeControl(team,date){
  const all=load(),id=clean(team),year=period(date);
  const record=all[id]??={};
  delete record.playerDeparture;
  (record.coachHistory??=[]).push({id:'player',name:'Head coach',ability:{training:75,recruiting:75,management:80},start:date});
  const current=record[year];
  if(current?.replacementSearch){
   current.replacementSearch=false;
   current.replacedOn=date;
   current.status='signed';
  }
  save(all);
 }
 function recordAgreement(team,year,x){
  const strategy=root.CoachStrategy;
  if(strategy){
   const previous=get(team,year-1);
   x.coachStrategy=strategy.recommend(previous?.coachStrategy??strategy.opening(),x.contract,previous?.contract);
  }
  return record(team,year,x);
 }
 function propose(team,date,p){const year=period(date),x=opening(team,year);validate(p);if(x.status!=='negotiating')throw Error('Contract already settled');const offer={...p};if(x.school.cohortYear)offer.cohortYear=x.school.cohortYear;x.round++;const ability=headAt(team,date)?.ability;
 const bargaining=ability?.negotiation??ability?.management??80;
 const acceptable=evaluatedCost(offer,x.school,year)<=0.5+Math.max(-.1,Math.min(.1,(bargaining-80)/250));const counter={...(x.anchor||x.school)};x.history.push({date,offer,accepted:acceptable,counter:acceptable?null:counter});if(acceptable){x.status='signed';x.contract=offer;x.signedOn=date}else x.school=counter;return acceptable?recordAgreement(team,year,x):record(team,year,x)}
 function accept(team,date){const y=period(date),x=opening(team,y);if(x.status!=='negotiating')throw Error('Contract already settled');x.status='signed';x.contract={...x.school};x.signedOn=date;return recordAgreement(team,y,x)}
 function setInterim(team,date,x){
  if(x.interimCoach)return;
  const staff=root.AssistantTeam,start=staff?.nextWeek(date);
  const available=start?staff.active(team,start).filter(c=>c.title==='associate'&&!c.end):[];
  available.sort((a,b)=>leadership(b,x.contract)-leadership(a,x.contract)||a.id.localeCompare(b.id));
  const source=available[0];
  if(source)x.interimCoach={id:'interim:'+source.id,sourceId:source.id,name:source.name,ability:{...source.ability},start,interim:true};
  else x.interimFallback=true;
 }
 function compromise(team,date){const y=period(date),x=opening(team,y);if(x.status!=='negotiating'||x.round<3)throw Error('Three negotiation rounds required');x.status='interim';x.searchReason='nonrenewal';x.contract={...x.school};x.signedOn=date;x.replacementSearch=true;x.searchOpenedOn=date;setInterim(team,date,x);const result=recordAgreement(team,y,x);if(headAt(team,date).id==='player'){const all=load();recordDeparture(all,team,date,'nonrenewal');save(all)}return result}
 function budget(team,year,date=year+'-06-15'){return contractAt(team,date)?.budget??initialOffer(team,year).budget}
 const raceEvents=new Set(['50 Free','100 Free','200 Free','500 Free','1650 Free','100 Back','200 Back','100 Breast','200 Breast','100 Fly','200 Fly','200 IM','400 IM']);
 const grades={'Fr.':1,Freshman:1,'1st Year':1,'So.':2,Sophomore:2,'2nd Year':2,'R-So.':2,'Jr.':3,Junior:3,'3rd Year':3,'Sr.':4,Senior:4,'4th Year':4,'Gr.':5,'Fifth Year':5,'5th Year':5};
 function classAssessment(world,id,year,date,members={},signedOnly=false){
  const historical=(world.revokedCommitments?.[id]||[]).filter(p=>p.revokedOn>date);
  const people=[...Object.values(world.commitments?.[id]||{}),...historical].filter(p=>p.entryYear===year&&!p.transferFrom&&p.committedOn<=date&&(!signedOnly||p.signedOn<=date));
  if(!people.length)return [];
  const other=Object.fromEntries(Object.entries(world.commitments?.[id]||{}).filter(([,p])=>p.entryYear!==year||p.transferFrom));
  const snapshot={...world,schools:world.schools||{},commitments:{...world.commitments,[id]:other}};
  const gaps=root.Dynasty?.futureDepth?.(snapshot,id,date,year,members)?.gaps;
  const ai=world.recruitAI;
  const cohort=ai?.entryYear===year?ai:ai?.archive?.find(c=>c.entryYear===year);
  const rows=people.map(p=>({p,rank:Number(p.ranking2028??cohort?.people?.find(a=>a.id===p.personId)?.ranking2028)||null}))
   .sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||a.p.name.localeCompare(b.p.name));
  return rows.map(({p,rank})=>{
   const events=[];
   for(const [event,slots] of Object.entries(gaps||{})){
    const index=slots.findIndex(time=>p.marks?.some(m=>m.event===event&&m.date&&m.date<=date&&!m.flag&&(!m.relay||m.relayLeadOff)&&(!m.course||m.course==='SCY')&&m.seconds>0&&m.seconds<=time*1.03));
    if(index>=0){slots.splice(index,1);events.push(event)}
   }
   return {personId:p.personId??p.id,name:p.name,rank,events,qualified:(rank>0&&rank<=100)||events.length>0};
  });
 }
 function checkSignings(world,date){
  const year=Number(date.slice(0,4)),day=year+'-11-30';
  if(date<day||date>year+'-12-06')return;
  for(const id of Object.keys(world.schools||{})){
   const prior=get(id,year-1)?.contract,office=get(id,year);
   if(!prior||!office?.contract||office.signingReview)continue;
   const rows=classAssessment(world,id,year+1,day,{},true);
   const actual=rows.filter(row=>row.qualified).length,target=prior.commitments;
   office.signingReview={date:day,year:year+1,actual,target,rows};
   if(actual<target)(world.schoolTrust??=[]).push({team:id,date:day,kind:'signing-shortfall',coach:headAt(id,day)?.id});
   if(actual<target)(office.concerns??=[]).push({kind:'signing',opened:day,resolved:null,meetings:[]});
   record(id,year,office);
   root.PlaytestTrace?.({kind:'signing-summary',team:id,...office.signingReview});
  }
 }
 function metrics(s,world,recruitState,date){if(!s?.roster||!s?.history)return null;const id=clean(s.id),candidateYear=period(date)+2,modeled=candidateYear>=2029&&(world.recruitAI?.entryYear===candidateYear||world.recruitAI?.archive?.some(c=>c.entryYear===candidateYear)||world.recruitSolo?.entryYear===candidateYear||world.recruitSolo?.modeledClasses?.includes(candidateYear)),targetYear=modeled?candidateYear:2028,members=recruitState?.members?.[id]||{},roster=new Map(s.roster.filter(a=>a.discipline==='swimming').map(a=>[String(a.id),a]));const qualified=classAssessment(world,id,targetYear,date,members).filter(row=>row.qualified);if(modeled&&root.Dynasty?.futureDepth){const depth=root.Dynasty.futureDepth(world,id,date,targetYear,members),committed=[...Object.values(world.commitments?.[id]||{}),...(world.revokedCommitments?.[id]||[]).filter(p=>p.revokedOn>date)].filter(p=>p.entryYear===targetYear&&p.committedOn<=date);return {...depth,commitments:qualified.length,commitmentNames:qualified.map(p=>p.name),targetYear,modeled:true}}const before={};for(const m of s.history){if(!roster.has(String(m.id))||!raceEvents.has(m.event)||!m.date||m.date>date||m.flag||(m.relay&&!m.relayLeadOff)||(m.course&&m.course!=='SCY')||!(m.seconds>0))continue;const k=m.id+'|'+m.event;if(!before[k]||m.seconds<before[k].seconds)before[k]=m}const events={};for(const m of Object.values(before))(events[m.event]??=[]).push(m);const committed=[...Object.values(world.commitments?.[id]||{}),...(world.revokedCommitments?.[id]||[]).filter(p=>p.revokedOn>date)].filter(p=>p.committedOn<=date&&p.entryYear<=targetYear);let loss=0,filled=0,unknown=0;for(const [event,rows] of Object.entries(events)){rows.sort((a,b)=>a.seconds-b.seconds);const departs=m=>{const a=roster.get(String(m.id)),g=grades[a.year];if(!g){unknown++;return false}return g+targetYear-2026>(members[a.id]?.retention==='retain'?5:Math.max(4,g))};let departing=rows.slice(0,4).filter(departs).sort((a,b)=>b.seconds-a.seconds),bench=rows.slice(4).filter(m=>!departs(m)).map(m=>m.seconds);for(const p of [...(s.recruits2027||[]),...committed]){const marks=(p.marks||[]).filter(m=>m.event===event&&m.date&&m.date<=date&&!m.flag&&(!m.relay||m.relayLeadOff)&&(!m.course||m.course==='SCY')&&m.seconds>0);if(marks.length)bench.push(Math.min(...marks.map(m=>m.seconds)))}for(const d of departing){loss++;let best=bench.findIndex(t=>t<=d.seconds*1.03);if(best>=0){filled++;bench.splice(best,1)}}}return {commitments:qualified.length,loss,filled,continuity:loss?Math.round(100*filled/loss):100,unknown,commitmentNames:qualified.map(p=>p.name),targetYear}}
 function review(team,date,year,evidence){const current=period(date);if(year>=current)throw Error('Review is available after the season');const x=get(team,year);if(!x?.contract)throw Error('No signed or interim contract');if(x.review&&!x.review.provisional)throw Error('Review already completed');const m=evidence?.metrics,rank=evidence?.rank,cohortModeled=year<2028||x.contract.cohortYear===year+2;const score=[];if(Number.isFinite(rank)&&rank>0)score.push({name:'rank',actual:rank,target:x.contract.rank,met:rank<=x.contract.rank});if(cohortModeled&&!evidence?.relay?.incomplete&&evidence?.relay?.continuity!==null&&Number.isFinite(evidence?.relay?.continuity))score.push({name:'relay',actual:evidence.relay.continuity,target:x.contract.continuity,met:evidence.relay.continuity>=x.contract.continuity});if(Number.isFinite(evidence?.trust?.score))score.push({name:'trust',actual:evidence.trust.score,target:80,met:evidence.trust.score>=80});if(m&&cohortModeled){score.push({name:'commitments',actual:m.commitments,target:x.contract.commitments,met:m.commitments>=x.contract.commitments});if(!m.unknown)score.push({name:'continuity',actual:m.continuity,target:x.contract.continuity,met:m.continuity>=x.contract.continuity})}const signing=x.signingReview;
 if(signing)score.push({name:'signing',actual:signing.actual,target:signing.target,met:signing.actual>=signing.target});
 for(const part of score)part.near=!part.met&&(part.name==='rank'?part.actual<=part.target+2:part.name==='commitments'?part.actual>=part.target-1:part.actual>=part.target-10);x.review={date,signingPenalty:signing?Math.max(0,signing.target-signing.actual)*5000:0,rank:Number.isFinite(rank)?rank:null,metrics:m||null,relay:evidence?.relay||null,trust:evidence?.trust||null,components:score,rankSource:evidence?.rankSource||'official',provisional:!Number.isInteger(rank)||rank<1||evidence?.rankSource==='simulated-trials'||(year>=2028&&evidence?.rankSource!=='official')||(year<2028&&(!m||!!m.unknown||!!evidence?.relay?.incomplete))||(year>=2028&&(!Number.isFinite(evidence?.trust?.score)||(cohortModeled&&(!m||!!m.unknown||!evidence?.relay||!!evidence.relay.incomplete)))),met:score.filter(s=>s.met).length,total:score.length};record(team,year,x);const next=get(team,current);if(next?.status==='negotiating'&&next.round===0&&x.review.total){const delta=budgetAdjustment(x.review);next.school.salary=180000+Math.round(delta/10000)*1000;next.school.budget=budgetBasis(team,current).budget+delta;next.anchor={...next.school};record(team,current,next)}return x}

 function trust(team,date,world,from='0000-01-01'){const id=clean(team),events=(world.schoolTrust||[]).filter(e=>e.team===id&&e.date>=from&&e.date<=date),penalties={'risk-override':12,'care-shortage':7,'major-injury':5,'signing-shortfall':5,revoked:20,fulfilled:-2,'transfer-pressure':5,'broken-lineup-promise':7};const scoreFor=es=>Math.max(0,Math.min(100,100-es.reduce((n,e)=>n+(penalties[e.kind]||0),0)));const clubs={};for(const e of events)if(e.club)(clubs[e.club]??=[]).push(e);const coach=headAt(id,date).id;return {score:scoreFor(events),coachScore:scoreFor(events.filter(e=>e.coach===coach)),clubScores:Object.fromEntries(Object.entries(clubs).map(([k,v])=>[k,scoreFor(v)])),events,base:100}}
 function headAt(team,date){const all=load(),record=all[clean(team)]||{},entries=[...(record.coachHistory||[])];for(const x of Object.values(record)){if(x?.interimCoach&&x.interimCoach.start<=date&&(!x.replacedOn||date<x.replacedOn))entries.push(x.interimCoach)}return entries.reverse().filter(c=>c.start<=date).sort((a,b)=>b.start.localeCompare(a.start))[0]||{id:'player',name:'Head coach',ability:{training:75,recruiting:75,management:75},start:'2026-06-15'}}
 function editHeadAbility(team,date,ability){if(['training','recruiting','management'].some(k=>!Number.isInteger(ability[k])||ability[k]<0||ability[k]>255))throw Error('Invalid coach ability');const current=headAt(team,date),all=load(),record=all[clean(team)]??={};let target=(record.coachHistory||[]).find(c=>c.id===current.id&&c.start===current.start);if(!target)for(const item of Object.values(record))if(item?.interimCoach?.id===current.id&&item.interimCoach.start===current.start)target=item.interimCoach;if(!target){record.coachHistory??=[];target={...current};record.coachHistory.push(target)}target.ability={...target.ability,...ability};save(all)}
 function observe(team,date,evidence){const y=period(date),x=get(team,y);if(x?.marketAppointment?.start<=date)x.contract=x.marketAppointment.contract;if(!x?.contract)return null;x.observations??=[];x.concerns??=[];const week=date;const rank=evidence?.projection?.rank,m=evidence?.metrics,t=evidence?.trust,relay=evidence?.relay;const signals=[];if(Number.isFinite(rank)&&rank>x.contract.rank+3)signals.push('rank');if((y<=2027||x.contract.cohortYear===y+2)&&(date.slice(5)>='11-01'||date.slice(5)<='05-31')&&m&&m.commitments<Math.ceil(x.contract.commitments/2))signals.push('recruiting');if((y<2028||x.contract.cohortYear===y+2)&&!relay?.incomplete&&relay?.total>=3&&relay.continuity<x.contract.continuity-10)signals.push('relay');if(t&&t.score<80)signals.push('trust');const prior=x.observations.find(o=>o.date===week);if(prior){if(Number.isFinite(rank))prior.rank=rank;if(relay)prior.relay=relay.continuity;if(t)prior.trust=t.score;prior.signals=[...new Set([...prior.signals,...signals])]}else x.observations.push({date:week,rank:rank??null,signals,relay:relay?.continuity??null,trust:t?.score??null});for(const kind of signals){const open=x.concerns.find(c=>c.kind===kind&&!c.resolved);if(!open)x.concerns.push({kind,opened:date,resolved:null,meetings:[]})}const evaluated=new Set([...(Number.isFinite(rank)?['rank']:[]),...((y<=2027||x.contract.cohortYear===y+2)&&m&&(date.slice(5)>='11-01'||date.slice(5)<='05-31')?['recruiting']:[]),...((y<2028||x.contract.cohortYear===y+2)&&!relay?.incomplete&&relay?.total>=3?['relay']:[]),...(t?['trust']:[])]);for(const c of x.concerns)if(!c.resolved&&evaluated.has(c.kind)&&!signals.includes(c.kind))c.resolved=date;const open=x.concerns.filter(c=>!c.resolved),aged=open.filter(c=>Date.parse(date)-Date.parse(c.opened)>=28*86400000&&(c.kind!=='trust'||(t?.coachScore??t?.score??100)<80));// Summer and fall projections can prompt meetings while the coach builds the roster.
 const spring=date.slice(5)>='01-01'&&date.slice(5)<'06-15';
 const actionable=spring||aged.some(c=>c.kind==='recruiting'||c.kind==='trust');
 if(actionable&&x.status==='signed'&&!x.replacementSearch&&aged.length>=2&&aged.some(c=>c.meetings.length)){x.status='interim';x.replacementSearch=true;x.searchOpenedOn=date;x.searchReason='persistent-concerns';x.searchIncumbent=headAt(team,date).id;setInterim(team,date,x)}record(team,y,x);return {signals,concerns:x.concerns,observation:x.observations[x.observations.length-1]}}
 function onWeek(team,date,world){const year=period(date);let contract=get(team,year);if(!contract&&get(team,year-1)?.replacementSearch)contract=initialize(team,date,null);if(contract?.marketVacancy?.start<=date&&!contract.vacancyOpened){
  contract.vacancyOpened=true;contract.status='interim';contract.contract??=contract.marketVacancy.priorContract;
  contract.replacementSearch=true;contract.searchOpenedOn=date;setInterim(team,date,contract);record(team,year,contract);
 }if(!contract?.contract&&!contract?.marketAppointment)return;const commitments=classAssessment(world,clean(team),contractAt(team,date)?.cohortYear||period(date)+2,date).filter(row=>row.qualified).length;return observe(team,date,{metrics:{commitments},trust:trust(team,date,world)})}
 function advanceMarket(date,world){
  for(const [team,record] of Object.entries(load())){
   const contract=record[period(date)];
   if(contract?.marketVacancy||contract?.marketAppointment)onWeek(team,date,world);
  }
 }
 function recruitingTrust(team,date,world,club){const t=trust(team,date,world),clubScore=club?t.clubScores[club]??100:100;return .5+.5*(t.score*.5+t.coachScore*.3+clubScore*.2)/100}
 function meeting(team,date,kind,response){const y=period(date),x=get(team,y),c=x?.concerns?.find(c=>c.kind===kind&&!c.resolved);if(!c||!['plan','discuss'].includes(response))throw Error('Concern unavailable');if(c.meetings.some(m=>m.date===date))throw Error('Already discussed this week');c.meetings.push({date,response});if(kind==='signing')c.resolved=date;record(team,y,x);return c}
 function appoint(team,date,candidate){const y=period(date),id=clean(team),x=get(id,y);if(!x?.replacementSearch||x.status!=='interim')throw Error('No open head coach search');if(!candidate||!['external','assistant'].includes(candidate.type))throw Error('Invalid candidate');const d=new Date((x.searchOpenedOn||x.signedOn)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+28);if(date<d.toISOString().slice(0,10))throw Error('Search still in progress');const prior=storage.getItem('swim-dynasty-staff-team-v1');let coach;if(candidate.type==='assistant'){const source=root.AssistantTeam?.active(id,date).find(c=>c.id===candidate.id);if(!source)throw Error('Assistant unavailable');coach={id:'promoted:'+source.id,name:source.name,ability:{...source.ability},experience:{...source.experience}};root.AssistantTeam.fire(id,source.id,date,true)}else coach={id:'external:'+id+':'+date,name:'Coach Morgan',ability:{training:82,recruiting:78,management:80},experience:{training:0,recruiting:0}};coach.start=root.AssistantTeam?.nextWeek(date)||date;coach.previous=headAt(id,date).id;try{const all=load();all[id]??={};all[id].coachHistory??=[];all[id].coachHistory.push(coach);const contract=all[id][y];contract.replacementSearch=false;contract.terminationPay??=contract.searchReason==='persistent-concerns'&&!contract.carriedSearchFrom?severance(contract.contract,y,coach.start):0;contract.status='signed';contract.replacedOn=coach.start;contract.replacement=coach.id;// Carried searches in existing saves may only have the incumbent in their original season.
 const incumbent=contract.searchIncumbent??(contract.searchOpenedOn?all[id][period(contract.searchOpenedOn)]?.searchIncumbent:null);
 if(contract.searchReason==='persistent-concerns'&&incumbent==='player')recordDeparture(all,id,coach.start,'performance',contract.terminationPay);for(const concern of contract.concerns||[])if(!concern.resolved){concern.resolved=coach.start;concern.resolution='head-change'}save(all)}catch(e){if(prior===null)storage.removeItem('swim-dynasty-staff-team-v1');else storage.setItem('swim-dynasty-staff-team-v1',prior);throw e}return coach}
 function resolveSearch(team,date){const x=get(team,period(date));if(!x?.replacementSearch)throw Error('No open head coach search');const interim=x.interimCoach,source=interim&&root.AssistantTeam?.active(team,date).find(c=>c.id===interim.sourceId);const external=marketCoach({kind:'free',id:'morgan'},date);const candidate=source&&!source.end&&leadership(source,x.contract)+3>=leadership(external,x.contract)?{type:'assistant',id:source.id}:{type:'external'};return appoint(team,date,candidate)}
 const endOfContract=year=>(year+1)+'-06-15';
 const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
 function severance(contract,year,start,end=endOfContract(year)){
  if(!contract||start>=end)return 0;
  return Math.round(contract.salary*days(start,end)/days(year+'-06-15',endOfContract(year)));
 }
 function credit(owner){return load().marketCredit?.[owner]??100}
 function dismiss(team,date,reason){
  if(!['misconduct','performance'].includes(reason))throw Error('Invalid dismissal reason');
  const id=clean(team),year=period(date),all=load(),school=all[id],x=school?.[year],contract=contractAt(id,date);
  if(!contract||x.replacementSearch||x.dismissal?.coach===headAt(id,date).id||market(id).hires.some(h=>!h.withdrawnOn&&h.start>date))throw Error('No eligible incumbent');
  const head=headAt(id,date);
  if(head.interim||head.id.startsWith('vacant:'))throw Error('No eligible incumbent');
  x.dismissal={date,reason,coach:head.id};
  x.terminationPay=reason==='performance'?severance(contract,year,date):0;
  x.status='interim';x.replacementSearch=true;x.searchOpenedOn=date;
  setInterim(id,date,x);
  (school.coachHistory??=[]).push({id:'vacant:'+id+':'+date,name:'Interim vacancy',ability:{training:75,recruiting:75,management:75},start:date});
  if(head.id==='player')recordDeparture(all,id,date,reason,x.terminationPay);
  save(all);return x;
 }
 function withdrawHire(team,date,key,party){
  if(!['coach','school'].includes(party))throw Error('Invalid party');
  const id=clean(team),all=load(),school=all[id],m=school?.market;
  const hire=m?.hires.find(h=>h.key===key&&!h.withdrawnOn&&date<h.start);
  if(!hire)throw Error('No pending appointment');
  const offer=m.offers.find(o=>o.key===key&&o.status==='accepted');
  const candidate=offer.candidate,source=clean(candidate.team),year=period(hire.start);
  const staff=root.AssistantTeam,before=storage.getItem(staff.key);
  const owner=party==='coach'?key:'school:'+id;
  try{
   if(candidate.kind==='staff')staff.cancelRelease(source,candidate.id,hire.start);
   if(candidate.kind==='head'){
    const old=all[source];old.coachHistory=old.coachHistory.filter(c=>c.id!=='vacant:'+source+':'+hire.start);
    delete old[year].marketVacancy;
    for(const x of Object.values(old))if(x?.voluntaryDepartureOn===hire.start)delete x.voluntaryDepartureOn;
   }
   school.coachHistory=school.coachHistory.filter(c=>c.id!=='market:'+key+':'+hire.start);
   const target=school[year];
   for(const field of ['marketAppointment','status','replacementSearch','replacedOn']){
    if(hire.previousYear?.[field]!==undefined)target[field]=hire.previousYear[field];else delete target[field];
   }
   target.status??='negotiating';
   hire.withdrawnOn=date;hire.withdrawnBy=party;offer.status='withdrawn';
   all.marketCredit??={};all.marketCredit[owner]=Math.max(0,(all.marketCredit[owner]??100)-20);
   save(all);return hire;
  }catch(error){if(before===null)storage.removeItem(staff.key);else storage.setItem(staff.key,before);throw error}
 }
 function market(team){return load()[clean(team)]?.market||{offers:[],hires:[]}}
 function marketCoach(candidate,date){
  if(candidate.kind==='free'&&candidate.id==='morgan')return {id:'morgan',name:'Coach Morgan',ability:{training:82,recruiting:78,management:80}};
  const source=clean(candidate.team);
  if(candidate.kind==='head'){
   const head=headAt(source,date);
   if(head.interim||head.id.startsWith('vacant:')||head.id!==candidate.id||(!contractAt(source,date)&&!root.AssistantTeam?.get(source)))return null;
   const appointment=market(source).hires.find(h=>!h.withdrawnOn&&head.id==='market:'+h.key+':'+h.start);
   return {...head,id:source+':'+head.id,marketKey:head.marketKey||appointment?.key};
  }
  if(candidate.kind==='staff')return root.AssistantTeam?.active(source,date).find(c=>c.id===candidate.id&&!c.end&&c.id!==headAt(source,date).sourceId);
  return null;
 }
 function offerMarket(team,date,candidate,terms,afterExpiry=false){
  validate(terms);
  const id=clean(team),coach=marketCoach(candidate,date);
  if(!coach||(candidate.kind!=='free'&&clean(candidate.team)===id))throw Error('Candidate unavailable');
  const all=load(),school=all[id]??={},m=school.market??={offers:[],hires:[]};
  const key=coach.marketKey||(candidate.kind==='free'?coach.id:clean(candidate.team)+':'+coach.id);
  const offer={key,date,candidate:{...candidate},coach,terms:{...terms},afterExpiry:!!afterExpiry,status:'pending'};
  m.offers=m.offers.filter(o=>o.key!==key||o.status!=='pending');m.offers.push(offer);save(all);return offer;
 }
 function decideMarket(team,date,key,preview=false,comparison=null){
  const id=clean(team),all=load(),school=all[id],m=school?.market,offer=m?.offers.find(o=>o.key===key&&o.status==='pending');
  if(!offer)throw Error('Offer unavailable');
  const year=period(date),current=school[year];
  const {candidate,terms}=offer,coach=marketCoach(candidate,date);
  if(!coach||coach.id!==offer.coach.id)throw Error('Candidate unavailable');
  const source=clean(candidate.team),staff=root.AssistantTeam,next=staff.nextWeek(date);
  const earliest=candidate.kind==='free'&&!offer.afterExpiry?next:[next,endOfContract(period(date))].sort().at(-1);
  const start=new Date(earliest+'T12:00:00Z').getUTCDay()===1?earliest:staff.nextWeek(earliest);
  const startYear=period(start),contractEnd=endOfContract(startYear);
  const incumbent=contractAt(id,start)||school[startYear]?.school||initialOffer(id,startYear);
  const allHires=Object.values(all).flatMap(s=>s.market?.hires||[]);
  if(allHires.some(h=>!h.withdrawnOn&&((h.team===id&&h.start>date)||
   (h.key===key&&(h.start>date||(candidate.kind==='free'?h.end>date:h.end>start))))))throw Error('Appointment already scheduled');
  if(!preview&&current?.replacementSearch&&days(current.searchOpenedOn||current.signedOn,date)<28)throw Error('Search still in progress');
  const outgoing=school[startYear];
  const priorContract=contractAt(id,start);
  const vacant=outgoing?.replacementSearch&&(outgoing.vacancyOpened||outgoing.dismissal||outgoing.searchReason==='nonrenewal'||outgoing.carriedSearchFrom);
  const terminationPay=vacant?0:severance(priorContract,startYear,start);
  const history=candidate.kind==='head'&&get(source,year-1)?.review;
  const credibleRank=Number.isInteger(history?.rank)&&!history.provisional?history.rank:incumbent.rank;
  const credibility=credit(key)/100;
  const advantage=-evaluatedCost(terms,incumbent,startYear,credibleRank)*credibility-(1-credibility)*3;
  const interviewFit=(leadership(coach,incumbent)-75)/10;
  const score=advantage+interviewFit-terminationPay/20000;
  if(preview)return {score,start,terminationPay,termsScore:advantage,abilityScore:interviewFit};
  if(score<=0){offer.status='declined';offer.terminationPay=terminationPay;save(all);return offer}
  const hire={key,team:id,start,end:contractEnd,terminationPay,coach:coach.name,previousYear:outgoing?JSON.parse(JSON.stringify(outgoing)):null};
  const staffBefore=storage.getItem(staff.key);
  try{
   if(candidate.kind==='staff')staff.releaseOn(source,candidate.id,start,date);
   if(candidate.kind==='head'){
    const old=all[source]??={},ending=old[year],sourceContract=contractAt(source,date)||initialOffer(source,year);
    if(ending)ending.voluntaryDepartureOn=start;
    old.coachHistory??=[];
    const sourceYear=period(start),vacancy=old[sourceYear]??{year:sourceYear,school:initialOffer(source,sourceYear),round:0,history:[]};
    vacancy.marketVacancy={start,priorContract:{...sourceContract}};
    old[sourceYear]=vacancy;
    old.coachHistory.push({id:'vacant:'+source+':'+start,name:'Interim vacancy',ability:{training:75,recruiting:75,management:75},start});
   }
   school.coachHistory??=[];
   const previousCoach=candidate.kind==='head'?headAt(source,date):coach;
   const researchIdentity=candidate.kind==='free'?key:(root.DynastySkills?.identity(source,previousCoach)||
    previousCoach.researchIdentity||previousCoach.marketKey||source+':'+(previousCoach.sourceId||previousCoach.id.replace(/^promoted:/,'')));
   school.coachHistory.push({id:'market:'+key+':'+start,marketKey:key,researchIdentity,name:coach.name,ability:coach.ability,experience:coach.experience,start});
   const target=school[startYear]??{year:startYear,school:initialOffer(id,startYear),round:0,history:[]};
   target.marketAppointment={start,previousAppointment:target.marketAppointment,previousContract:priorContract,contract:{...terms,...(target.contract?.cohortYear?{cohortYear:target.contract.cohortYear}:{})}};
   target.replacementSearch=false;target.replacedOn=start;target.status='signed';
   school[startYear]=target;
   if(comparison)m.lastDecision=comparison;
   offer.status='accepted';for(const other of m.offers)if(other.status==='pending')other.status='not-selected';m.hires.push(hire);save(all);return hire;
  }catch(error){if(staffBefore===null)storage.removeItem(staff.key);else storage.setItem(staff.key,staffBefore);throw error}
 }
 function interview(team,date,key){
  const all=load(),offer=all[clean(team)]?.market?.offers.find(o=>o.key===key&&o.status==='pending');
  if(!offer)throw Error('Offer unavailable');
  if(!offer.interview){
   offer.interview={date,...decideMarket(team,date,key,true)};
   save(all);
  }
  return offer.interview;
 }
 function selectFinalist(team,date){
  const search=get(team,period(date));
  if(search?.replacementSearch&&days(search.searchOpenedOn||search.signedOn,date)<28)throw Error('Search still in progress');
  const offers=market(team).offers.filter(o=>o.status==='pending'&&o.interview);
  if(!offers.length)throw Error('Interview a candidate first');
  const ranked=[],unavailable=[];
  for(const offer of offers){
   const label=offer.candidate.team?offer.candidate.team+' · '+offer.coach.name:offer.coach.name;
   try{ranked.push({key:offer.key,label,...decideMarket(team,date,offer.key,true)})}
   catch(error){
    if(!['Candidate unavailable','Appointment already scheduled'].includes(error.message))throw error;
    unavailable.push({key:offer.key,label});
   }
  }
  ranked.sort((a,b)=>b.score-a.score||a.start.localeCompare(b.start)||a.key.localeCompare(b.key));
  const decision={date,ranked,unavailable,winner:ranked[0]?.score>0?ranked[0].key:null};
  if(decision.winner)return decideMarket(team,date,decision.winner,false,decision);
  const all=load(),m=all[clean(team)].market;
  for(const offer of m.offers)if(offer.status==='pending'&&offer.interview)
   offer.status=unavailable.some(c=>c.key===offer.key)?'unavailable':'declined';
  m.lastDecision=decision;save(all);return {status:ranked.length?'declined':'unavailable'};
 }
 root.SchoolOffice={checkSignings,classAssessment,key,period,departure,takeControl,renewalRank,budgetAdjustment,budgetBasis,rankBudget,championship,recordChampionship,opening,initialize,get,propose,accept,compromise,budget,metrics,review,trust,recruitingTrust,headAt,editHeadAbility,observe,onWeek,meeting,appoint,resolveSearch,market,offerMarket,interview,selectFinalist,decideMarket,contractAt,advanceMarket,credit,dismiss,withdrawHire};if(typeof module!=='undefined')module.exports=root.SchoolOffice;
})(typeof window==='undefined'?globalThis:window);
