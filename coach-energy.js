'use strict';
// Working-hour model: shared team pool per calendar week, never shared between schools.
window.CoachEnergy=(()=>{
 const gameStorage=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const key='swim-dynasty-coach-hours-v2',legacy='swim-dynasty-coach-energy-v1',headHours=40,assistantHours=40,efficiency=.75,salary=70000;
 let team='demo',assistants=0;
 function week(date){let d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime()))throw Error('Invalid date');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
 function load(){try{let v=JSON.parse(gameStorage.getItem(key));if(v&&typeof v==='object')return v}catch{}return {teams:{},migrated:false}}
 function write(v){try{gameStorage.setItem(key,JSON.stringify(v));return true}catch{return false}}
 function selectTeam(id,staff){team=String(id||'demo').replace(/-w-2026$/,'');assistants=(staff||[]).filter(s=>/associate|assistant/i.test(s.position||'')&&!(/diving/i.test(s.position||'')&&!/swimm/i.test(s.position||''))).length;let v=load();v.teams??={};v.teams[team]??={};if(!v.migrated){try{let old=JSON.parse(gameStorage.getItem(legacy)||'{}');for(const [w,n] of Object.entries(old))if(Number.isFinite(n)&&n>=0)v.teams[team][w]=(v.teams[team][w]||0)+n*4}catch{}v.migrated=true;write(v)}}
 function capacity(){return headHours+assistants*assistantHours*efficiency}
 function remaining(date){let v=load();return Math.max(0,capacity()-(v.teams?.[team]?.[week(date)]||0))}
 function spend(date,n){if(!Number.isFinite(n)||n<=0)return false;let v=load(),w=week(date);v.teams??={};v.teams[team]??={};let used=v.teams[team][w]||0;if(used+n>capacity())return false;v.teams[team][w]=used+n;return write(v)}
 return {remaining,spend,week,selectTeam,capacity,assistantCount:()=>assistants,annualSalaryEstimate:()=>assistants*salary,headHours,efficiency};
})();
