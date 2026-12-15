'use strict';
(function(root){
 const key='swim-dynasty-staff-team-v1',salary=70000,initial='2026-06-15';
 const storage=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const clean=id=>String(id||'demo').replace(/-w-2026$/,'');
 function load(){try{return JSON.parse(storage().getItem(key))||{}}catch{return {}}}
 function save(x){storage().setItem(key,JSON.stringify(x))}
 function week(date){const d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime()))throw Error('Invalid date');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
 function nextWeek(date){const d=new Date(week(date)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7);return d.toISOString().slice(0,10)}
 const presets=[{training:85,recruiting:65,management:75},{training:70,recruiting:90,management:65},{training:75,recruiting:75,management:75}];
 function npc(id,n,start=initial,specialty=(n-1)%presets.length,title='assistant'){return {id,name:'Coach '+String(n).padStart(2,'0'),role:'assistant',title,capacity:60,ability:{...presets[specialty]},experience:{training:0,recruiting:0},assignment:'balanced',salary:title==='associate'?95000:salary,start,end:null}}
 function terms(c,date){const change=(c.terms||[]).filter(x=>x.start<=date).sort((a,b)=>b.start.localeCompare(a.start))[0];return {...c,title:change?.title||c.title||'assistant',salary:change?.salary??c.salary}}
 function ensure(team,profiles){const all=load(),id=clean(team);if(!all[id]){all[id]={version:1,next:profiles.filter(p=>p.role==='assistant').length,assistants:profiles.filter(p=>p.role==='assistant').map((p,i)=>npc(p.id,i+1,initial,i%presets.length,p.title==='associate'&&profiles.filter((q,j)=>j<=profiles.indexOf(p)&&q.title==='associate').length<=2?'associate':'assistant'))};
  if(root.Dynasty?.defaults&&typeof WorkerGlobalScope==='undefined'){
   const templates=root.Dynasty.state().profileCoaches?.[id];
   for(const c of all[id].assistants)if(templates?.[c.id])Object.assign(c.ability,templates[c.id].ability);
  }
  save(all)}return all[id]}
 function get(team){return load()[clean(team)]||null}
 function active(team,date){return (get(team)?.assistants||[]).filter(c=>c.start<=date&&(!c.end||date<c.end)).map(c=>terms(c,date))}
 function future(team,date){return (get(team)?.assistants||[]).filter(c=>!c.end||c.end>date).map(c=>terms(c,date))}
 function annualPayroll(team,year){const t=get(team);if(!t)return null;const a=Date.parse(year+'-06-15T00:00:00Z'),b=Date.parse((year+1)+'-06-15T00:00:00Z');return t.assistants.reduce((total,c)=>{const start=Math.max(a,Date.parse(c.start+'T00:00:00Z')),end=Math.min(b,c.end?Date.parse(c.end+'T00:00:00Z'):b);if(end<=start)return total;const boundaries=[start,...(c.terms||[]).map(x=>Date.parse(x.start+'T00:00:00Z')).filter(x=>x>start&&x<end),end].sort((x,y)=>x-y);for(let i=0;i<boundaries.length-1;i++)total+=terms(c,new Date(boundaries[i]).toISOString().slice(0,10)).salary*(boundaries[i+1]-boundaries[i])/(b-a);return total},0)}
 function hire(team,date,budgetAvailable,specialty=0){if(!Number.isInteger(specialty)||specialty<0||specialty>=presets.length)throw Error('Invalid specialty');let all=load(),id=clean(team),t=all[id];if(!t)throw Error('Team not initialized');if(!Number.isFinite(budgetAvailable)||budgetAvailable<salary)throw Error('Insufficient annual budget');const n=++t.next,c=npc('npc:'+id+':'+n,n,nextWeek(date),specialty);t.assistants.push(c);save(all);return c}
 function setTerms(team,coach,date,title,pay,available){if([date,nextWeek(date)].some(day=>root.SchoolOffice?.headAt?.(team,day)?.sourceId===coach))throw Error('The interim head coach cannot change their own subordinate terms');if(!['assistant','associate'].includes(title)||!Number.isInteger(pay)||pay<30000||pay>300000)throw Error('Invalid title or salary');let all=load(),id=clean(team),c=all[id]?.assistants.find(x=>x.id===coach&&!x.end);if(!c)throw Error('Coach unavailable');const start=nextWeek(date),old=terms(c,start);if(title==='associate'&&old.title!=='associate'&&active(team,start).filter(x=>x.title==='associate').length>=2)throw Error('At most two associate coaches');if(!Number.isFinite(available)||(pay>old.salary&&pay-old.salary>available))throw Error('Insufficient annual budget');c.terms??=[];c.terms=c.terms.filter(x=>x.start!==start);c.terms.push({start,title,salary:pay});save(all);return {start,title,salary:pay}}
 function fire(team,coach,date,schoolAppointment=false){if(!schoolAppointment&&[date,nextWeek(date)].some(day=>root.SchoolOffice?.headAt?.(team,day)?.sourceId===coach))throw Error('The interim head coach cannot be dismissed during the search');let all=load(),t=all[clean(team)],c=t?.assistants.find(x=>x.id===coach);if(!c||c.end)throw Error('Coach unavailable');c.end=nextWeek(date);save(all);return c.end}
 function releaseOn(team,coach,start,date){
  const all=load(),c=all[clean(team)]?.assistants.find(x=>x.id===coach&&!x.end&&x.start<=date);
  if(!c)throw Error('Coach unavailable');
  c.end=start;save(all);
 }
 function cancelRelease(team,coach,start){
  const all=load(),c=all[clean(team)]?.assistants.find(x=>x.id===coach&&x.end===start);
  if(!c)throw Error('Scheduled departure unavailable');
  c.end=null;save(all);
 }
 function assign(team,coach,assignment){if(!['training','recruiting','balanced'].includes(assignment))throw Error('Invalid assignment');let all=load(),c=all[clean(team)]?.assistants.find(x=>x.id===coach);if(!c||c.end)throw Error('Coach unavailable');c.assignment=assignment;save(all)}
 function editAbility(team,coach,ability){if(['training','recruiting','management'].some(k=>!Number.isInteger(ability[k])||ability[k]<0||ability[k]>255))throw Error('Invalid coach ability');const all=load(),c=all[clean(team)]?.assistants.find(x=>x.id===coach);if(!c)throw Error('Coach unavailable');c.ability={...c.ability,...ability};save(all)}
 function addExperience(team,date,type,ids,hours){if(!['training','recruiting'].includes(type)||hours<=0)return;let all=load(),t=all[clean(team)];if(!t)return;for(const id of ids){const c=t.assistants.find(x=>x.id===id&&x.start<=date&&(!x.end||date<x.end));if(c)c.experience[type]=(c.experience[type]||0)+hours}save(all)}
 function syncFromAI(ai){if(!ai?.teams)return;const all=load();let changed=false;for(const [id,team] of Object.entries(ai.teams)){if(id===ai.player||!all[clean(id)])continue;for(const source of team.coaches||[]){if(!source.experience)continue;const target=all[clean(id)].assistants.find(c=>c.id===source.id);if(!target)continue;for(const kind of ['training','recruiting']){const value=Number(source.experience[kind])||0;if(value>(target.experience[kind]||0)){target.experience[kind]=value;changed=true}}}}if(changed)save(all)}
 function proficiency(c,type){const base=c.title==='associate'?.85:.75;return base+(1-base)*(1-Math.exp(-(c.experience[type]||0)/1000))}
 function recruitingFactor(team,date,id){const c=active(team,date).find(x=>x.id===id);if(c)return Math.max(.4,Math.min(1.4,c.ability.recruiting/75*proficiency(c,'recruiting')));const h=id==='head'&&root.SchoolOffice?.headAt(team,date);return h?Math.max(.4,Math.min(1.4,(h.ability?.recruiting||75)/75)):1}
 function trainingFactor(team,date){if(!get(team))return 1;const acting=root.SchoolOffice?.headAt?.(team,date)?.sourceId;const cs=active(team,date).filter(c=>c.id!==acting&&c.assignment!=='recruiting').sort((a,b)=>b.ability.training-a.ability.training);return 1+cs.reduce((sum,c,i)=>sum+0.012*(c.ability.training/75)*proficiency(c,'training')/(1+i),0)}
 root.AssistantTeam={key,salary,ensure,get,active,future,annualPayroll,hire,fire,releaseOn,cancelRelease,assign,editAbility,setTerms,addExperience,syncFromAI,trainingFactor,recruitingFactor,proficiency,nextWeek};if(typeof module!=='undefined')module.exports=root.AssistantTeam;
})(typeof window==='undefined'?globalThis:window);
