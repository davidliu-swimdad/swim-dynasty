'use strict';
(function(root){
 let source;
 function data(){return source??=new Promise(resolve=>{try{const q=indexedDB.open('swim-dynasty-recruit-data',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('data'))q.result.createObjectStore('data')};q.onerror=()=>resolve(null);q.onsuccess=()=>{const db=q.result,r=db.transaction('data').objectStore('data').get('swim-dynasty-recruit-data-v2');r.onsuccess=()=>{resolve(r.result||null);db.close()};r.onerror=()=>resolve(null)}}catch{resolve(null)}}).then(value=>{if(!value)source=null;return value})}
 function evaluate(bundle,team,date,game){
  const school=bundle?.schools?.find(s=>s.id===team);
  if(!school)return;
  const w=root.Dynasty.state();
  if((w.activeSchool||'demo')!==team||w.date!==date)return;
  const office=root.SchoolOffice,season=office.period(date),contract=office.contractAt(team,date);
  const spring=date.slice(5)>='03-19'&&date.slice(5)<'06-15';
  const needsStandings=spring&&!office.championship(season);
  if(!contract&&!needsStandings)return;
  let state={};
  try{state=JSON.parse(localStorage.getItem('swim-dynasty-recruit-v2')||'{}')}catch{}
  const projection=root.SchoolEvidence.projection(bundle.schools,w,state,date,team,game?{[team]:game}:{});
  if(needsStandings&&projection)office.recordChampionship(season,projection.standings,'simulated-trials');
  if(contract)office.observe(team,date,{
   metrics:office.metrics(school,w,state,date),
   relay:root.SchoolEvidence.relayMetrics(school,w,state,date,contract.cohortYear||2028),
   trust:office.trust(team,date,w),projection
  });
 }
 async function update(team,date,game){evaluate(await data(),team,date,game)}
 root.SchoolWatch={update,evaluate};
})(window);
