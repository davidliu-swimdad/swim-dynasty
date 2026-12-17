'use strict';
// Estimated observations use dated marks and simulated weekly trials, never future official results.
(function(root){
 const relay={'200 Free Relay':['50 Free','50 Free','50 Free','50 Free'],'400 Free Relay':['100 Free','100 Free','100 Free','100 Free'],'800 Free Relay':['200 Free','200 Free','200 Free','200 Free'],'200 Medley Relay':['50 Back','50 Breast','50 Fly','50 Free'],'400 Medley Relay':['100 Back','100 Breast','100 Fly','100 Free']};
 const grades={'Fr.':1,Freshman:1,'1st Year':1,'So.':2,Sophomore:2,'2nd Year':2,'R-So.':2,'Jr.':3,Junior:3,'3rd Year':3,'Sr.':4,Senior:4,'4th Year':4,'Gr.':5,'Fifth Year':5,'5th Year':5};
 const valid=(m,date)=>m?.date&&m.date<=date&&!m.flag&&(!m.relay||m.relayLeadOff)&&(!m.course||m.course==='SCY')&&Number.isFinite(m.seconds)&&m.seconds>0;
 // A confirmed fifth year is roster evidence, not a projected future arrival.
 const fifthYear=(world,team,id)=>world.schools?.[team]?.athletes?.[id]?.fifthYear===true;
 function swimmers(s,world,state,date,targetYear,includeArrivals=false){const members=state?.members?.[s.id]||{},out=[];for(const a of s.roster||[]){if(a.discipline!=='swimming'||Number(world.schools?.[s.id]?.athletes?.[a.id]?.departedOn?.slice(0,4))<=targetYear)continue;const grade=grades[a.year],max=(members[a.id]?.retention==='retain'||fifthYear(world,s.id,a.id))?5:Math.max(4,grade||4);if(targetYear>2026&&(!grade||grade+targetYear-2026>max))continue;const times={};for(const m of s.history||[])if(String(m.id)===String(a.id)&&valid(m,date))times[m.event]=Math.min(times[m.event]??Infinity,m.seconds);out.push({id:String(a.id),name:a.name,times})}if(targetYear>=2027&&targetYear<=2031&&!(targetYear===2027&&date<'2027-09-01'&&!includeArrivals))for(const p of s.recruits2027||[]){if(targetYear===2031&&!fifthYear(world,s.id,'fixed-'+p.id))continue;if(Number(world.schools?.[s.id]?.athletes?.['fixed-'+p.id]?.departedOn?.slice(0,4))<=targetYear)continue;const times={};for(const m of p.marks||[])if(valid(m,date))times[m.event]=Math.min(times[m.event]??Infinity,m.seconds);out.push({id:'fixed-'+p.id,name:p.name,times})}if(targetYear>=2026)for(const p of [...Object.values(world.commitments?.[s.id]||{}),...(world.revokedCommitments?.[s.id]||[]).filter(p=>p.revokedOn>date)]){if(p.committedOn>date||p.entryYear>targetYear||(p.arrivalOn&&targetYear<Number(p.arrivalOn.slice(0,4)))||targetYear>=p.entryYear+(p.fifthYear?5:4)||(p.departedOn&&targetYear>=Number(p.departedOn.slice(0,4)))||(!includeArrivals&&targetYear===Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0)&&date<(p.arrivalOn||p.entryDate)))continue;const times={};for(const m of p.marks||[])if(valid(m,date))times[m.event]=Math.min(times[m.event]??Infinity,m.seconds*(1+(root.Dynasty?.raceMorale?.(p,date)||0)*.0001));out.push({id:String(p.id||'recruit-'+p.personId),name:p.name,times})}return Array.from(new Map(out.map(p=>[p.id,p])).values())}
 function bestRelay(swimmers,legs){const pools=legs.map(e=>swimmers.filter(p=>p.times[e]>0).sort((a,b)=>a.times[e]-b.times[e]).slice(0,4));if(pools.some(p=>!p.length))return null;let best=Infinity;function visit(i,used,total){if(i===4){best=Math.min(best,total);return}for(const p of pools[i])if(!used.has(p.id)){used.add(p.id);visit(i+1,used,total+p.times[legs[i]]);used.delete(p.id)}}visit(0,new Set(),0);return Number.isFinite(best)?best:null}
 function relayMetrics(s,world,state,date,targetYear=2028){
  const now=swimmers(s,world,state,date,targetYear-2),future=swimmers(s,world,state,date,targetYear),events=[];
  for(const [event,legs] of Object.entries(relay)){
   const baseline=bestRelay(now,legs),projected=bestRelay(future,legs);
   if(baseline!==null)events.push({event,baseline,projected,met:projected!==null&&projected<=baseline*1.03});
  }
  const covered=events.filter(e=>e.met).length,total=events.length;
  return {events,covered,total,continuity:total?Math.round(100*covered/total):null,
   incomplete:total<5||events.some(e=>e.projected===null&&future.length>=4)};
 }
 function projection(schools,world,state,date,playerId,training,{season}={}){
  if(!root.Ncaa2029||!Array.isArray(schools))return null;
  const year=season??(Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0)),teams=[];
  let playerTrial=false;
  for(const s of schools){
   const swimmersNow=swimmers(s,world,state,date,year,season!=null);
   const trial=training?.[s.id],byId=new Map(swimmersNow.map(p=>[p.id,p]));
   for(const p of swimmersNow){
    const factor=world.schools?.[s.id]?.athletes?.[p.id]?.history?.filter(h=>h.date<date)
     .reduce((v,h)=>v-(h.delta||0),1)??1;
    for(const event of Object.keys(p.times))p.times[event]*=Math.max(.97,factor);
   }
   if(trial?.weekly){
    const weeks=Object.keys(trial.weekly).map(Number).filter(n=>n<=trial.week).sort((a,b)=>b-a);
    const latest=trial.weekly[weeks[0]]||{};
    for(const [event,rows] of Object.entries(latest))for(const row of rows){
     const p=byId.get(String(row.id));
     if(p&&Number.isFinite(row.total)&&row.total>0){
      p.times[event]=row.total;
      if(s.id===playerId)playerTrial=true;
     }
    }
   }
   if(swimmersNow.some(p=>Object.keys(p.times).length))teams.push({id:s.id,name:s.name,swimmers:swimmersNow});
  }
  const player=teams.find(t=>t.id===playerId);
  if(!player||teams.length<2)return null;
  const cuts=root.Ncaa2029.qualifyingTimes(teams);
  const result=root.Ncaa2029.settle(teams,playerId,root.Ncaa2029.automatic(player,cuts));
  const rank=result.standings.findIndex(r=>r.id===playerId)+1;
  return {rank,teams:teams.length,standings:result.standings,date,source:'simulated-trials',playerTrial,
   eventsCovered:Object.keys(result.events).filter(e=>result.events[e].length).length};
 }
 root.SchoolEvidence={relayMetrics,projection,swimmers,bestRelay};if(typeof module!=='undefined')module.exports=root.SchoolEvidence;
})(typeof window==='undefined'?globalThis:window);
