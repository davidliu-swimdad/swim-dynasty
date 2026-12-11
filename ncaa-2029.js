'use strict';
(function(root){
 const individual=['50 Free','100 Free','200 Free','500 Free','1650 Free','100 Back','200 Back','100 Breast','200 Breast','100 Fly','200 Fly','200 IM','400 IM'];
 const relay={'200 Free Relay':['50 Free','50 Free','50 Free','50 Free'],'400 Free Relay':['100 Free','100 Free','100 Free','100 Free'],'800 Free Relay':['200 Free','200 Free','200 Free','200 Free'],'200 Medley Relay':['50 Back','50 Breast','50 Fly','50 Free'],'400 Medley Relay':['100 Back','100 Breast','100 Fly','100 Free']};
 const points=[20,17,16,15,14,13,12,11,9,7,6,5,4,3,2,1];
 const time=(p,e,leg=0)=>Number.isFinite(p?.times?.[e])&&p.times[e]>0?p.times[e]-(p.skills&&root.DynastySkills?root.DynastySkills.seconds(p.skills,e,leg):0):null;
 function relayLineup(swimmers,legs){
  // Only three other swimmers can occupy a spot among the four fastest for a leg.
  const candidates=legs.map((event,leg)=>swimmers.map(p=>({id:p.id,time:time(p,event,leg)}))
   .filter(p=>p.time!==null).sort((a,b)=>a.time-b.time||String(a.id).localeCompare(String(b.id))).slice(0,4));
  let best=[], bestTime=Infinity;
  function search(ids,total){
   if(total>=bestTime-1e-9)return;
   if(ids.length===legs.length){best=ids;bestTime=total;return}
   for(const p of candidates[ids.length])if(!ids.includes(p.id))search([...ids,p.id],total+p.time);
  }
  search([],0);
  return best;
 }
 const limits={ncaa:{roster:18,field:32,event:Infinity},conference:{roster:22,field:Infinity,event:4}};
 function qualifyingTimes(teams,kind='ncaa'){
  const limit=limits[kind].field;
  const cuts={};
  for(const event of individual){
   const marks=teams.flatMap(t=>t.swimmers.map(p=>time(p,event))).filter(t=>t!==null).sort((a,b)=>a-b);
   cuts[event]=marks.length<limit?Infinity:marks[limit-1];
  }
  return cuts;
 }
 function qualifying(team,event,cuts={},kind='ncaa'){
  return team.swimmers.filter(p=>time(p,event)!==null&&time(p,event)<=(cuts[event]??Infinity))
   .sort((a,b)=>time(a,event)-time(b,event)||String(a.id).localeCompare(String(b.id)))
   .slice(0,limits[kind].event);
 }
 function automatic(team,cuts={},kind='ncaa'){
  const out=Object.fromEntries(individual.map(e=>[e,[]]));
  const choices=new Map(team.swimmers.map(p=>[p.id,[]]));
  for(const event of individual)qualifying(team,event,cuts,kind).forEach((p,i)=>{
   const cut=cuts[event],quality=Number.isFinite(cut)?(cut-time(p,event))/cut:0;
   choices.get(p.id).push({event,score:1/(i+1)+quality});
  });
  for(const events of choices.values())events.sort((a,b)=>b.score-a.score||a.event.localeCompare(b.event)).splice(3);
  const value=p=>choices.get(p.id).reduce((n,e)=>n+e.score,0);
  const roster=[...team.swimmers].sort((a,b)=>value(b)-value(a)||String(a.id).localeCompare(String(b.id)))
   .filter(p=>value(p)>0).slice(0,limits[kind].roster);
  // Fill unused roster places with relay specialists only when they can improve a relay.
  for(const legs of Object.values(relay)){
   const lineup=relayLineup(team.swimmers,legs);
   for(const id of lineup)if(roster.length<limits[kind].roster&&!roster.some(p=>p.id===id)){
    roster.push(team.swimmers.find(p=>p.id===id));
   }
  }
  for(const p of roster)for(const {event} of choices.get(p.id))out[event].push(p.id);
  for(const [event,legs] of Object.entries(relay))out[event]=relayLineup(roster,legs);
  return out;
 }
 function validate(team,lineup,cuts={},kind='ncaa'){
  const by=new Map(team.swimmers.map(p=>[p.id,p])),counts=new Map(),roster=new Set();
  for(const e of individual){
   const ids=lineup[e]||[];
   if(!Array.isArray(ids)||new Set(ids).size!==ids.length)return 'individual entries';
   const eligible=new Set(qualifying(team,e,cuts,kind).map(p=>p.id));
   for(const id of ids){
    if(!eligible.has(id))return 'individual qualification';
    roster.add(id);
    counts.set(id,(counts.get(id)||0)+1);
    if(counts.get(id)>3)return 'individual limit';
   }
  }
  for(const [e,legs] of Object.entries(relay)){
   const ids=lineup[e]||[];
   if(!Array.isArray(ids)||(ids.length!==0&&ids.length!==4)||new Set(ids).size!==ids.length)return 'relay lineup';
   if(ids.some((id,i)=>!time(by.get(id),legs[i])))return 'missing relay result';
   for(const id of ids)roster.add(id);
  }
  return roster.size>limits[kind].roster?'championship roster limit':null;
 }
 function settle(teams,playerId,lineup,existing,kind='ncaa'){if(existing)return existing;const player=teams.find(t=>t.id===playerId);if(!player)throw Error('player team missing');const cuts=kind==='ncaa'?qualifyingTimes(teams):{};const error=validate(player,lineup,cuts,kind);if(error)throw Error(error);const entries=Object.fromEntries([...individual,...Object.keys(relay)].map(e=>[e,[]]));for(const t of teams){const selection=t.id===playerId?lineup:automatic(t,cuts,kind);const by=new Map(t.swimmers.map(p=>[p.id,p]));for(const e of individual)for(const id of selection[e]||[]){const p=by.get(id);entries[e].push({team:t.name,teamId:t.id,name:p.name,athleteId:id,cs:Math.round(time(p,e)*100)})}for(const [e,legs] of Object.entries(relay)){const ids=selection[e]||[];if(ids.length!==4)continue;const people=ids.map(id=>by.get(id));entries[e].push({team:t.name,teamId:t.id,name:people.map(p=>p.name).join(' / '),legs:ids,cs:Math.round(100*people.reduce((n,p,i)=>n+time(p,legs[i],i),0))})}}
 const scores=Object.fromEntries(teams.map(t=>[t.id,{team:t.name,points:0}])),results={};for(const [e,rows] of Object.entries(entries)){rows.sort((a,b)=>a.cs-b.cs||a.team.localeCompare(b.team)||a.name.localeCompare(b.name));results[e]=[];for(let i=0;i<rows.length;){let j=i+1;while(j<rows.length&&rows[j].cs===rows[i].cs)j++;const award=points.slice(i,j).reduce((a,b)=>a+b,0)/(j-i)*(relay[e]?2:1);for(const r of rows.slice(i,j)){r.place=i+1;r.points=award;scores[r.teamId].points+=award;results[e].push(r)}i=j}}return {version:1,meet:'2029 NCAA',dates:'2029-03-14–17',playerId,lineup:JSON.parse(JSON.stringify(lineup)),standings:Object.entries(scores).map(([id,v])=>({id,...v})).sort((a,b)=>b.points-a.points||a.team.localeCompare(b.team)),events:results}}
 const api={individual,relay,limits,qualifyingTimes,qualifying,automatic,validate,settle};root.Ncaa2029=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
