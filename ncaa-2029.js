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
 function automatic(team){const out=Object.fromEntries(individual.map(e=>[e,[]]));for(const p of team.swimmers){const choices=individual.filter(e=>time(p,e)).map(e=>({event:e,rank:team.swimmers.filter(q=>time(q,e)&&time(q,e)<time(p,e)).length})).sort((a,b)=>a.rank-b.rank||a.event.localeCompare(b.event));for(const choice of choices.slice(0,3))out[choice.event].push(p.id)}for(const [e,legs] of Object.entries(relay))out[e]=relayLineup(team.swimmers,legs);return out}
 function validate(team,lineup){const by=new Map(team.swimmers.map(p=>[p.id,p])),counts={};for(const e of individual){const ids=lineup[e]||[];if(!Array.isArray(ids)||new Set(ids).size!==ids.length)return 'individual entries';for(const id of ids){if(!time(by.get(id),e))return 'missing event result';counts[id]=(counts[id]||0)+1;if(counts[id]>3)return 'individual limit'}}for(const [e,legs] of Object.entries(relay)){const ids=lineup[e]||[];if(!Array.isArray(ids)||(ids.length!==0&&ids.length!==4)||new Set(ids).size!==ids.length)return 'relay lineup';if(ids.some((id,i)=>!time(by.get(id),legs[i])))return 'missing relay result'}return null}
 function settle(teams,playerId,lineup,existing){if(existing)return existing;const player=teams.find(t=>t.id===playerId);if(!player)throw Error('player team missing');const error=validate(player,lineup);if(error)throw Error(error);const entries=Object.fromEntries([...individual,...Object.keys(relay)].map(e=>[e,[]]));for(const t of teams){const selection=t.id===playerId?lineup:automatic(t);const by=new Map(t.swimmers.map(p=>[p.id,p]));for(const e of individual)for(const id of selection[e]||[]){const p=by.get(id);entries[e].push({team:t.name,teamId:t.id,name:p.name,athleteId:id,cs:Math.round(time(p,e)*100)})}for(const [e,legs] of Object.entries(relay)){const ids=selection[e]||[];if(ids.length!==4)continue;const people=ids.map(id=>by.get(id));entries[e].push({team:t.name,teamId:t.id,name:people.map(p=>p.name).join(' / '),legs:ids,cs:Math.round(100*people.reduce((n,p,i)=>n+time(p,legs[i],i),0))})}}
 const scores=Object.fromEntries(teams.map(t=>[t.id,{team:t.name,points:0}])),results={};for(const [e,rows] of Object.entries(entries)){rows.sort((a,b)=>a.cs-b.cs||a.team.localeCompare(b.team)||a.name.localeCompare(b.name));results[e]=[];for(let i=0;i<rows.length;){let j=i+1;while(j<rows.length&&rows[j].cs===rows[i].cs)j++;const award=points.slice(i,j).reduce((a,b)=>a+b,0)/(j-i)*(relay[e]?2:1);for(const r of rows.slice(i,j)){r.place=i+1;r.points=award;scores[r.teamId].points+=award;results[e].push(r)}i=j}}return {version:1,meet:'2029 NCAA',dates:'2029-03-14–17',playerId,lineup:JSON.parse(JSON.stringify(lineup)),standings:Object.entries(scores).map(([id,v])=>({id,...v})).sort((a,b)=>b.points-a.points||a.team.localeCompare(b.team)),events:results}}
 const api={individual,relay,automatic,validate,settle};root.Ncaa2029=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
