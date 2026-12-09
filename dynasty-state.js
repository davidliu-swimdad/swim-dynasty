'use strict';
// Shared calendar. Athlete outcomes are simulated and never modify the source marks.
window.Dynasty=(()=>{
 const gameStorage=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const key='swim-dynasty-unified-v1',start='2026-06-15';
 const schoolIds=['alabama','cal','florida','georgia','indiana','louisville','michigan','minnesota','nc-state','ohio-state','stanford','tennessee','texas','usc','virginia','wisconsin'];
 // Compact repeated mark field names and strings while preserving every mark,
 // date, relay flag and provenance field in the synchronous unified save.
 function pack(x){let data=JSON.parse(JSON.stringify(x)),keys=[],values=[],keyMap=new Map(),valueMap=new Map();function index(map,list,v){if(!map.has(v)){map.set(v,list.length);list.push(v)}return map.get(v)}function walk(obj){if(!obj||typeof obj!=='object')return;for(const [k,v] of Object.entries(obj)){if(k==='marks'&&Array.isArray(v)){obj[k]={__packedMarks:1,rows:v.map(mark=>Object.entries(mark).flatMap(([name,value])=>[index(keyMap,keys,name),typeof value==='string'?'~'+index(valueMap,values,value):value]))}}else walk(v)}}walk(data);if(keys.length)data.__marksDictionary={version:1,keys,values};return data}
 function unpack(data){let dict=data.__marksDictionary;if(!dict)return data;if(dict.version!==1||!Array.isArray(dict.keys)||!Array.isArray(dict.values))throw Error('Unsupported saved marks encoding');function walk(obj){if(!obj||typeof obj!=='object')return;for(const [k,v] of Object.entries(obj)){if(k==='marks'&&v?.__packedMarks===1){obj[k]=v.rows.map(row=>{let mark={};for(let i=0;i<row.length;i+=2){let value=row[i+1];mark[dict.keys[row[i]]]=typeof value==='string'&&/^~\d+$/.test(value)?dict.values[Number(value.slice(1))]:value}return mark})}else if(k!=='__marksDictionary')walk(v)}}walk(data);delete data.__marksDictionary;return data}
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 function compress(s){const dict=new Map();for(let i=0;i<256;i++)dict.set(String.fromCharCode(i),i);let next=256,w='',out=[];for(const c of s){const wc=w+c;if(dict.has(wc))w=wc;else{const n=dict.get(w);out.push(alphabet[n>>6]+alphabet[n&63]);if(next<4096)dict.set(wc,next++);w=c}}if(w){const n=dict.get(w);out.push(alphabet[n>>6]+alphabet[n&63])}return out.join('')}
 function decompress(s){let dict=Array.from({length:256},(_,i)=>String.fromCharCode(i)),next=256,out=[],w='';if(s.length%2)throw Error('Invalid compressed save');for(let i=0;i<s.length;i+=2){const a=alphabet.indexOf(s[i]),b=alphabet.indexOf(s[i+1]);if(a<0||b<0)throw Error('Invalid compressed save');const k=a*64+b,entry=dict[k]??(k===next&&w?w+w[0]:null);if(entry===null)throw Error('Invalid compressed save');out.push(entry);if(w&&next<4096)dict[next++]=w+entry[0];w=entry}return out.join('')}
 function ascii(s){return s.replace(/[\u0080-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))}
 function encodePeople(data){if(Array.isArray(data.recruitAI?.people)){const raw=ascii(JSON.stringify(data.recruitAI.people)),encoded=compress(raw);if(encoded.length<raw.length)data.recruitAI.people={__lzw12:1,data:encoded}}return data}
 function decodePeople(data){const p=data.recruitAI?.people;if(p?.__lzw12===1)data.recruitAI.people=JSON.parse(decompress(p.data));return data}
 function load(){try{let x=JSON.parse(gameStorage.getItem(key));if(x?.version===1)return unpack(decodePeople(x))}catch{}return {version:1,date:start,schools:Object.fromEntries(schoolIds.map(id=>[id,{trained:[],rested:[]}]))}}
 function save(x){gameStorage.setItem(key,JSON.stringify(encodePeople(pack(x))))}
 function rest(date){let y=Number(date.slice(0,4)),d=new Date(Date.UTC(y,7,24,12));d.setUTCDate(d.getUTCDate()+(8-d.getUTCDay())%7);let first=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);return date===first||date===d.toISOString().slice(0,10)}
 function summer(date){return date.slice(5)>='06-15'&&date.slice(5)<'09-14'}
 function hash(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
 function step(a,date,isRest){if(a.history.some(r=>r.date===date))return;let n=hash(a.id+'|'+date);if(isRest){a.fatigue=Math.max(0,Math.round(a.fatigue*.5));a.history.push({date,rest:true,delta:0,fatigue:a.fatigue});return}let response=.00011+(hash(a.id)%120)/1000000;let variation=(n%101-50)/1000000;let delta=Math.max(.00002,response+variation)*(1-Math.min(a.fatigue,80)/160);a.fatigue=Math.min(80,Math.max(0,a.fatigue+3+(n%5)-2));a.history.push({date,rest:false,delta,fatigue:a.fatigue})}
 function register(pack){if(!pack||!schoolIds.includes(pack.id)||!Array.isArray(pack.roster))return;let x=load(),team=x.schools[pack.id]??={trained:[],rested:[]};team.athletes??={};for(const p of pack.roster){if(p.discipline!=='swimming'||!p.id)continue;let a=team.athletes[p.id]??={id:p.id,name:p.name,fatigue:10+hash(p.id)%11,history:[]};let dates=[...(team.trained||[]).map(date=>({date,rest:false})),...(team.rested||[]).map(date=>({date,rest:true}))].sort((a,b)=>a.date.localeCompare(b.date));for(const d of dates)step(a,d.date,d.rest)}save(x)}
 function commit(team,person,terms,date){if(!team||!person?.id||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid commitment');let x=load(),id=String(person.id);if(Object.entries(x.commitments||{}).some(([s,v])=>s!==team&&v[id]))throw Error('Candidate already committed');x.commitments??={};x.commitments[team]??={};const marks=(person.marks||[]).filter(m=>m.date&&m.date<=date&&(!m.relay||m.relayLeadOff)&&!m.flag&&(!m.course||m.course==='SCY')&&Number.isFinite(m.seconds)&&m.seconds>0).map(m=>({event:m.event,date:m.date,seconds:m.seconds,course:'SCY',kind:m.kind,sourceEvent:m.sourceEvent,sourceCourse:m.sourceCourse,sourceSeconds:m.sourceSeconds,conversionFactor:m.conversionFactor,conversionMethod:m.conversionMethod,conversionSource:m.conversionSource,url:m.url,dateEvidence:m.dateEvidence,crosscheckUrl:m.crosscheckUrl,relay:!!m.relay,relayLeadOff:!!m.relayLeadOff,leadOffEvidence:m.leadOffEvidence}));x.commitments[team][id]={id:'recruit-'+id,personId:id,name:person.name,profile:person.profile,datahubProfile:person.datahubProfile,entryYear:2028,entryDate:'2028-09-01',committedOn:date,aid:(terms.cost||0)*(terms.percent||0)/100,marks};if(x.recruitAI&&window.RecruitSeasonAI)window.RecruitSeasonAI.playerCommitted(x,id);save(x)}
 function revokeCommitment(team,id,date,club){let x=load(),p=x.commitments?.[team]?.[id];if(!p||date!==x.date||date>=p.entryDate)throw Error('Commitment cannot be revoked');x.revokedCommitments??={};x.revokedCommitments[team]??=[];x.revokedCommitments[team].push({...p,revokedOn:date});delete x.commitments[team][id];if(x.recruitAI?.decisions)delete x.recruitAI.decisions[id];if(x.recruitSolo?.decisions)delete x.recruitSolo.decisions[id];x.schoolTrust??=[];x.schoolTrust.push({team,date,kind:'revoked',personId:String(id),name:p.name,club:club||null,coach:rootHead(team,date)});save(x);return p}
 function rootHead(team,date){return window.SchoolOffice?.headAt(team,date)?.id||'player'}
 function recordRecruitVisit(person,date,school){let x=load();x.recruitVisits??={};let v=x.recruitVisits[person]??=[];x.recruitVisits[person]=v.filter(a=>a.school!==school);x.recruitVisits[person].push({school,date});save(x)}
 // Keep completed visit hours as history. Release visits that won't happen.
 function cancelVisits(x,cutoff,shouldCancel,playerState){
  for(const [id,visits] of Object.entries(x.recruitVisits||{})){
   const kept=visits.filter(v=>{
    if(v.date<=cutoff||!shouldCancel(id,v))return true;
    CoachEnergy.restoreVisit?.(id,null,v.school);
    const p=playerState?.people?.[v.school]?.[id];if(p?.visit===v.date)delete p.visit;
    return false;
   });
   if(kept.length===visits.length)continue;
   if(kept.length)x.recruitVisits[id]=kept;else delete x.recruitVisits[id];
   if(playerState?.visits){if(kept.length)playerState.visits[id]=kept;else delete playerState.visits[id]}
  }
 }
 function clearUpcomingRecruitVisits(){
  const x=load();cancelVisits(x,x.date,(id,v)=>true);save(x);
 }
 function recruitsAt(team,date){return Object.values(load().commitments?.[team]||{}).filter(p=>p.committedOn<=date&&p.entryDate<=date&&(Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0))-p.entryYear<4)}
 function enroll(x,date){for(const [id,people] of Object.entries(x.commitments||{})){let t=x.schools[id]??={trained:[],rested:[]};t.athletes??={};for(const p of Object.values(people)){if(p.entryDate>date||p.committedOn>date||t.athletes[p.id])continue;t.athletes[p.id]={id:p.id,name:p.name,entryDate:p.entryDate,fatigue:10+hash(p.id)%11,history:[]}}}}
 // Recruiting only needs the shared date and school to reject stale actions.
 // Do not expand the full marks dictionary just to check a tab's context.
 function calendarStamp(){try{const x=JSON.parse(gameStorage.getItem(key));if(x?.version===1)return JSON.stringify([x.date||start,x.activeSchool||null])}catch{}return JSON.stringify([start,null])}
 function state(){return load()}
 function selectSchool(id){let x=load();x.activeSchool=String(id||'demo').replace(/-w-2026$/,'');save(x)}
 function syncDate(date){let x=load();if(date&&date>x.date){x.date=date;save(x)}return x.date}
 function configureRecruitAI(ai){let x=load();if(x.recruitAI)throw Error('Recruiting AI already active');if(x.date!==start)throw Error('Recruiting AI must start on opening day');if(!ai||ai.version!==1)throw Error('Invalid recruiting AI');x.recruitAI=ai;save(x)}
 function requestRecruitDecision(person,school,schoolName,date,playerState){
  const x=load();if(!person?.id||!school||date!==x.date)throw Error('Invalid recruiting request');
  let ai=x.recruitAI;if(ai&&ai.player!==school)throw Error('Wrong recruiting school');
  if(!ai){ai=x.recruitSolo??={version:1,random:(Math.random()*4294967296)>>>0||1,outsideSeed:1,player:school,teams:{},people:[],contacts:{},decisions:{},log:[]};ai.player=school;}
  ai.teams[school]??={id:school,name:schoolName,offers:[],calls:{},capacity:0,remaining26:0,gaps:{},pool:0,years:{}};
  if(!ai.people.some(p=>p.id===person.id))ai.people.push({id:person.id,name:person.name,profile:person.profile,datahubProfile:person.datahubProfile,ranking2028:person.ranking2028,marks:(person.marks||[]).filter(m=>m.date&&m.date<=date&&(!m.relay||m.relayLeadOff)&&!m.flag&&(!m.course||m.course==='SCY'))});
  const result=window.RecruitSeasonAI.tryDecision(x,ai,person.id,date,playerState);save(x);return result;
 }
 function advance(){CoachEnergy.refresh?.();const rollbackKeys=['swim-dynasty-coach-hours-v3','swim-dynasty-staff-team-v1'],before=rollbackKeys.map(k=>gameStorage.getItem(k));try{let x=load(),date=x.date,off=rest(date),recruitState=null;enroll(x,date);if(!off&&!(CoachEnergy.spendGroup?CoachEnergy.spendGroup(date,CoachEnergy.trainingHours):CoachEnergy.spend(date,16,{split:true})))return {ok:false,date};if(x.recruitAI){if(!window.RecruitSeasonAI)throw Error('Recruiting AI unavailable');try{recruitState=JSON.parse(gameStorage.getItem('swim-dynasty-recruit-v2')||'null')}catch{}window.RecruitSeasonAI.step(x,date,recruitState)}if(summer(date)){for(const id of schoolIds){let team=x.schools[id]??={trained:[],rested:[]};let list=off?team.rested:team.trained;if(!list.includes(date))list.push(date);for(const a of Object.values(team.athletes||{}))step(a,date,off)}}let d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+6);cancelVisits(x,d.toISOString().slice(0,10),(id,v)=>{
  const decision=x.recruitAI?.decisions?.[id];
  return Object.entries(x.commitments||{}).some(([team,people])=>team!==v.school&&people[id])
   ||(decision&&decision!=='committed'&&decision!==v.school);
 },recruitState);
 d.setUTCDate(d.getUTCDate()+1);x.date=d.toISOString().slice(0,10);save(x);if(x.activeSchool)window.SchoolOffice?.onWeek(x.activeSchool,x.date,x);if(x.recruitAI)window.AssistantTeam?.syncFromAI(x.recruitAI);if(recruitState)gameStorage.setItem('swim-dynasty-recruit-v2',JSON.stringify(recruitState));return {ok:true,previous:date,date:x.date,rest:off}}catch(err){for(let i=0;i<rollbackKeys.length;i++){if(before[i]===null)gameStorage.removeItem?.(rollbackKeys[i]);else gameStorage.setItem(rollbackKeys[i],before[i])}throw err}}
 function summerWeeks(id,before){let team=load().schools[id];return (team?.trained||[]).filter(d=>!before||d<before).length}
 function factor(id,before){return Math.max(.97,1-.0002*summerWeeks(id,before))}
 function athleteFactor(id,athlete,before){let a=load().schools[id]?.athletes?.[athlete];if(!a)return 1;return Math.max(.97,1-a.history.filter(h=>!before||h.date<before).reduce((sum,h)=>sum+h.delta,0))}
 return {state,calendarStamp,selectSchool,syncDate,advance,configureRecruitAI,requestRecruitDecision,recordRecruitVisit,clearUpcomingRecruitVisits,rest,summerWeeks,factor,athleteFactor,register,commit,revokeCommitment,recruitsAt,start,key};
})();
