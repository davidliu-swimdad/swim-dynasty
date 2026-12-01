'use strict';
// Shared calendar and local game state. Existing saves remain readable.
window.Dynasty=(()=>{
 const key='swim-dynasty-unified-v1',start='2026-06-15';
 const schoolIds=['alabama','cal','florida','georgia','indiana','louisville','michigan','minnesota','nc-state','ohio-state','stanford','tennessee','texas','usc','virginia','wisconsin'];
 function load(){try{let x=JSON.parse(localStorage.getItem(key));if(x?.version===1)return x}catch{}return {version:1,date:start,schools:Object.fromEntries(schoolIds.map(id=>[id,{trained:[],rested:[]}]))}}
 function save(x){localStorage.setItem(key,JSON.stringify(x))}
 function rest(date){let y=Number(date.slice(0,4)),d=new Date(Date.UTC(y,7,24,12));d.setUTCDate(d.getUTCDate()+(8-d.getUTCDay())%7);let first=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);return date===first||date===d.toISOString().slice(0,10)}
 function summer(date){return date.slice(5)>='06-15'&&date.slice(5)<'09-14'}
 function state(){return load()}
 function selectSchool(id){let x=load();x.activeSchool=String(id||'demo').replace(/-w-2026$/,'');save(x)}
 function syncDate(date){let x=load();if(date&&date>x.date){x.date=date;save(x)}return x.date}
 function advance(){let x=load(),date=x.date,off=rest(date);if(!off&&!CoachEnergy.spend(date,16))return {ok:false,date};if(summer(date)){for(const id of schoolIds){let team=x.schools[id]??={trained:[],rested:[]};let list=off?team.rested:team.trained;if(!list.includes(date))list.push(date)}}let d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7);x.date=d.toISOString().slice(0,10);save(x);return {ok:true,previous:date,date:x.date,rest:off}}
 function summerWeeks(id,before){let team=load().schools[id];return (team?.trained||[]).filter(d=>!before||d<before).length}
 function factor(id,before){return Math.max(.97,1-.0002*summerWeeks(id,before))}
 return {state,selectSchool,syncDate,advance,rest,summerWeeks,factor,start,key};
})();
