'use strict';
// Shared calendar. Athlete outcomes are simulated and never modify the source marks.
window.Dynasty=(()=>{
 const key='swim-dynasty-unified-v1',start='2026-06-15';
 const schoolIds=['alabama','cal','florida','georgia','indiana','louisville','michigan','minnesota','nc-state','ohio-state','stanford','tennessee','texas','usc','virginia','wisconsin'];
 function load(){try{let x=JSON.parse(localStorage.getItem(key));if(x?.version===1)return x}catch{}return {version:1,date:start,schools:Object.fromEntries(schoolIds.map(id=>[id,{trained:[],rested:[]}]))}}
 function save(x){localStorage.setItem(key,JSON.stringify(x))}
 function rest(date){let y=Number(date.slice(0,4)),d=new Date(Date.UTC(y,7,24,12));d.setUTCDate(d.getUTCDate()+(8-d.getUTCDay())%7);let first=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);return date===first||date===d.toISOString().slice(0,10)}
 function summer(date){return date.slice(5)>='06-15'&&date.slice(5)<'09-14'}
 function hash(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
 function step(a,date,isRest){if(a.history.some(r=>r.date===date))return;let n=hash(a.id+'|'+date);if(isRest){a.fatigue=Math.max(0,Math.round(a.fatigue*.5));a.history.push({date,rest:true,delta:0,fatigue:a.fatigue});return}let response=.00011+(hash(a.id)%120)/1000000;let variation=(n%101-50)/1000000;let delta=Math.max(.00002,response+variation)*(1-Math.min(a.fatigue,80)/160);a.fatigue=Math.min(80,Math.max(0,a.fatigue+3+(n%5)-2));a.history.push({date,rest:false,delta,fatigue:a.fatigue})}
 function register(pack){if(!pack||!schoolIds.includes(pack.id)||!Array.isArray(pack.roster))return;let x=load(),team=x.schools[pack.id]??={trained:[],rested:[]};team.athletes??={};for(const p of pack.roster){if(p.discipline!=='swimming'||!p.id)continue;let a=team.athletes[p.id]??={id:p.id,name:p.name,fatigue:10+hash(p.id)%11,history:[]};let dates=[...(team.trained||[]).map(date=>({date,rest:false})),...(team.rested||[]).map(date=>({date,rest:true}))].sort((a,b)=>a.date.localeCompare(b.date));for(const d of dates)step(a,d.date,d.rest)}save(x)}
 function state(){return load()}
 function selectSchool(id){let x=load();x.activeSchool=String(id||'demo').replace(/-w-2026$/,'');save(x)}
 function syncDate(date){let x=load();if(date&&date>x.date){x.date=date;save(x)}return x.date}
 function advance(){let x=load(),date=x.date,off=rest(date);if(!off&&!CoachEnergy.spend(date,16))return {ok:false,date};if(summer(date)){for(const id of schoolIds){let team=x.schools[id]??={trained:[],rested:[]};let list=off?team.rested:team.trained;if(!list.includes(date))list.push(date);for(const a of Object.values(team.athletes||{}))step(a,date,off)}}let d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7);x.date=d.toISOString().slice(0,10);save(x);return {ok:true,previous:date,date:x.date,rest:off}}
 function summerWeeks(id,before){let team=load().schools[id];return (team?.trained||[]).filter(d=>!before||d<before).length}
 function factor(id,before){return Math.max(.97,1-.0002*summerWeeks(id,before))}
 function athleteFactor(id,athlete,before){let a=load().schools[id]?.athletes?.[athlete];if(!a)return 1;return Math.max(.97,1-a.history.filter(h=>!before||h.date<before).reduce((sum,h)=>sum+h.delta,0))}
 return {state,selectSchool,syncDate,advance,rest,summerWeeks,factor,athleteFactor,register,start,key};
})();
