'use strict';
(function(root){
 let source;
 function data(){return source??=new Promise(resolve=>{try{const q=indexedDB.open('swim-dynasty-recruit-data',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('data'))q.result.createObjectStore('data')};q.onerror=()=>resolve(null);q.onsuccess=()=>{const db=q.result,r=db.transaction('data').objectStore('data').get('swim-dynasty-recruit-data-v2');r.onsuccess=()=>{resolve(r.result||null);db.close()};r.onerror=()=>resolve(null)}}catch{resolve(null)}}).then(value=>{if(!value)source=null;return value})}
 async function update(team,date,game){if(!root.SchoolOffice?.get(team,root.SchoolOffice.period(date))?.contract)return;const bundle=await data(),school=bundle?.schools?.find(s=>s.id===team);if(!school)return;const w=root.Dynasty.state();if((w.activeSchool||'demo')!==team||w.date!==date)return;let state={};try{state=JSON.parse(localStorage.getItem('swim-dynasty-recruit-v2')||'{}')}catch{}const evidence={metrics:root.SchoolOffice.metrics(school,w,state,date),relay:root.SchoolEvidence.relayMetrics(school,w,state,date,root.SchoolOffice.get(team,root.SchoolOffice.period(date))?.contract?.cohortYear||2028),trust:root.SchoolOffice.trust(team,date,w),projection:root.SchoolEvidence.projection(bundle.schools,w,state,date,team,{[team]:game})};root.SchoolOffice.observe(team,date,evidence)}
 root.SchoolWatch={update};
})(window);
