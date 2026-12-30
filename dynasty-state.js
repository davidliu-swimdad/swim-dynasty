'use strict';
// Shared calendar. Athlete outcomes are simulated and never modify the source marks.
window.Dynasty=(()=>{
 const gameStorage=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const key='swim-dynasty-unified-v1',start='2026-06-15';
 const schoolIds=['alabama','cal','florida','georgia','indiana','louisville','michigan','minnesota','nc-state','ohio-state','stanford','tennessee','texas','usc','virginia','wisconsin'];
 // Compact repeated mark field names and strings while preserving every mark,
 // date, relay flag and provenance field in the synchronous unified save.
 function pack(x){let data=JSON.parse(JSON.stringify(x)),keys=[],values=[],keyMap=new Map(),valueMap=new Map();function index(map,list,v){if(!map.has(v)){map.set(v,list.length);list.push(v)}return map.get(v)}function walk(obj){if(!obj||typeof obj!=='object')return;for(const [k,v] of Object.entries(obj)){if(k==='marks'&&Array.isArray(v)){if(!v.length)continue;obj[k]={__packedMarks:1,rows:v.map(mark=>Object.entries(mark).flatMap(([name,value])=>[index(keyMap,keys,name),typeof value==='string'?'~'+index(valueMap,values,value):value]))}}else walk(v)}}walk(data);if(keys.length)data.__marksDictionary={version:1,keys,values};return data}
 function unpack(data){const dict=data.__marksDictionary;if(dict&&(dict.version!==1||!Array.isArray(dict.keys)||!Array.isArray(dict.values)))throw Error('Unsupported saved marks encoding');function walk(obj){if(!obj||typeof obj!=='object')return;for(const [k,v] of Object.entries(obj)){if(k==='marks'&&v?.__packedMarks===1){if(!v.rows.length){obj[k]=[];continue}if(!dict)throw Error('Missing saved marks dictionary');obj[k]=v.rows.map(row=>{let mark={};for(let i=0;i<row.length;i+=2){let value=row[i+1];mark[dict.keys[row[i]]]=typeof value==='string'&&/^~\d+$/.test(value)?dict.values[Number(value.slice(1))]:value}return mark})}else if(k!=='__marksDictionary')walk(v)}}walk(data);delete data.__marksDictionary;return data}
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 function compress(s){const dict=new Map();for(let i=0;i<256;i++)dict.set(String.fromCharCode(i),i);let next=256,w='',out=[];for(const c of s){const wc=w+c;if(dict.has(wc))w=wc;else{const n=dict.get(w);out.push(alphabet[n>>6]+alphabet[n&63]);if(next<4096)dict.set(wc,next++);w=c}}if(w){const n=dict.get(w);out.push(alphabet[n>>6]+alphabet[n&63])}return out.join('')}
 function decompress(s){let dict=Array.from({length:256},(_,i)=>String.fromCharCode(i)),next=256,out=[],w='';if(s.length%2)throw Error('Invalid compressed save');for(let i=0;i<s.length;i+=2){const a=alphabet.indexOf(s[i]),b=alphabet.indexOf(s[i+1]);if(a<0||b<0)throw Error('Invalid compressed save');const k=a*64+b,entry=dict[k]??(k===next&&w?w+w[0]:null);if(entry===null)throw Error('Invalid compressed save');out.push(entry);if(w&&next<4096)dict[next++]=w+entry[0];w=entry}return out.join('')}
 // 15-bit codes fit in one non-surrogate UTF-16 character, leaving room in
 // browser storage while retaining a synchronous, fully offline save path.
 function compress15(s){const dict=new Map();for(let i=0;i<256;i++)dict.set(String.fromCharCode(i),i);let next=256,w='',out=[];for(const c of s){const wc=w+c;if(dict.has(wc))w=wc;else{out.push(String.fromCharCode(4096+dict.get(w)));if(next<32768)dict.set(wc,next++);w=c}}if(w)out.push(String.fromCharCode(4096+dict.get(w)));return out.join('')}
 function decompress15(s){const dict=Array.from({length:256},(_,i)=>String.fromCharCode(i));let next=256,out=[],w='';for(const c of s){const k=c.charCodeAt(0)-4096;if(k<0||k>=32768)throw Error('Invalid compressed save');const entry=dict[k]??(k===next&&w?w+w[0]:null);if(entry===null)throw Error('Invalid compressed save');out.push(entry);if(w&&next<32768)dict[next++]=w+entry[0];w=entry}return out.join('')}
 function ascii(s){return s.replace(/[\u0080-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))}
 function encodePeople(data){if(Array.isArray(data.recruitAI?.people)){const raw=ascii(JSON.stringify(data.recruitAI.people)),encoded=compress15(raw);if(encoded.length<raw.length)data.recruitAI.people={__lzw15:1,data:encoded}}return data}
 function decodePeople(data){const p=data.recruitAI?.people;if(p?.__lzw12===1)data.recruitAI.people=JSON.parse(decompress(p.data));else if(p?.__lzw15===1)data.recruitAI.people=JSON.parse(decompress15(p.data));return data}
 // Larger multi-year worlds keep their public header readable while compressing
 // bulky independent sections. Legacy and smaller saves keep their old shape.
 function compactSections(data){
  const paths=[[data,'schools'],[data,'commitments'],[data,'recruitAffinity'],[data,'externalTransferPool'],[data,'transferPortal'],[data,'autoplayMeets'],[data.recruitAI,'cohorts'],[data.recruitAI,'archive'],[data.recruitAI,'teams']];
  for(const [parent,key] of paths){if(!parent||!parent[key])continue;const raw=ascii(JSON.stringify(parent[key]));if(raw.length<50000)continue;const encoded=compress15(raw);if(encoded.length+64<raw.length)parent[key]={__sectionLzw15:1,data:encoded}}
  return data;
 }
 function expandSections(data){
  const paths=[[data,'schools'],[data,'commitments'],[data,'recruitAffinity'],[data,'externalTransferPool'],[data,'transferPortal'],[data,'autoplayMeets'],[data.recruitAI,'cohorts'],[data.recruitAI,'archive'],[data.recruitAI,'teams']];
  for(const [parent,key] of paths)if(parent?.[key]?.__sectionLzw12===1)parent[key]=JSON.parse(decompress(parent[key].data));else if(parent?.[key]?.__sectionLzw15===1)parent[key]=JSON.parse(decompress15(parent[key].data));
  return data;
 }
 // Preserve full weekly histories while keeping larger multi-season saves within browser storage limits.
 function encodeHistories(data){
  const athletes=[];
  for(const team of Object.values(data.schools||{}))for(const athlete of Object.values(team.athletes||{}))if(Array.isArray(athlete.history)&&athlete.history.length)athletes.push(athlete);
  if(!athletes.length)return data;
  const histories=athletes.map(a=>a.history),raw=ascii(JSON.stringify(histories)),encoded=compress15(raw);
  if(encoded.length>=raw.length)return data;
  data.__trainingHistories={version:2,data:encoded};
  athletes.forEach((athlete,index)=>{athlete.history={__historyIndex:index}});
  return data;
 }
 function decodeHistories(data){
  if(!data.__trainingHistories)return data;
  if(![1,2].includes(data.__trainingHistories.version))throw Error('Unsupported training history encoding');
  const histories=JSON.parse((data.__trainingHistories.version===1?decompress:decompress15)(data.__trainingHistories.data));
  for(const team of Object.values(data.schools||{}))for(const athlete of Object.values(team.athletes||{})){
   const index=athlete.history?.__historyIndex;
   if(Number.isInteger(index)){if(!Array.isArray(histories[index]))throw Error('Invalid training history');athlete.history=histories[index]}
  }
  delete data.__trainingHistories;
  return data;
 }
 function releaseUnacceptedOffers(offers){
  return (offers||[]).reduce((sum,offer)=>{
   if(offer.status!=='pending')return sum;
   offer.status='expired';
   return sum+(Number(offer.amount)||0);
  },0);
 }
 function repairArchivedRecruiting(x){
  const ai=x.recruitAI;
  // Legacy saves carried each prior pending offer into the active annual ledger.
  for(const cohort of ai?.archive||[])for(const [id,old] of Object.entries(cohort.teams||{})){
   const released=releaseUnacceptedOffers(old.offers);
   if(!released)continue;
   const years=ai.teams?.[id]?.years||{};
   for(const year of Object.keys(years))years[year]+=released;
  }
  return x;
 }
 let playtestWorld;
 const inPlaytest=typeof WorkerGlobalScope!=='undefined'&&window===self;
 const defaultsKey='sd.profile.defaults.v1';
 function defaults(){
  try{return JSON.parse(localStorage.getItem(defaultsKey))||{}}catch{return {}}
 }
 function freshProfiles(){
  if(inPlaytest||gameStorage!==localStorage)return {};
  const edits=defaults();
  for(const [team,coaches] of Object.entries(edits.profileCoaches||{})){
   for(const [id,edit] of Object.entries(coaches)){
    if(id==='head'&&window.SchoolOffice?.headAt(team,start)?.id==='player')window.SchoolOffice.editHeadAbility(team,start,edit.ability);
    const key=team+':'+(id==='head'?'player':id);
    (edits.research??={})[key]=researchValues(edit.levels);
   }
  }
  return edits;
 }
 function developmentTrait(a,k){
  return a.developmentTraits?.[k]??(hash('development|'+k+'|'+(a.personId||a.id))%10000)/10000;
 }
 function baseFactor(a,event){
  const b=a.baseAttributes;
  if(!b)return 1;
  const distance=parseInt(event,10),speed=distance<=100?.55:distance>=500?.15:.35;
  return 1-.0002*(speed*((b.speed??50)-50)+(.7-speed)*((b.endurance??50)-50)+.3*((b.technique??50)-50));
 }
 function initialAttributes(x,p){
  const id=preferenceId(p),traits=x.profileTraits?.[id],base=x.profileBase?.[id];
  return {...(base?{baseAttributes:{...base}}:{}),...(traits?structuredClone(traits):{})};
 }
 function editAttributes(person,traits,team,state={},affinity){
  const x=load(),id=preferenceId(person);
  if(traits)(x.profileTraits??={})[id]=structuredClone(traits);
  if(affinity!==undefined)affinityRecord(x,person,team).score=affinity;
  for(const [school,club] of Object.entries(x.schools)){
   for(const a of Object.values(club.athletes||{})){
    if(preferenceId(a)!==id)continue;
    if(traits)Object.assign(a,initialAttributes(x,a));
    if(school!==team)continue;
    for(const [k,v] of Object.entries(state)){
     if(k==='health')a.health??={stage:'fit',events:[]};
     if(typeof v==='object')a[k]={...a[k],...v};else a[k]=v;
    }
    if(state.loyalty!==undefined){
     const rec=Object.values(x.commitments?.[school]||{}).find(p=>p.id===a.id);
     if(rec)rec.loyalty=state.loyalty;
    }
   }
  }
  save(x);
 }
 function researchValues(levels){
  return Object.fromEntries(Object.entries(levels).map(([k,n])=>[k,-160*Math.log(1-n/100)]));
 }
 // Older transfer pools could lack an entry date, including subsequent transfers.
 // Restore the eligibility metadata without touching historic results or awards.
 function repairTransferDates(x){
  for(const [team,people] of Object.entries(x.commitments||{}))for(const p of Object.values(people||{})){
   if(typeof p?.transferFrom!=='string'||!p.transferFrom||!Number.isInteger(p.entryYear)||p.entryYear<1000||p.entryYear>9999)continue;
   const athlete=x.schools?.[team]?.athletes?.[p.id];
   const match=athlete&&p.arrivalOn&&athlete.arrivalOn===p.arrivalOn;
   p.entryDate??=(match&&athlete.entryDate)||p.entryYear+'-09-01';
   if(match)athlete.entryDate??=p.entryDate;
  }
  return x;
 }
 function load(){if(inPlaytest&&playtestWorld)return playtestWorld;try{let x=JSON.parse(gameStorage.getItem(key));if(x?.version===1)return repairTransferDates(repairArchivedRecruiting(unpack(decodeHistories(decodePeople(expandSections(x))))))}catch{}return {...freshProfiles(),version:1,date:start,schools:Object.fromEntries(schoolIds.map(id=>[id,{trained:[],rested:[]}]))}}
 function serialize(x=load()){const data=encodeHistories(encodePeople(pack(x))),plain=JSON.stringify(data);return plain.length>4000000?JSON.stringify(compactSections(data)):plain}
 function save(x){if(inPlaytest){playtestWorld=x;return}gameStorage.setItem(key,serialize(x))}
 function rest(date){let y=Number(date.slice(0,4)),d=new Date(Date.UTC(y,7,24,12));d.setUTCDate(d.getUTCDate()+(8-d.getUTCDay())%7);let first=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);return date===first||date===d.toISOString().slice(0,10)}
 function summer(date){return date.slice(5)>='06-15'&&date.slice(5)<'09-14'}
 function trainingSeasonScale(date){return summer(date)?1:.25}
 function hash(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
 function planTraining(team,date,id=null){
  const x=load(),club=x.schools[team],a=club?.athletes?.[id];
  if(!club||date!==x.date||rest(date)||(x.activeSchool||'demo')!==team)return false;
  const previous=club.tutors?.date===date?club.tutors.ids:[];
  const hours=club.preparation?.date===date?club.preparation.hours:0;
  if(id?(!a||["out","rehab"].includes(a.health?.stage)||!eligible(a,date,loadRecruitMember(team,id))||previous.includes(id)):hours>=10)return false;
  const ledger='swim-dynasty-coach-hours-v3',old=gameStorage.getItem(ledger);
  if(!CoachEnergy.spend(date,2,{split:false,kind:id?'tutor':'preparation',context:{athlete:a,world:x},keep:CoachEnergy.trainingHours}))return false;
  if(id)club.tutors={date,ids:[...previous,id],workers:{...(previous.length?club.tutors.workers:{}),[id]:CoachEnergy.lastWorker()}};
  else club.preparation={date,hours:hours+2};
  try{save(x)}catch(error){if(old===null)gameStorage.removeItem(ledger);else gameStorage.setItem(ledger,old);throw error}
  return true;
 }
 function loadRecruitMember(team,id){
  return JSON.parse(gameStorage.getItem('swim-dynasty-recruit-v2')||'{}').members?.[team]?.[id];
 }
 function phaseFor(a){
  const age=a.trainingAge??a.history.filter(w=>!w.rest).length;
  if(age<10&&(!a.openingYear||['Freshman','Fr.','1st Year'].includes(a.openingYear)||a.entryDate))return 'adapt';
  if(a.breakWeeks>0)return 'break';
  const cycle=age+hash('cycle'+a.id)%32,slot=cycle%32;
  const roll=hash(a.id+'phase'+Math.floor(cycle/32))%100;
  return slot<8&&roll<65?'plateau':slot>=8&&slot<13&&roll<50?'break':'normal';
 }
 function chooseTrainingLoad(team,date,choice){
  const x=load(),club=x.schools[team];
  if(!club||date!==x.date||(x.activeSchool||'demo')!==team||!['standard','increased'].includes(choice))return false;
  if((club.trainingLoad??'standard')===choice)return true;
  club.trainingLoad=choice;
  for(const a of Object.values(club.athletes||{})){
   // A new default starts a fresh review block only for swimmers following it.
   if(a.trainingChoice||club.trainingPlan==='adaptive'&&a.observations?.recommendation)continue;
   delete a.planCycle;
  }
  save(x);
  return true;
 }
 function chooseTraining(team,date,id,choice){
  const x=load(),a=x.schools[team]?.athletes?.[id];
  if(!a||date!==x.date||(x.activeSchool||'demo')!==team||!['','recover','standard','technique','push'].includes(choice))return false;
  if(a.trainingChoice!==choice){a.trainingChoice=choice;delete a.planCycle}
  save(x);return true;
 }
 function developmentPlan(a){
  const o=a.observations;
  if(o?.recommendation)return o.recommendation;
  if(!o||o.weeks<6)return 'standard';
  if(o.strain>0.65||o.feedback==='tired')return 'recover';
  if(o.tests&&o.progress<.00007)return 'technique';
  return o.tests>=2&&o.strain<.32&&o.progress>.00013?'push':'standard';
 }
 function recoveryProfile(c){
  const a=c.ability||{},key=c.researchIdentity||c.marketKey||c.sourceId||c.id;
  return {management:Math.min(120,a.recovery??((a.management??75)+(a.training??75))/2),
   prevention:a.prevention??(hash('prevention|'+key)%5===0)};
 }
 function coachingStyle(team,date,club){
  const head=window.SchoolOffice?.headAt?.(team,date);
  return club?.raceStyle||head?.ability?.raceStyle||head?.raceStyle||['title','growth','cautious','flex'][hash('style|'+team+'|'+(head?.id||'player'))%4];
 }
 function raceDecision(a,club,x,date,team){
  const office=window.SchoolOffice,year=seasonOf(date);
  const style=coachingStyle(team,date,club);
  const record=office?.get?.(team,year);
  const target=office?.contractAt?.(team,date)?.rank??record?.contract?.rank;
  const rank=record?.observations?.slice().reverse().find(o=>o.date<=date&&o.rank)?.rank;
  const pressure=Number(!!record?.replacementSearch)+Math.min(1,(record?.concerns||[]).filter(c=>!c.resolved).length*.35)
   +Math.min(1,Math.max(0,((rank||target||0)-(target||rank||0))/4));
  const stakes=(target<=3?.16:target<=8?.08:0)+Math.min(.24,pressure*.16);

  const times=b=>{
   const best={};
   for(const m of b.marks||[])if(m.date<=date&&m.seconds>0&&!m.flag&&(!m.course||m.course==='SCY')&&(!m.relay||m.relayLeadOff))
    best[m.event]=Math.min(best[m.event]??Infinity,m.seconds);
   return best;
  };
  const rivals=Object.values(club.athletes).filter(b=>b!==a&&eligible(b,date,null)&&!['out','rehab'].includes(b.health?.stage)).map(times);
  let need=0;
  for(const [event,t] of Object.entries(times(a))){
   const sorted=rivals.map(b=>b[event]??Infinity).sort((l,r)=>l-r);
   if(sorted[2]<t)continue;
   const gap=(sorted[2]??Infinity)/t-1;
   need=Math.max(need,Math.min(1,gap*40));
  }
  const importance=date.slice(5)>='03-01'?1:.65;
  const willingness=swimmerPreferences(a,x).swimming/100;
  const risk=(a.health?.risk||0)+.55*(a.observations?.strain||0)+a.fatigue/200+.25*(a.health?.flags||0);
  const bias=({title:.32,growth:-.16,cautious:-.32,flex:0})[style]??0;
  const incentive=importance*(.22+.42*need+.7*willingness+stakes*(style==='flex'?1.5:1)+bias);
  return {style,target,rank,pressure,importance,need,willingness,risk,incentive,go:incentive>risk};

 }
 function staffCare(team,date,respond=true,policy){
  const x=load(),club=x.schools[team];
  if(!club||x.date!==date||rest(date)||(x.activeSchool||'demo')!==team)return;
  const staff=skillStaff(team,date);
  const rank=c=>recoveryProfile(c).management+(recoveryProfile(c).prevention?20:0);
  staff.sort((a,b)=>rank(b)-rank(a));
  for(const a of Object.values(club.athletes||{})){
   if(!eligible(a,date,null))continue;
   const h=a.health;
   const profile=recoveryProfile(staff[0]||{});
   const accuracy=Math.min(.97,.42+profile.management/240+(profile.prevention?.12:0));
   const read=hash([x.retentionSeed??x.recruitAI?.outsideSeed??1,a.personId||a.id,date,'read'].join('|'))/4294967296;
   const warning=h?.stage==='warning',strain=a.observations?.strain||0;
   const alert=warning?read<accuracy+.07*(h.signals||0):h?.stage==='fit'&&strain>.5&&read<(1-accuracy)*.026;
   const peak=date.slice(5)>='02-01'&&date.slice(5)<='03-25';
   const plan=policy||club.raceCare||'adaptive';
   const decision=peak&&alert&&plan==='adaptive'?raceDecision(a,club,x,date,team):null;
   const race=peak&&(plan==='race'||decision?.go);
   if(decision&&respond&&h.checked!==date)h.decision={...decision,date};
   if(respond&&h&&h.checked!==date){
    h.checked=date;
    if(warning||alert){
     if(warning&&alert&&race){h.overrideBy=rootHead(team,date);h.overrideOn=date}
     if(alert)h.flags=(h.flags||0)+1;
     h.events.push({date,stage:'screen',reason:!alert?'miss':!warning?'false':race?'race':'reduce'});
    }
   }
   const kind=respond&&alert&&!race?'prevention':respond&&['out','rehab','return'].includes(h?.stage)?'rehab':
    (a.planCycle?.weeks===7&&!['out','rehab'].includes(h?.stage))?'analysis':null;
   if(!kind||a.session?.date===date)continue;
   const n=kind==='prevention'?2:1;
   const worker=CoachEnergy.pick(date,kind,n,{athlete:a,world:x});
   const coach=worker&&CoachEnergy.spend(date,n,{worker,keep:24,kind,split:false})&&staff.find(c=>c.worker===worker);
   if(!coach&&kind==='prevention'&&warning){h.noTime=true;h.events.push({date,stage:'capacity',reason:'no-time'})}
   if(coach)a.session={date,kind,coach:coach.worker,...recoveryProfile(coach)};
  }
  save(x);
 }
 function healthWeek(a,date,context){
  const h=a.health??={stage:'fit',events:[]};
  const session=a.session?.date===date?a.session:null;
  const draw=k=>hash([context.x.retentionSeed??context.x.recruitAI?.outsideSeed??1,a.personId||a.id,date,k].join('|'))/4294967296;
  const enter=(stage,weeks,reason)=>{h.stage=stage;h.left=weeks;h.events.push({date,stage,reason})};
  const out=(reason,severe=false)=>{
   const weeks=severe?12:2+Math.floor(draw('duration')*5);
   if(severe){
    const {x,id}=context;
    const recruit=Object.values(x.commitments?.[id]||{}).find(r=>r.id===a.id);
    const loss=h.overrideBy?18:h.noTime?12:10;
    a.loyalty=Math.max(0,(recruit?.loyalty??a.loyalty??100)-loss);
    if(recruit)recruit.loyalty=a.loyalty;
    creditIncident(x,id,a.id,date,h.overrideBy?'risk-override':h.noTime?'care-shortage':'major-injury',h.overrideBy||rootHead(id,date));
   }
   h.grade=severe?'major':weeks>=4?'moderate':'minor';
   enter('out',weeks,reason);
   Object.assign(h.events.at(-1),{grade:h.grade,signals:h.signals||0,accountability:severe?(h.overrideBy?'override':h.noTime?'capacity':h.checked?'miss':'unchecked'):undefined});
   h.signals=0;h.flags=0;h.risk=0;h.prior=(h.prior||0)+1;
  };
  const stress=Math.max(0,(a.observations?.strain??.45)-.45)+Math.max(0,a.fatigue-60)/80;
  const care=session&&session.kind!=='analysis'?Math.min(.95,session.management/140+(session.prevention?.23:0)):0;
  const recovery=developmentTrait(a,'recovery');
  const exposed=h.stage==='warning'&&!care&&stress>=.14;
  h.risk=exposed?Math.min(1.5,(h.risk||0)+.08+.49*stress+.12*(1-recovery)+Math.min(.12,(h.prior||0)*.04)):
   Math.max(0,(h.risk||0)-.05-.08*recovery-.32*care);
  const peak=date.slice(5)>='02-01'&&date.slice(5)<='03-25';
  const limited=['out','rehab'].includes(h.stage);
  const taper=session?.kind==='prevention';
  const prep=a.meetPrep??={form:65,ready:65};
  prep.ready=.72*prep.ready+.28*(limited?15:taper?46:peak?92:68);
  prep.form=.6*prep.form+.4*(limited?30:Math.max(20,83-35*stress-15*h.risk+(taper?10:0)));
  prep.peak=peak;
  if(h.stage==='fit'){
   if(draw('accident')<.00045)out('accident');
   else if(draw('warning')<.003+stress*.019+(a.observations?.progress<0?.004:0)){delete h.overrideBy;delete h.overrideOn;delete h.noTime;h.signals=0;h.flags=0;enter('warning',3,'strain')}
  }else if(h.stage==='warning'){
   h.signals=care||stress<.14?0:(h.signals||0)+1;
   if(h.signals>=3&&h.risk>=1)out('persistent',true);
   else if(draw('injury')<(.07+stress*.13+.045*h.risk)*(1-care))out('strain');
   else if(--h.left<=0||care&&draw('resolve')<care)enter('fit',0,care?'managed':'cleared');
  }else if(h.stage==='return'&&draw('relapse')<.042*(1-care))out('relapse');
  const stage=h.stage;
  if(stage==='out'||stage==='rehab'){
   a.fatigue=Math.max(0,a.fatigue-12);
   a.history.push({date,rest:false,medical:stage,delta:stage==='out'?(h.grade==='major'?-.00075:-.00046):-.00004,fatigue:a.fatigue});
   if(--h.left<=0)stage==='out'?enter('rehab',h.grade==='major'?(care>.5?4:6):care>.5?2:3,'recovery'):enter('return',5,'return');
   return true;
  }
  if(stage==='return'&&--h.left<=0)enter('fit',0,'cleared');
  return false;
 }
 function reviewTraining(a,o,cycle,context,date){
  const {staff,x,id}=context,S=window.DynastySkills;
  const coach=staff.find(c=>c.worker===a.session?.coach)||staff.find(c=>c.assignment!=='recruiting'&&c.worker!=='head')||staff[0];
  const key=S?.identity?.(id,coach)||coach.id;
  const domain=a.skillFocus||a.marks?.find(m=>m.event.startsWith('100 '))?.event.slice(4);
  const knowledge=domain&&S?.knowledge?S.knowledge(x,[key],domain):0;
  const rapport=a.coachBonds?.[key]||0;
  const accuracy=Math.min(.96,.28+(coach.ability?.training??75)/300+knowledge*.002+rapport*.002+Math.min(.12,o.tests*.015));
  const noise=k=>((hash([x.retentionSeed??x.recruitAI?.outsideSeed??1,key,a.id,date,k].join('|'))%10001)/5000-1)*(1-accuracy);
  const strain=o.strain+.34*noise('load')+(o.feedback==='tired'?.05:0);
  const progress=cycle.sum/cycle.weeks;
  const estimate=progress+.00012*noise('test');
  const scores=o.planScores??={};
  const prior=scores[cycle.plan];
  const adjusting=a.history.slice(-9).some(w=>w.phase==='adapt')||o.weeks<=10;
  if(!adjusting)scores[cycle.plan]=prior==null?estimate:.45*prior+.55*estimate;
  o.reducedBlocks=cycle.plan==='recover'?(o.reducedBlocks||0)+1:0;
  let next='standard';
  if(cycle.plan==='recover'){
   if(strain>.77||estimate<0||scores.standard!=null&&scores.recover>scores.standard+.00002&&o.reducedBlocks<3)next='recover';
  }else if(cycle.plan==='push'){
   if(strain>.68||estimate<0)next='recover';
   else if(estimate>=(scores.standard??.0001)&&strain<.55)next='push';
  }else if(strain>.92||estimate<0&&!adjusting||strain>.6&&estimate<.0001)next='recover';
  else if(estimate<.00007)next='technique';
  else if(strain<.36&&estimate>.00013)next='push';
  if(cycle.plan==='standard'&&scores.recover>scores.standard+.00004&&strain>.55)next='recover';
  o.review={date,plan:cycle.plan,weeks:cycle.weeks,progress,estimate,strain,coach:key,accuracy,next};
  o.recommendation=next;
 }
 // Scale only the incremental benefit. A missing assignment in an older save
 // retains the original treatment, including its training load.
 function tutorEffect(a,context,date){
  if(!context)return 1;
  const {x,id,staff}=context,plan=x.schools[id]?.tutors;
  const worker=plan?.date===date&&plan.workers?.[a.id];
  const coach=staff.find(c=>c.worker===worker),S=window.DynastySkills;
  if(!coach||!S)return 1;
  const key=S.identity(id,coach),domain=a.skillFocus||a.marks?.find(m=>m.event?.startsWith('100 '))?.event.slice(4);
  const knowledge=domain?S.level(x.research?.[key]?.[domain]):0;
  const rapport=a.coachBonds?.[key]??0;
  const training=Math.min(140,coach.ability?.training??75);
  const adaptation=developmentTrait(a,'adaptation');
  const match=domain?S.fit(a,domain):1;
  const factor=1+(training-75)*.005+knowledge*.003+rapport*.002+(adaptation-.5)*.4+(match-1)*.25;
  return Math.max(.55,Math.min(1.65,factor));
 }
 function step(a,date,isRest,quality=1,prepared=0,tutor=false,adaptive=false,context=null){
  if(a.history.some(r=>r.date===date))return;
  window.DynastySkills?.recover?.(a,date,isRest);
  if(isRest){a.fatigue=Math.round(a.fatigue*.5);a.history.push({date,rest:true,delta:0,fatigue:a.fatigue});return}
  if(context&&healthWeek(a,date,context))return;
  const n=hash(a.id+'|'+date),phase=phaseFor(a);
  a.trainingAge=(a.trainingAge??a.history.filter(w=>!w.rest).length)+1;
  const scale=summer(date)?1:.58,planning=prepared/(6+prepared);
  const trait=k=>developmentTrait(a,k);
  const potential=trait('potential'),fit=trait('adaptation'),recovery=trait('recovery');
  const o=a.observations??={weeks:0,tests:0,strain:0,progress:0};
  // Preparation changes coaching quality. The team default uses the existing
  // swimmer plan, so a manual or reviewed choice never stacks with team load.
  const teamPlan=context?.x.schools[context.id]?.trainingLoad==='increased'?'push':'standard';
  const plan=(a.session?.date===date&&a.session.kind!=='analysis'?'recover':null)||
   a.trainingChoice||(adaptive?o.recommendation:null)||teamPlan;
  const cycle=a.planCycle??={plan,weeks:0,sum:0};
  const easy=plan==='recover',technical=plan==='technique',push=plan==='push';
  const load=1+(tutor?.10:0)+(push?.13:easy?-.42:technical?-.24:0);
  const overload=Math.max(0,load-.57-.54*fit-.44*recovery);
  const response=.000065+.00023*potential;
  const pace=phase==='adapt'?((hash(a.id+'adapt')%140)-80)/100:phase==='plateau'?.12:phase==='break'?2.15:1;
  const tutorFactor=tutor?tutorEffect(a,context,date):1;
  const support=tutor?tutorFactor*(phase==='adapt'||phase==='plateau'?.9:.33):0;
  const effort=(response+(n%81-40)/1e6)*(1-Math.min(a.fatigue,80)/175)*scale;
  const multiplier=quality*(window.DynastySkills?.readiness?.(a)??1)*(1+.38*planning);
  const stimulus=pace+support+(technical?.16:0);
  const gain=effort*stimulus*(stimulus<0?1/multiplier:multiplier)*(easy?.64:push?1.2:technical?.88:1);
  const delta=gain-.00054*overload*overload-.00009*Math.max(0,.32-fit);
  o.weeks++;
  const strain=Math.max(0,Math.min(1,.7*(1-recovery)+.3*(1-fit)+.4*(load-1)+(n%101-50)/240));
  o.strain+= (strain-o.strain)/Math.min(6,o.weeks);
  if(o.weeks%8===0){
   const block=a.history.slice(-9).filter(w=>!w.rest).slice(-7);
   o.progress=(block.reduce((s,w)=>s+w.delta/(w.scale||trainingSeasonScale(w.date)),0)+delta/scale)/8;
   o.tests++;o.testDate=date;
  }
  if(tutor||a.mind?.talk===date){
   o.feedback=strain>.68?'tired':strain<.3?'fresh':'stable';o.talkDate=date;
  }else if(o.talkDate&&Date.parse(date)-Date.parse(o.talkDate)>28*86400000)delete o.feedback;
  o.plan=plan;
  cycle.weeks++;cycle.sum+=delta/scale;
  if(cycle.weeks===8){
   if(context&&a.session?.date===date&&a.session.kind==='analysis')reviewTraining(a,o,cycle,context,date);
   else delete o.recommendation;
   if(a.trainingChoice==='recover'||a.trainingChoice==='push')delete a.trainingChoice;
   delete a.planCycle;
  }
  a.breakWeeks=Math.max(0,(a.breakWeeks||0)-1);
  if(tutor&&phase==='plateau'&&hash(a.id+'resolve'+date)%100<35*tutorFactor)a.breakWeeks=4;
  a.fatigue=Math.min(80,Math.max(0,a.fatigue+1+n%5-planning*2+(load-1)*5+1-2*recovery));
  a.history.push({date,rest:false,delta,scale,phase,tutor,...(tutor?{tutorFactor}:{}),plan,fatigue:a.fatigue});
 }
 function register(pack){if(!pack||!(schoolIds.includes(pack.id)||pack.id==='demo')||!Array.isArray(pack.roster))return;let x=load(),team=x.schools[pack.id]??={trained:[],rested:[]};team.athletes??={};if(pack.id==='demo'&&!team.calendar)team.calendar=[...(x.schools.virginia?.calendar||[])];team.baselineVersion=1;if(!team.bundleTransferFunding&&window.CoachFinance){team.baselineAwards=CoachFinance.rosterAid({...pack,history:pack.history||pack.results});for(const p of pack.commitments||[])if(p.entryYear===2027){const amount=CoachFinance.fixedRecruitAid(p);team.baselineAwards['fixed-'+(p.athleteId||p.name)]={amount,legacyAmount:amount}}}team.fixedRecruits=(pack.commitments||[]).filter(p=>p.entryYear===2027).map(p=>({id:'fixed-'+(p.athleteId||p.name),name:p.name,locationState:p.locationState,entryDate:'2027-09-01',marks:(p.openingEvidence?.marks||[]).filter(m=>m.date&&m.date<=start&&(!m.relay||m.relayLeadOff)&&!m.flag&&(!m.course||m.course==='SCY'))}));const baseline={};for(const m of pack.history||pack.results||[]){if(!m.id||!m.event||!m.date||m.date>start||m.flag||(m.relay&&!m.relayLeadOff)||(m.course&&m.course!=='SCY')||!Number.isFinite(m.seconds)||m.seconds<=0)continue;const key=m.id+'|'+m.event;if(!baseline[key]||baseline[key].seconds>m.seconds)baseline[key]=m}const byPerson={};for(const m of Object.values(baseline))(byPerson[m.id]??=[]).push({event:m.event,date:m.date,seconds:m.seconds,course:'SCY',relay:!!m.relay,relayLeadOff:!!m.relayLeadOff});for(const p of pack.roster){if(p.discipline!=='swimming'||!p.id)continue;let a=team.athletes[p.id]??={...initialAttributes(x,p),skills:{...x.profileSkills?.[preferenceId(p)]},id:p.id,name:p.name,fatigue:10+hash(p.id)%11,history:[]};a.openingYear=p.year||a.openingYear;a.locationState=p.locationState??a.locationState;if(byPerson[p.id]?.length)a.marks=byPerson[p.id];let dates=team.calendar||[...(team.trained||[]).map(date=>({date,rest:false})),...(team.rested||[]).map(date=>({date,rest:true}))].sort((a,b)=>a.date.localeCompare(b.date));for(const d of dates)if(eligible(a,d.date,null))step(a,d.date,d.rest)}save(x)}
 function commit(team,person,terms,date){if(!team||!person?.id||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid commitment');let x=load(),id=String(person.id);if(Object.entries(x.commitments||{}).some(([s,v])=>s!==team&&v[id]))throw Error('Candidate already committed');x.commitments??={};x.commitments[team]??={};const marks=(person.marks||[]).filter(m=>m.date&&m.date<=date&&(!m.relay||m.relayLeadOff)&&!m.flag&&(!m.course||m.course==='SCY')&&Number.isFinite(m.seconds)&&m.seconds>0).map(m=>({event:m.event,date:m.date,seconds:m.seconds,course:'SCY',kind:m.kind,sourceEvent:m.sourceEvent,sourceCourse:m.sourceCourse,sourceSeconds:m.sourceSeconds,conversionFactor:m.conversionFactor,conversionMethod:m.conversionMethod,conversionSource:m.conversionSource,url:m.url,dateEvidence:m.dateEvidence,crosscheckUrl:m.crosscheckUrl,relay:!!m.relay,relayLeadOff:!!m.relayLeadOff,leadOffEvidence:m.leadOffEvidence}));x.commitments[team][id]={id:'recruit-'+id,personId:id,ranking2028:person.ranking2028,name:person.name,profile:person.profile,datahubProfile:person.datahubProfile,locationState:person.locationState,entryYear:person.entryYear||2028,entryDate:(person.entryYear||2028)+'-09-01',committedOn:date,fullCost:terms.cost||undefined,aid:(terms.cost||0)*(terms.percent||0)/100,marks};addCommitmentAffinity(x,x.commitments[team][id],team);if(x.recruitAI&&window.RecruitSeasonAI)window.RecruitSeasonAI.playerCommitted(x,id);save(x)}
 function revokeCommitment(team,id,date,club){let x=load(),p=x.commitments?.[team]?.[id];if(!p||date!==x.date||flipLocked(p,date))throw Error('Commitment cannot be revoked');releaseFlipOffers(x,p);x.revokedCommitments??={};x.revokedCommitments[team]??=[];x.revokedCommitments[team].push({...p,revokedOn:date});delete x.commitments[team][id];if(x.recruitAI?.decisions)delete x.recruitAI.decisions[id];if(x.recruitSolo?.decisions)delete x.recruitSolo.decisions[id];x.schoolTrust??=[];x.schoolTrust.push({team,date,kind:'revoked',personId:String(id),name:p.name,club:club||null,coach:rootHead(team,date)});save(x);return p}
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
 function firstTeamSeason(p){return p.arrivalOn?seasonOf(p.arrivalOn):Number(p.entryYear)}
 function seasonOf(date){return Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0)}
 function preferenceId(person){
  return String(person?.personId??person?.id??person).replace(/^(?:(?:fixed|recruit)-)+/,'');
 }
 function swimmerPreferences(person,world){
  const id=preferenceId(person),sample=key=>hash('swimmer-preference|'+id+'|'+key)/4294967296;
  const edited=(world??load()).profilePreferences?.[id];
  if(edited)return {...edited};
  const raw=['academics','swimming','aid'].map(key=>.05+sample(key)**2);
  const total=raw.reduce((a,b)=>a+b,0),academics=10+Math.floor(70*raw[0]/total),swimming=10+Math.floor(70*raw[1]/total);
  const region=5+Math.floor(26*sample('region')**2),remaining=1-region/100;
  const academicWeight=Math.round(academics*remaining),swimmingWeight=Math.round(swimming*remaining);
  return {academics:academicWeight,swimming:swimmingWeight,aid:100-region-academicWeight-swimmingWeight,
   region,trainingShare:.55+.30*sample('training')};
 }
 function editSwimmerPreferences(person,preferences){
  const fields=['academics','swimming','aid','region'];
  if(fields.some(k=>!Number.isInteger(preferences[k])||preferences[k]<0||preferences[k]>100)||fields.reduce((n,k)=>n+preferences[k],0)!==100||!Number.isFinite(preferences.trainingShare)||preferences.trainingShare<0||preferences.trainingShare>1)throw Error('Invalid swimmer preferences');
  const x=load();(x.profilePreferences??={})[preferenceId(person)]={...preferences};save(x);
 }
 function editAthleteSkills(team,id,skills){
  const domains=window.DynastySkills?.domains||[];
  if(!domains.length||domains.some(k=>!Number.isFinite(skills[k])||skills[k]<0||skills[k]>100))throw Error('Invalid athlete skills');
  const x=load(),athlete=x.schools?.[team]?.athletes?.[id];if(!athlete)throw Error('Athlete not found');
  athlete.skills=Object.fromEntries(domains.map(k=>[k,skills[k]]));(x.profileSkills??={})[preferenceId(id)]={...athlete.skills};save(x);
 }
 function editRecruitSkills(person,skills){
  const domains=window.DynastySkills?.domains||[];
  if(!domains.length||domains.some(k=>!Number.isFinite(skills[k])||skills[k]<0||skills[k]>100))throw Error('Invalid athlete skills');
  const x=load(),id=preferenceId(person);(x.profileSkills??={})[id]=Object.fromEntries(domains.map(k=>[k,skills[k]]));save(x);
 }
 function editSwimmerBase(person,base){
  const keys=['endurance','speed','technique'];
  if(!Object.keys(base).length||Object.keys(base).some(k=>!keys.includes(k)||!Number.isFinite(base[k])||base[k]<0||base[k]>100))throw Error('Invalid swimmer base ability');
  const x=load(),id=preferenceId(person),prior=x.profileBase?.[id]||{},revisions={...prior.revisions};for(const k of Object.keys(base))revisions[k]=(revisions[k]||0)+1;(x.profileBase??={})[id]={...prior,...base,revisions};for(const club of Object.values(x.schools))for(const a of Object.values(club.athletes||{}))if(preferenceId(a)===id)a.baseAttributes={...x.profileBase[id]};save(x);
 }
 function editCoachResearch(identity,levels){
  const domains=window.DynastySkills?.domains||[];
  if(!identity||!domains.length||domains.some(k=>!Number.isFinite(levels[k])||levels[k]<0||levels[k]>=100))throw Error('Invalid research skill');
  const x=load();x.research??={};x.research[identity]=researchValues(levels);save(x);
 }
 function editCoachTemplate(team,id,ability,levels){const x=load();((x.profileCoaches??={})[team]??={})[id]={ability:{...ability},levels:{...levels}};save(x)}
 function applyProfileTemplates(edits){const x=load();for(const key of ['profilePreferences','profileSkills','profileBase','profileCoaches','profileTraits','recruitAffinity'])if(edits?.[key])x[key]=structuredClone(edits[key]);for(const team of Object.values(x.schools||{}))for(const athlete of Object.values(team.athletes||{})){Object.assign(athlete,initialAttributes(x,athlete));const skill=x.profileSkills?.[preferenceId(athlete)];if(skill)athlete.skills={...skill}}save(x)}
 const schoolStates=new Map(Object.entries({stanford:'CA',cal:'CA',usc:'CA',virginia:'VA',
  tennessee:'TN',texas:'TX',michigan:'MI',indiana:'IN',louisville:'KY','nc-state':'NC',
  florida:'FL',alabama:'AL','ohio-state':'OH',wisconsin:'WI',georgia:'GA',minnesota:'MN'}));
 const travelRegions=[
  'AK CA HI OR WA','AZ CO ID MT NM NV UT WY','IA IL IN KS MI MN MO ND NE OH SD WI',
  'AR LA OK TX','AL FL GA KY MS NC SC TN','DC DE MD VA WV','CT MA ME NH NJ NY PA RI VT'
 ].map(region=>new Set(region.split(' ')));
 function regionalFit(person,team,state,mode='near'){
  state??=schoolStates.get(team);
  const home=person?.locationState;
  const region=travelRegions.find(states=>states.has(home));
  if(!region||!travelRegions.some(states=>states.has(state)))return 0;
  if(mode==='neutral')return 0;
  if(mode==='mid')return home===state?-.15:region.has(state)?.5:-.35;
  if(mode==='far')return home===state?-.5:region.has(state)?-.15:.5;
  return home===state ? .5 : region.has(state) ? .15 : -.5;
 }
 // Compare best stroke-relative marks, not the depth of a particular school's roster.
 const strokePar={'50 Free':23,'100 Free':50,'200 Free':108,'500 Free':290,'1650 Free':990,
  '100 Breast':61,'200 Breast':133,'100 Back':54,'200 Back':117,'100 Fly':54,'200 Fly':119,'200 IM':121,'400 IM':259};
 function specialtyFit(x,p,team,date){
  const S=window.DynastySkills;
  if(!S?.knowledge||!x?.research||!p?.marks?.length)return 0;
  const weights={};
  for(const m of p.marks){
   if(!transferMark(m,date))continue;
   const d=m.event.split(' ')[1];
   weights[d]=Math.max(weights[d]||0,(strokePar[m.event]/m.seconds)**16);
  }
  const staff=skillStaff(team,date).map(c=>S.identity(team,c));
  const level=d=>S.knowledge(x,staff,d)/100;
  let sum=0,total=0;
  for(const [d,w] of Object.entries(weights)){
   sum+=w*(d==='IM'?['Free','Fly','Back','Breast'].reduce((n,k)=>n+level(k)/4,0):level(d));
   total+=w;
  }
  return total?sum/total:0;
 }
 function expectedDevelopment(x,team,date,person){
  const coaches=x?.recruitAI?.teams?.[team]?.coaches;
  const head=window.SchoolOffice?.headAt?.(team,date);
  const ability=head&&head.id!=='player'?head.ability?.training:coaches?.find(c=>c.role==='head')?.ability?.training;
  const assistants=coaches?.filter(c=>c.role!=='head')||[];
  const staff=assistants.length?assistants.reduce((n,c)=>n+(c.ability?.training??75),0)/assistants.length:75;
  const roster=Object.values(x?.schools?.[team]?.athletes||{}).filter(a=>eligible(a,date,null));
  // Fast teammates indicate the strength of the training environment, independently of the athlete's lineup.
  const depth=roster.filter(a=>a.marks?.some?.(m=>m.date<=date&&
   ((m.event==='100 Free'&&m.seconds<=50)||(m.event==='200 Free'&&m.seconds<=108)))).length;
  const base=Math.max(.1,Math.min(.95,.50+((ability??75)-75)*.008+(staff-75)*.004+Math.min(depth,12)*.018));
  return Math.min(1,base+.12*specialtyFit(x,person,team,date));
 }
 // Broad bands from the 2026 national undergraduate rankings. Unknown programs use a neutral baseline.
 const academicRatings={
  stanford:.85,
  cal:.72, michigan:.72, virginia:.72, usc:.72, florida:.72, texas:.72,
  wisconsin:.60, 'ohio-state':.60, georgia:.60, minnesota:.60,
  'nc-state':.46, indiana:.46,
  tennessee:.35, alabama:.35, louisville:.35
 };
 function academicFit(_person,team){
  return Object.hasOwn(academicRatings,team)?academicRatings[team]:.50;
 }
 function developmentEvidence(history,date){
  const recent=(history||[]).filter(h=>h.date<date&&!h.rest&&Number.isFinite(h.delta)).slice(-16);
  if(recent.length<8)return null;
  const target=.004/40;
  // Compare weeks in summer-equivalent units so each week uses its own season's benchmark.
  const midpoint=Math.floor(recent.length/2);
  const mean=rows=>rows.reduce((n,h)=>n+h.delta/(h.scale||trainingSeasonScale(h.date)),0)/rows.length;
  const blocks=[mean(recent.slice(0,midpoint)),mean(recent.slice(midpoint))];
  return blocks.every(n=>n<target)?Math.min(.008,(target-Math.max(...blocks))*40):0;
 }
 function concernWeight(w,issue){
  const priority=issue==='lineup'?w.swimming*(1-w.trainingShare)+.25*w.swimming:
   issue==='fatigue'?w.swimming*w.trainingShare+.55*w.academics:
   w.academics+.7*w.aid;
  return Math.min(1.6,.55+priority/55);
 }
 function ageConcern(x,team,a,date){
  const p=a.mind;
  if(!p?.issue||!p.since)return;
  const age=(Date.parse(date)-Date.parse(p.since))/604800000;
  if(!(age>=3&&age<8))return;
  const stage=Math.min(3,1+Math.floor((age-3)/2));
  if(p.assessed===p.since&&p.stage>=stage)return;
  const w=swimmerPreferences(a,x),weight=concernWeight(w,p.issue);
  const season=seasonOf(date);
  if(p.lossSeason!==season){p.lossSeason=season;p.loss=0}
  const prior=p.assessed===p.since?p.stage:0;
  const loss=Math.min(12-p.loss,Math.round(stage*2*weight)-Math.round(prior*2*weight));
  p.assessed=p.since;p.stage=stage;
  if(loss<=0)return;
  const recruit=Object.values(x.commitments?.[team]||{}).find(r=>r.id===a.id);
  a.loyalty=Math.max(0,(recruit?.loyalty??a.loyalty??100)-loss);
  if(recruit)recruit.loyalty=a.loyalty;
  p.loss+=loss;p.cumulativeLoss=(p.cumulativeLoss||0)+loss;
 }
 function transferLoyalty(p,athlete,date){
  const loyalty=p.loyalty??athlete?.loyalty??100;
  const missed=(athlete?.missedMajorMeets||[]).filter(day=>day<=date);
  return Math.min(100,loyalty+(missed.length===1?5:0));
 }
 function creditIncident(x,team,id,date,kind,coach=rootHead(team,date)){
  (x.schoolTrust??=[]).push({team,date,kind,personId:String(id),coach});
 }
 function baselineRecruit(a){
  const entryYear=a.entryDate?Number(a.entryDate.slice(0,4)):2027-grades[a.openingYear];
  return Number.isInteger(entryYear)?{id:a.id,name:a.name,entryYear,entryDate:a.entryDate??entryYear+'-09-01',
   marks:a.marks||[],annualBonus:a.annualBonus,locationState:a.locationState,loyalty:a.loyalty,transferIntentFor:a.transferIntentFor,retentionReviews:a.retentionReviews}:null;
 }
 function baselineAward(x,team,a,year,members){
  const estimate=x.schools[team].baselineAwards?.[a.id];
  const finance=window.CoachFinance;
  const award=estimate?finance.rosterAidAmount(estimate,members?.[a.id]):0;
  return Math.max(0,award+(finance?.baselineTransferAid(x,team,year,a.id)||0));
 }
 function registerTransferFunding(data){
  const x=load();
  if(Array.isArray(data.externalTransferPool))x.externalTransferPool=data.externalTransferPool;
  for(const s of data.schools||[]){
   const club=x.schools[s.id];
   if(!club)continue;
   const costs=data.schoolCosts?.[s.name];
   club.baselineAwards=CoachFinance.rosterAid(s,costs);
   const fixedById=new Map((club.fixedRecruits||[]).map(p=>[p.id,p]));
   for(const p of s.recruits2027||[]){
    const fixed=fixedById.get('fixed-'+p.id);
    if(fixed&&p.locationState)fixed.locationState=p.locationState;
    const amount=CoachFinance.fixedRecruitAid(p,costs);
    const fullCost=(p.locationState&&p.locationState===costs?.state?costs.resident:costs?.nonresident)||70000;
    club.baselineAwards['fixed-'+p.id]={amount,legacyAmount:amount,fullCost};
   }
   club.bundleTransferFunding=true;
  }
  save(x);
 }
 function discussRole(team,id,date,action,members={},baselineAid=0){
  const x=load(), season=seasonOf(date), club=x.schools[team], athlete=club?.athletes?.[id];
  if(x.date!==date||(x.activeSchool||'demo')!==team||!athlete||!eligible(athlete,date,members[id])||!['role','departure'].includes(action))
   throw Error('Conversation unavailable');
  const recruit=Object.values(x.commitments?.[team]||{}).find(p=>p.id===id);
  const entryYear=recruit?.entryYear??(athlete.entryDate?Number(athlete.entryDate.slice(0,4)):2027-grades[athlete.openingYear]);
  const year=date.slice(5)>='06-15'&&date.slice(5)<'07-13'?season:season+1;
  const log=(club.roleDiscussions??={});
  const record=(log[id]??={})[year]??={requests:0};
  const week=CoachEnergy.week(date);
  if(record.week===week||(action==='role'&&record.roleOn)||(action==='departure'&&
     (!Number.isInteger(entryYear)||(recruit??athlete).transferIntentFor===year||(recruit??athlete).retentionReviews?.[year]||
      record.answer==='accepted'||date>=year+'-07-13'||year>=entryYear+4||record.requests>=2||
      !Number.isFinite(baselineAid)||baselineAid<0)))
   throw Error('Conversation unavailable');
  const evidence=rosterEvidence(club,athlete,year+'-07-13');
  const prior=gameStorage.getItem('swim-dynasty-coach-hours-v3');
  try{
   if(!CoachEnergy.spend(date,action==='role'?1:2,{keep:rest(date)?0:CoachEnergy.trainingHours,split:false,kind:'roster'}))
    throw Error('Insufficient hours');
   record.week=week;
   if(action==='role'){
    record.roleOn=date;
    record.opportunity=evidence.opportunity;
   }else{
    record.requests++;
    if(record.requests>1)creditIncident(x,team,id,date,'transfer-pressure');
    const priorities=swimmerPreferences(recruit??athlete,x);
    const outlook=record.opportunity??evidence.opportunity;
    const swimming=priorities.swimming/100;
    const need=swimming*(priorities.trainingShare*(evidence.stagnation??0)*24+
     (1-priorities.trainingShare)*.32*(1-outlook));
    const chance=Math.min(.78,.04+.15*swimming+need+(100-transferLoyalty(recruit??athlete,athlete,date))*.006);
    const roll=hash((x.retentionSeed??x.recruitAI?.outsideSeed??1)+'|voluntary|'+team+'|'+id+'|'+year)/4294967296;
    record.answer=roll<chance?'accepted':'declined';
    if(record.answer==='accepted'){
     if(recruit)recruit.transferIntentFor=year;
     else record.source={id,name:athlete.name,entryYear,entryDate:athlete.entryDate??entryYear+'-09-01',
      marks:athlete.marks||[],aid:Math.max(0,baselineAid+(window.CoachFinance?.baselineTransferAid(x,team,year,id)||0))};
    }
   }
   save(x);
   return action==='role'?'discussed':record.answer;
  }catch(err){
   if(prior===null)gameStorage.removeItem('swim-dynasty-coach-hours-v3');else gameStorage.setItem('swim-dynasty-coach-hours-v3',prior);
   throw err;
  }
 }
 function recordRelationshipEffect(x,team,id,delta){
  const athlete=x.schools[team]?.athletes?.[id];
  const recruit=Object.values(x.commitments?.[team]||{}).find(p=>String(p.id)===String(id));
  // A shared experience changes two independent records. Neither score reads the other.
  if(delta)updateAffinity(affinityRecord(x,recruit??athlete??{id},team),delta);
  const before=recruit?.loyalty??athlete?.loyalty??100;
  const after=delta>0?Math.max(before,Math.min(95,before+delta)):Math.max(0,before+delta);
  if(athlete)athlete.loyalty=after;
  if(recruit)recruit.loyalty=after;
  return after-before;
 }
 function relationshipAction(team,id,date,action,finance={}){
  const x=load(), year=seasonOf(date), semester=date.slice(5)>='06-15'?1:2;
  if(x.date!==date||(x.activeSchool||'demo')!==team||!['talk','promise','support','team'].includes(action))throw Error('Relationship action unavailable');
  const club=x.schools[team], current=Object.values(club?.athletes||{}).filter(a=>eligible(a,date,finance.members?.[a.id]));
  const athlete=current.find(a=>String(a.id)===String(id));
  if(!current.length||(action!=='team'&&!athlete))throw Error('Swimmer unavailable');
  const records=(club.relationships??={});
  const term=records[year]??={people:{},teamEvents:{}};
  const record=term.people[id]??={talks:0};
  const week=CoachEnergy.week(date);
  const talk=action==='talk'||action==='promise';
  if((talk&&(record.week===week||record.talks>=4))||(action==='promise'&&record.promise)||
    (action==='support'&&record.support)||(action==='team'&&term.teamEvents[semester]))throw Error('Action limit');
  const hours=talk?1:action==='support'?2:4;
  const cost=action==='support'?2500:action==='team'?15000:0;
  const category=action==='team'?'teamBuilding':'athleteSupport';
  const keys=['swim-dynasty-coach-hours-v3',window.CoachFinance.key];
  const prior=keys.map(k=>gameStorage.getItem(k));
  let gain=0;
  try{
   if(!CoachEnergy.spend(date,hours,{group:action==='team',split:false,kind:'roster',context:{athlete,world:x},keep:rest(date)?0:CoachEnergy.trainingHours}))throw Error('Insufficient hours');
   if(cost&&!CoachFinance.spend(team,date,category,cost,CoachEnergy.assistantCount(),finance.aid,finance.reserved,finance.extra))throw Error('Insufficient budget');
   if(talk){
    gain=recordRelationshipEffect(x,team,id,[2,1,0,0][record.talks]);
    record.talks++;record.week=week;
    if(action==='promise')record.promise={date,status:'pending',coach:rootHead(team,date)};
   }else if(action==='support'){
    record.support=date;gain=recordRelationshipEffect(x,team,id,4);
   }else{
    term.teamEvents[semester]=date;
    for(const a of current){gain+=recordRelationshipEffect(x,team,a.id,2);a.teamMoraleOn=date}
   }
   if(action==='team'){for(const a of current)window.DynastySkills?.affect?.(a,4,0)}
   else if(gain>0&&x.schools[team].athletes[id])window.DynastySkills?.affect?.(x.schools[team].athletes[id],gain,gain/2);
   if(cost)adjustRecruitLedger(x,team,y=>y===year,cost);
   save(x);
   return {hours,cost,gain,participants:action==='team'?current.length:1};
  }catch(error){
   keys.forEach((k,i)=>prior[i]===null?gameStorage.removeItem(k):gameStorage.setItem(k,prior[i]));
   throw error;
  }
 }
 function recordMajorLineup(team,kind,date,ids,groups){
  if(!['conference','ncaa'].includes(kind))return;
  const x=load(), key=team+':'+seasonOf(date)+':'+kind;
  const settled=x.majorLineups??={};
  if(settled[key])return;
  const selected=new Set(), relaySelections=[];
  for(const {relay,entries} of groups){
   const swimmers=new Set(entries.filter(Boolean).map(String));
   for(const id of swimmers)selected.add(id);
   if(relay)relaySelections.push(swimmers);
  }
  const recruits=new Map(Object.values(x.commitments?.[team]||{}).map(p=>[String(p.id),p]));
  const roster=x.schools[team]?.athletes||{};
  for(const id of new Set(ids.map(String))){
   const cost=selected.has(id)?Math.min(3,relaySelections.filter(s=>!s.has(id)).length):5;
   const recruit=recruits.get(id), athlete=roster[id];
   const scale=selected.has(id)?1:concernWeight(swimmerPreferences(recruit??athlete??id,x),'lineup');
   if(athlete)window.DynastySkills?.affect?.(athlete,selected.has(id)?2-cost:-10*scale,selected.has(id)?3:-7*scale,selected.has(id)?null:'lineup',date);
   if(recruit)recruit.loyalty=Math.max(0,(recruit.loyalty??100)-cost);
   if(athlete&&!selected.has(id))(athlete.missedMajorMeets??=[]).push(date);
   if(athlete)athlete.lineupLoyaltyCost=(athlete.lineupLoyaltyCost||0)+cost;
   if(athlete&&!recruit)athlete.loyalty=Math.max(0,(athlete.loyalty??100)-cost);
   const promise=x.schools[team]?.relationships?.[seasonOf(date)]?.people?.[id]?.promise;
   if(promise?.status==='pending'&&promise.date<date){
    promise.status=selected.has(id)?'kept':'broken';
    if(athlete)window.DynastySkills?.affect?.(athlete,promise.status==='kept'?4:-8,0,promise.status==='kept'?null:'trust',date);
    const gain=recordRelationshipEffect(x,team,id,selected.has(id)?5:-7);
    if(window.PlaytestFocus===team)window.PlaytestTrace?.({kind:'promise-result',date,meet:kind,
     name:recruit?.name??athlete?.name??id,promisedOn:promise.date,status:promise.status,gain});
    if(promise.status==='broken')creditIncident(x,team,id,date,'broken-lineup-promise',promise.coach??rootHead(team,promise.date));
   }
  }
  settled[key]={date};
  save(x);
 }
 function signingDate(p){return (p.entryYear-1)+'-11-30'}
 function flipLocked(p,date){return p.entryYear===2027||!!p.signedOn||date>=signingDate(p)}
 function affinityRecord(x,p,team){
  const id=String(p.personId??p.id);
  return (((x.recruitAffinity??={})[id]??={})[team]??={score:50,calls:0});
 }
 function recruitAffinity(x,p,team){
  return x.recruitAffinity?.[String(p.personId??p.id)]?.[team]?.score??50;
 }
 function updateAffinity(record,change){
  record.score=Math.round(Math.max(0,Math.min(100,record.score+change))*10)/10;
 }
 function recordRecruitAffinityCall(x,p,team,quality=1){
  const record=affinityRecord(x,p,team);
  if(x.date)record.lastCallWeek=CoachEnergy.week?.(x.date)??x.date;
  const before=record.score;
  updateAffinity(record,4*Math.max(.35,Math.min(1.5,quality))*Math.exp(-record.calls/3));
  record.calls++;
  return {affinityBefore:before,affinityAfter:record.score};
 }
 const recruitTopics=['training','academics','lineup','aid'];
 function recruitConversation(x,p,team){
  return Object.fromEntries(Object.entries(x.recruitAffinity?.[String(p.personId??p.id)]?.[team]?.topics||{})
   .map(([topic,{count,reaction,signal,observedTotal,observedCount}])=>[topic,{count,reaction,signal,observedTotal,observedCount}]));
 }
 function suggestedRecruitTopic(x,p,team){
  const notes=recruitConversation(x,p,team);
  const strong=recruitTopics.find(topic=>notes[topic]?.signal==='strong'&&notes[topic].count===1);
  return strong??recruitTopics.find(topic=>!notes[topic])??
   [...recruitTopics].sort((a,b)=>notes[a].count-notes[b].count)[0];
 }
 function talkRecruitTopic(x,p,team,date,topic,quality,offerCall=null){
  const w=swimmerPreferences(p,x),fit=topic==='training'||topic==='lineup'?flipFit(x,p,team,date):{specialty:0,opportunity:.5};
  const priority={academics:w.academics,training:w.swimming*w.trainingShare,aid:w.aid,lineup:w.swimming*(1-w.trainingShare)};
  const salience=priority[topic]/Math.max(...Object.values(priority));
  const offer=p.preSigning?.offers?.[team];
  // Evaluate only the chosen subject. In particular, development scans the
  // team's coaches and roster; eagerly evaluating it for every call was costly.
  const substance=topic==='academics'?academicFit(p,team):topic==='training'?
   Math.min(1,expectedDevelopment(x,team,date)+.2*fit.specialty):topic==='lineup'?
   fit.opportunity:offer?.cost>0?.5+.5*offer.aid/offer.cost:.5;
  const record=affinityRecord(x,p,team),notes=record.topics??={};
  const prior=notes[topic]?.count??0;
  const signal=salience>=.75?'strong':salience>=.45?'moderate':'low';
  const reaction=prior>0&&signal!=='low'?'familiar':signal==='strong'?'engaged':signal==='moderate'?'curious':'reserved';
  const old=notes[topic]||{},callsBefore=record.calls||0;
  notes[topic]={...old,count:prior+1,reaction,signal};
  const effectiveness=(.55+.75*salience)*(.8+.3*substance)*Math.exp(-prior/3);
  const change=recordRecruitAffinityCall(x,p,team,quality*effectiveness);
  notes[topic].observedTotal=(old.observedTotal||0)+(change.affinityAfter-change.affinityBefore)*Math.exp((callsBefore+prior)/3);
  notes[topic].observedCount=(old.observedCount||0)+1;
  (record.callHistory??=[]).push({date,topic,reaction,...change,...(offerCall?{offerCall}:{})});
  return {topic,reaction,...change};
 }
 function recordManualAffinityCall(p,team,date,topic,quality){
  if(recruitingClosed(date))throw Error('招募暂停期 / Recruiting shutdown');
  if(!recruitTopics.includes(topic))throw Error('Choose a recruiting topic');
  const x=load(),result=talkRecruitTopic(x,p,team,date,topic,quality);
  save(x);
  return result;
 }
 function addCommitmentAffinity(x,p,team){
  const record=affinityRecord(x,p,team);
  if(record.committed)return;
  const before=record.score;
  updateAffinity(record,8);
  record.committed=true;
  record.commitmentGain={before,after:record.score};
  window.PlaytestTrace?.({kind:'commit-affinity',date:p.committedOn,team,id:p.personId??p.id,name:p.name,
   affinityBefore:before,affinityAfter:record.score});
 }
 function addContractAffinity(x,p,team,kind,year){
  const record=affinityRecord(x,p,team),key=kind+':'+year;
  const awards=record.contractAwards??={};
  if(!awards[key]){updateAffinity(record,8);awards[key]=true}
 }
 function flipFit(x,p,team,date){
  const arrival=p.entryDate??p.entryYear+'-09-01', school=x.schools?.[team];
  const roster=[...new Map([...Object.values(school?.athletes||{}),...(school?.fixedRecruits||[]),
   ...Object.values(x.commitments?.[team]||{})].map(swimmer=>[swimmer.id,swimmer])).values()]
   .filter(swimmer=>swimmer.id!==p.id&&eligible(swimmer,arrival,null));
  const marks={};
  for(const mark of p.marks||[])if(transferMark(mark,date))
   marks[mark.event]=Math.min(marks[mark.event]??Infinity,mark.seconds);
  const ranked=Object.entries(marks).map(([event,time])=>({
   event,rank:1+roster.filter(swimmer=>swimmer.marks?.some(m=>m.event===event&&transferMark(m,date)&&m.seconds<time)).length
  })).sort((a,b)=>a.rank-b.rank||a.event.localeCompare(b.event)).slice(0,3);
  const opportunity=ranked.length?ranked.reduce((sum,{rank})=>sum+Math.max(.1,1-(rank-1)/7),0)/ranked.length:.5;
  const specialty=specialtyFit(x,p,team,date);
  return {opportunity,specialty,ranked};
 }
 // Compare a recruit's events with the available NCAA field before judging
 // the depth chart. Weak events should not dominate merely because a school
 // has no specialist in that event.
 function recruitProjection(x,p,team,date){
  const arrival=p.entryDate??p.entryYear+'-09-01';
  function swimmers(id){const school=x.schools?.[id];return [...new Map([...Object.values(school?.athletes||{}),...(school?.fixedRecruits||[]),...Object.values(x.commitments?.[id]||{})].map(a=>[a.id,a])).values()].filter(a=>a.id!==p.id&&(a.personId??a.id)!==(p.personId??p.id)&&eligible(a,arrival,null));}
  const marks={};for(const m of p.marks||[])if(transferMark(m,date))marks[m.event]=Math.min(marks[m.event]??Infinity,m.seconds);
  const field={};for(const id of Object.keys(x.schools||{}))for(const a of swimmers(id)){const best={};for(const m of a.marks||[])if(transferMark(m,date))best[m.event]=Math.min(best[m.event]??Infinity,m.seconds);for(const [event,time] of Object.entries(best))(field[event]??=[]).push(time)}
  const roster=swimmers(team);
  const ranked=Object.entries(marks).map(([event,time])=>{const times=field[event]||[],faster=times.filter(t=>t<time).length;return {event,seconds:time,rank:1+roster.filter(a=>a.marks?.some(m=>m.event===event&&transferMark(m,date)&&m.seconds<time)).length,fieldRank:faster+1,fieldSize:times.length,competitiveness:times.length?1-faster/times.length:0};}).sort((a,b)=>b.competitiveness-a.competitiveness||a.rank-b.rank||a.event.localeCompare(b.event)).slice(0,3);
  const weight=ranked.reduce((sum,row)=>sum+.05+row.competitiveness,0);
  const opportunity=weight?ranked.reduce((sum,row)=>sum+(.05+row.competitiveness)*Math.max(.1,1-(row.rank-1)/7),0)/weight:.5;
  return {opportunity,ranked};
 }
 function flipPreference(x,p,team,date,cost,aid){
  const w=swimmerPreferences(p,x), fit=flipFit(x,p,team,date);
  const development=Math.min(1,expectedDevelopment(x,team,date)+.12*fit.specialty);
  const swimming=w.trainingShare*development+(1-w.trainingShare)*fit.opportunity;
  const net=aid-cost;
  const scores={aid:.17*(.55+1.35*w.aid/100)*(net>0?net*.25:net)/70000,
   academics:.22*w.academics/100*academicFit(p,team),
   development:.36*w.swimming/100*w.trainingShare*development,
   opportunity:.36*w.swimming/100*(1-w.trainingShare)*fit.opportunity,
   region:.30*w.region/100*regionalFit(p,team,undefined,w.regionMode),affinity:.004*recruitAffinity(x,p,team)};
  return {scores,ranked:fit.ranked,total:Object.values(scores).reduce((a,b)=>a+b,0),affinity:recruitAffinity(x,p,team)};
 }
 function releaseFlipOffers(x,p){
  if(!p.preSigning?.offers)return;
  for(const [school,offer] of Object.entries(p.preSigning.offers))
   adjustRecruitLedger(x,school,y=>y>=p.entryYear&&y<p.entryYear+4,-offer.aid);
  delete p.preSigning.offers;
 }
 function chooseFlipOffer(offers,original,canStay){
  const sorted=[...offers].sort((a,b)=>b.detail.total-a.detail.total||a.school.localeCompare(b.school));
  return sorted.find(o=>!canStay||o.detail.total>original.total);
 }
 function signingEvent(value){
  const key=String(value??'').trim().toLowerCase().replace(/\s+/g,'').replace(/scy$/,'');
  const match=key.match(/^(50|100|200|400|500|1000|1650)(.+)$/);
  if(!match)return null;
  const stroke=new Map([['Free',['free','freestyle','自由泳']],['Back',['back','backstroke','仰泳']],['Breast',['breast','breaststroke','蛙泳']],['Fly',['fly','butterfly','蝶泳']],['IM',['im','individualmedley','混合泳','个人混合泳']]].flatMap(([s,n])=>n.map(k=>[k,s]))).get(match[2]);
  const distances=stroke==='Free'?[50,100,200,500,1000,1650]:stroke==='IM'?[100,200,400]:[50,100,200];
  return stroke&&distances.includes(+match[1])?match[1]+' '+stroke:null;
 }
 // Only the published 2026–27 swimming calendar. A dead period still permits calls.
 function recruitingClosed(date,visit=false){
  return (date>='2026-08-17'&&date<='2026-08-23')||
   (date>='2026-12-18'&&date<='2027-01-07')||
   (date>='2027-02-07'&&date<='2027-02-20')||
   (visit&&date>='2026-11-09'&&date<='2026-11-12');
 }
 function preSignAction(from,id,team,date,action,options={}){
  const x=load(), p=x.commitments?.[from]?.[id];
  if(!p||x.date!==date||(x.activeSchool||'demo')!==team||flipLocked(p,date))throw Error('Signing is locked');
  if(['contact','flip'].includes(action)&&recruitingClosed(date))throw Error('招募暂停期 / Recruiting shutdown');
  const own=from===team, year=p.entryYear;
  if((own&&!['contact','sign','condition','gap'].includes(action))||(!own&&!['contact','flip'].includes(action)))throw Error('Invalid action');
  if(action==='contact'&&options.topic!==undefined&&!recruitTopics.includes(options.topic))throw Error('Choose a recruiting topic');
  const state=p.preSigning??={contacts:{}};
  state.contacts??={};
  const contact=state.contacts[team]??={count:0};
  const week=CoachEnergy.week(date);
  if(action==='contact'||action==='flip'){
   if(contact.week===week||affinityRecord(x,p,team).lastCallWeek===week)throw Error('Contact limit');
   if(action==='flip'&&(state.offers?.[team]||!contact.count||!Number.isFinite(options.aid)||options.aid<0||options.aid>options.cost||
      !Number.isFinite(options.cost)||!Number.isFinite(options.room)||options.aid>options.room))throw Error('Invalid flip offer');
   if(!CoachEnergy.spend(date,2,{keep:rest(date)?0:CoachEnergy.trainingHours,split:false,kind:team===from?'commitment':'flip'}))throw Error('Insufficient hours');
   contact.week=week;contact.count++;
   addCommitmentAffinity(x,p,from);
   if(action==='contact'){
    const fit=flipFit(x,p,team,date), w=swimmerPreferences(p,x);
    const quality=.8+w.swimming/100*((1-w.trainingShare)*fit.opportunity+w.trainingShare*fit.specialty);
    const affinity=options.topic?talkRecruitTopic(x,p,team,date,options.topic,1):recordRecruitAffinityCall(x,p,team,quality);
    window.PlaytestTrace?.({kind:'flip-contact',date,team,from,id,name:p.name,hours:2,
     visited:options.visited,needs:options.needs,contactBefore:contact.count-1,contactAfter:contact.count,
     ...affinity});
    save(x);return affinity;
   }else{
    (state.offers??={})[team]={aid:options.aid,cost:options.cost,date,week,contacts:contact.count};
    adjustRecruitLedger(x,team,y=>y>=year&&y<year+4,options.aid);
    window.PlaytestTrace?.({kind:'flip-offer',date,team,from,id,name:p.name,hours:2,aid:options.aid,cost:options.cost,affinity:recruitAffinity(x,p,team)});
    save(x);return 'pending';
   }
  }else if(action==='sign'){
   state.confirmOriginal=true; delete state.condition;
  }else if(action==='condition'){
   const event=signingEvent(options.event);
   if(state.condition||!event||!Number.isFinite(options.seconds)||options.seconds<=0||
      !(date<options.deadline&&options.deadline<=signingDate(p)))throw Error('Invalid condition');
   state.condition={event,seconds:options.seconds,deadline:options.deadline};
   addCommitmentAffinity(x,p,from);
   updateAffinity(affinityRecord(x,p,from),-15);
   (x.schoolTrust??=[]).push({team,date,kind:'revoked',personId:id,coach:rootHead(team,date)});
  }else{
   if(state.gapAsked)throw Error('Gap already proposed');
   if(!Number.isFinite(options.room)||options.room<(p.aid||0))throw Error('Deferred award exceeds budget');
   state.gapAsked=true;
   if(hash((x.retentionSeed??1)+'|gap|'+id+'|'+team)%100>=40){save(x);return 'declined'}
   releaseFlipOffers(x,p);
   adjustRecruitLedger(x,team,y=>y===year,-(p.aid||0));
   adjustRecruitLedger(x,team,y=>y===year+4,p.aid||0);
   p.entryYear++;p.entryDate=p.entryYear+'-09-01';delete p.signingOn;delete state.condition;
   save(x);return 'gap';
  }
  save(x);return action==='flip'?'declined':action;
 }
 function settleSigning(x,date){
  const due=Object.entries(x.commitments||{}).flatMap(([team,people])=>
   Object.entries(people).filter(([,p])=>!p.signedOn&&p.entryYear!==2027&&!p.transferFrom&&date>=signingDate(p))
    .map(([id,p])=>({team,people,id,p})));
  const decisions=due.map(({team,people,id,p})=>{
   const rule=p.preSigning?.condition, year=p.entryYear, signing=signingDate(p);
   const marks=[...(p.marks||[]),...(x.recruitAI?.people?.find(a=>a.id===id)?.marks||[])];
   const canStay=!rule||marks.some(m=>m.event===rule.event&&m.date<=rule.deadline&&m.seconds<=rule.seconds&&!m.flag&&(!m.relay||m.relayLeadOff));
   addCommitmentAffinity(x,p,team);
   const originalAffinity=recruitAffinity(x,p,team);
   const pending=Object.entries(p.preSigning?.offers||{});
   const original=pending.length?flipPreference(x,p,team,signing,p.fullCost||70000,p.aid||0):null;
   const offers=pending.map(([school,o])=>{
    const affinity=recruitAffinity(x,p,school);
    const detail=flipPreference(x,p,school,signing,o.cost,o.aid);
    return {...o,school,affinity,detail};
   }).sort((a,b)=>b.detail.total-a.detail.total||a.school.localeCompare(b.school));
   const winner=chooseFlipOffer(offers,original,canStay);
   return {team,people,id,p,year,signing,canStay,offers,winner,originalDetail:original};
  });
  for(const {team,people,id,p,year,signing,canStay,offers,winner,originalDetail} of decisions){
   const charged=y=>y>=year&&y<year+4;
   for(const o of offers){
    if(o!==winner)adjustRecruitLedger(x,o.school,charged,-o.aid);
    window.PlaytestTrace?.({kind:'flip',date:signing,from:team,team:o.school,id,name:p.name,
     originalDetail,detail:o.detail,aid:o.aid,cost:o.cost,affinity:o.affinity,priorAid:p.aid,accepted:o===winner});
   }
   if(winner||canStay){
    const destination=winner?.school??team;
    const original={school:team,aid:p.aid,cost:p.fullCost,bonus:p.bonus||0};
    const final=winner?{school:destination,aid:winner.aid,cost:winner.cost}:original;
    for(const viewer of new Set([team,...offers.map(o=>o.school)])){
     const own=offers.find(o=>o.school===viewer);
     window.PlaytestTrace?.({kind:'signed',team:viewer,date:signing,name:p.name,id,arrival:p.entryDate,
      original,final,originalDetail,finalDetail:winner?.detail,own:own&&viewer!==destination?{school:viewer,aid:own.aid,cost:own.cost}:null});
    }
   }
   if(p.preSigning)delete p.preSigning.offers;
   if(winner){
    adjustRecruitLedger(x,team,charged,-(p.aid||0));
    delete people[id];
    (x.commitments[winner.school]??={})[id]={...p,aid:winner.aid,fullCost:winner.cost,bonus:0,
     committedOn:signing,signedOn:signing,preSigning:{contacts:{}},flippedFrom:team};
    for(const ai of [x.recruitAI,x.recruitSolo])if(ai?.decisions&&Object.hasOwn(ai.decisions,id))ai.decisions[id]=winner.school;
   }else if(canStay)p.signedOn=signing;
   if(winner||canStay)addContractAffinity(x,p,winner?.school??team,'signing',year);
   else{
    (x.revokedCommitments??={})[team]??=[];
    x.revokedCommitments[team].push({...p,revokedOn:date});
    delete people[id];
    adjustRecruitLedger(x,team,charged,-(p.aid||0));
    for(const ai of [x.recruitAI,x.recruitSolo])if(ai?.decisions)delete ai.decisions[id];
   }
  }
 }
 function recruitEligible(p,date){
  return (p.arrivalOn||p.entryDate)<=date&&(!p.departedOn||date<p.departedOn)&&seasonOf(date)<p.entryYear+(p.fifthYear?5:4);
 }
 function recruitsAt(team,date,world=load()){return Object.values(world.commitments?.[team]||{}).filter(p=>p.committedOn<=date&&recruitEligible(p,date))}
 const grades={'Fr.':1,Freshman:1,'1st Year':1,'So.':2,Sophomore:2,'2nd Year':2,'R-So.':2,'Jr.':3,Junior:3,'3rd Year':3,'Sr.':4,Senior:4,'4th Year':4,'Gr.':5,'Fifth Year':5,'5th Year':5};
 function eligible(a,date,member){if(a.departedOn&&date>=a.departedOn)return false;const year=seasonOf(date);if(a.entryDate)return recruitEligible({...a,entryYear:Number(a.entryDate.slice(0,4))},date);const grade=grades[a.openingYear];return !grade||grade+year-2026<=(grade===5||a.fifthYear||member?.retention==='retain'?5:4)}
 function raceMorale(recruit,date){
  const cut=recruit?.latestAidCut;
  if(!cut||!date||date<cut.date)return 0;
  const days=(Date.parse(date)-Date.parse(cut.date))/86400000;
  return cut.morale*Math.max(0,1-days/84);
 }
 function retentionOdds(loyalty,opportunity,progress){
  const friction=(100-loyalty)*.012+(0.5-opportunity)*.20+(0.004-progress)*8;
  return Math.max(.015,Math.min(.75,.07+friction));
 }
 function fifthYearDeclineOdds(opportunity,progress,loyalty){
  // Graduation is a normal outcome. The athlete's independent plans are represented by the seeded roll.
  return Math.max(.08,Math.min(.90,.22+(0.5-opportunity)*.20+(0.004-progress)*8+Math.max(0,85-loyalty)*.012));
 }
 function rosterEvidence(team,p,date){
  const athletes=Object.values(team?.athletes||{}), a=team?.athletes?.[p.id];
  const year=seasonOf(date)-1;
  const progress=(a?.history||[]).filter(w=>seasonOf(w.date)===year&&!w.rest).reduce((n,w)=>n+w.delta,0);
  const events={};
  const evidenceDate=year+1+'-06-14';
  for(const swimmer of athletes){
   if(!eligible(swimmer,evidenceDate,null))continue;
   const best={};
   for(const m of swimmer.marks||[])if(transferMark(m,evidenceDate))
    best[m.event]=Math.min(best[m.event]??Infinity,m.seconds);
   for(const [event,time] of Object.entries(best))(events[event]??=[]).push({id:swimmer.id,time});
  }
  let opportunity=.5;
  const ranks=Object.values(events).filter(rows=>rows.some(r=>r.id===p.id))
   .map(rows=>rows.sort((a,b)=>a.time-b.time).findIndex(r=>r.id===p.id));
  if(ranks.length)opportunity=ranks.some(i=>i<3)?1:ranks.some(i=>i<6)?.6:.2;
  return {opportunity,progress,stagnation:developmentEvidence(a?.history,date)};
 }
 // All current-season costs share one facility. Planning never spends cash.
 function visitReserve(t,date){
  if(!t?.calls||date.slice(5)<'06-15'||date.slice(5)>'11-30')return 0;
  return 1500*Math.max(0,2*(t.classPlan?.desired||4)+2-(t.visits?.length||0));
 }
 function expenseQuote(x,team,date,hours,target,balances,reason){
  if(!['visits','retention','payroll','equipment','travel','aid','support','other'].includes(reason)||
     !Number.isSafeInteger(target)||target<0||![2,4,8].includes(hours))return null;
  const year=seasonOf(date),t=x.recruitAI?.teams?.[team];
  const room=Math.min(balances?.[0]??Infinity,t?.remaining26??Infinity);
  const future=Math.min(balances?.[1]??Infinity,t?.remaining27??Infinity);
  const principal=Math.ceil((target-room)*100-1e-6)/100;
  if(!(principal>0&&Number.isFinite(future)&&principal<=future))return null;
  const score=window.SchoolOffice.trust(team,date,x).coachScore;
  const limit=creditLimit(score,window.SchoolOffice.budget(team,year,date),hours);
  if(!(principal+(x.credit?.[team]?.[year]?.drawn||0)<=limit))return null;
  return {team,date,year,hours,score,limit,target,principal,reason,coach:rootHead(team,date)};
 }
 function financeExpense(team,date,hours,target,balances,reason){
  const x=load();
  if((x.activeSchool||"demo")!==team||date!==x.date)return null;
  return bookDraw(x,expenseQuote(x,team,date,hours,target,balances,reason));
 }
 // Hold the principal against next year until released funds repay it.
 function creditLimit(score,budget,hours){
  const rate=score>=95?.05:score>=85?.03:score>=75?.02:score>=60?.01:0;
  return Math.floor(budget*rate*({2:.1,4:.4,8:1}[hours]||0));
 }
 function creditQuote(x,team,key,date,hours,bonus=0,balances){
  const p=x.transferPortal?.[key],o=p?.offers?.[team],y=seasonOf(date),t=x.recruitAI?.teams?.[team];
  if(!o||p.from===team||p.closed||p.to||o.accepted!==undefined||o.credit||date>=y+'-08-16'||seasonOf(p.openedOn)!==y||
     ![2,4,8].includes(hours)||!cents(bonus)||bonus<0||bonus>transferBonusLimit||bonus<(o.annualBonus||0))return null;
  if(bonus&&(!x.transferContacts?.[key]?.[team]?.count||!Object.entries(p.offers).some(([id,a])=>id!==team&&a.amount>=a.fullCost&&a.accepted===undefined)))return null;
  const delta=o.fullCost+bonus-o.amount;
  if(!(delta>0))return null;
  const room=i=>Math.min(t?(i===0?t.remaining26:i===1?t.remaining27:t.years[y+i]):Infinity,balances?.[i]??Infinity);
  const principal=Math.ceil((delta-room(0))*100-1e-6)/100;
  const score=window.SchoolOffice.trust(team,date,x).coachScore,budget=window.SchoolOffice.budget(team,y,date);
  const limit=creditLimit(score,budget,hours),used=x.credit?.[team]?.[y]?.drawn||0;
  if(!(principal>0&&principal<=delta&&principal+used<=limit)||transferEnd(p)<=y)return null;
  for(let i=1;i<Math.max(2,transferEnd(p)-y);i++){
   const required=(i===1?principal:0)+(y+i<transferEnd(p)?delta:0);
   if(!(room(i)>=required))return null;
  }
  return {team,key,date,name:p.name,score,hours,limit,principal,bonus,delta,cash:delta-principal,next:principal+(transferEnd(p)>y+1?delta:0),year:y,coach:rootHead(team,date)};
 }
 function financeTransfer(team,key,date,hours,bonus,balances){
  const x=load();
  if(x.activeSchool!==team||date!==x.date)return null;
  const q=creditQuote(x,team,key,date,hours,bonus,balances);
  return bookDraw(x,q);
 }
 function bookDraw(x,q){
  if(!q)return null;
  const {team,date,hours,key,bonus}=q;
  const k='swim-dynasty-coach-hours-v3',before=gameStorage.getItem(k);
  if(!CoachEnergy.spend(date,hours,{headOnly:true,keep:rest(date)?0:CoachEnergy.trainingHours,split:false,kind:'credit'}))return null;
  try{
   const t=x.recruitAI?.teams?.[team];
   const book=(((x.credit??={})[team]??={})[q.year]??={drawn:0,debt:0,log:[]});
   book.drawn+=q.principal;book.debt+=q.principal;
   book.log.push({...q,type:'draw',balance:book.debt});
   if(t){t.remaining26+=q.principal;t.remaining27-=q.principal}
   if(key!=null){
    const p=x.transferPortal[key],o=p.offers[team];
    o.credit=q.principal;o.creditTerms=q;o.amount=o.fullCost+bonus;o.annualBonus=bonus;o.reserved+=q.delta;
    adjustRecruitLedger(x,team,y=>y>=q.year&&y<transferEnd(p),q.delta);
   }
   save(x);return q;
  }catch(e){if(before===null)gameStorage.removeItem(k);else gameStorage.setItem(k,before);throw e}
 }
 function repayCredit(x,team,amount,date,reason){
  const y=seasonOf(date),book=x.credit?.[team]?.[y];
  if(!book?.debt||!(amount>0))return;
  const sum=Math.min(book.debt,amount),t=x.recruitAI?.teams?.[team];
  if(t){t.remaining26-=sum;t.remaining27+=sum}
  book.debt-=sum;book.log.push({team,date,type:'repay',principal:sum,balance:book.debt,reason});
 }
 function closeCredit(x,date){
  const y=seasonOf(date);
  for(const [team,years] of Object.entries(x.credit||{})){
   const b=years[y-1];
   if(!b?.debt||b.closed)continue;
   // The next-year hold has already reduced the rolling budget. Never debit twice.
   b.carry=b.debt;b.closed=date;b.debt=0;
   b.log.push({team,date,type:'carry',principal:b.carry,balance:0});
  }
 }
 function adjustRecruitLedger(x,team,charged,delta,releaseDate=x.date,reason='release'){
  if(delta<0&&charged(seasonOf(x.date)))repayCredit(x,team,-delta,releaseDate,reason);
  const current=x.recruitAI?.teams?.[team], entry=x.recruitAI?.entryYear;
  if(!current)return;
  const season=seasonOf(x.date);
  if(charged(season))current.remaining26-=delta;
  if(charged(season+1))current.remaining27-=delta;
  for(const y of Object.keys(current.years))if(charged(Number(y)))current.years[y]-=delta;
  current.pool-=delta*(Number(charged(entry))-Number(charged(entry-1)));
 }
 function decideRetention(x,team,p,date,fifth,amount,baseline=false){
  const year=seasonOf(date), evidence=rosterEvidence(x.schools[team],p,date);
  const preferences=swimmerPreferences(p,x),athlete=x.schools[team]?.athletes?.[p.id];
  const expected=x.schools[team]?.roleDiscussions?.[p.id]?.[year]?.opportunity??evidence.opportunity;
  const loyalty=transferLoyalty(p,athlete,date);
  const swimming=preferences.swimming/100;
  const estimate=x.schools[team]?.baselineAwards?.[p.id];
  const fullCost=p.annualFullCost??p.fullCost??estimate?.fullCost??(estimate?.fraction>0?estimate.amount/estimate.fraction:undefined);
  const netCost=fullCost>0?fullCost-amount:20000;
  const need=swimming*(preferences.trainingShare*18*(evidence.stagnation??0)+
   (1-preferences.trainingShare)*.16*(.5-expected))-.07*preferences.academics/100+
   .07*preferences.aid/100*(Math.max(-.1,Math.min(1,netCost/50000))-.6);
  const contacts=Object.values(x.transferContacts?.[team+':'+p.id+':'+year]||{});
  const chance=fifth?fifthYearDeclineOdds(evidence.opportunity,evidence.progress,p.loyalty??100):
   Math.max(.015,Math.min(.85,retentionOdds(loyalty,.5,.004)+need+Math.min(.24,contacts.reduce((n,c)=>n+(c.count||0)*.06,0))));
  const seed=x.retentionSeed??=(x.recruitAI?.outsideSeed??1);
  const roll=hash(seed+'|'+team+'|'+p.id+'|'+year)/4294967296;
  const leaving=roll<chance||(!fifth&&p.transferIntentFor===year);
  const outcome=leaving?(fifth?'declined-fifth':'transfer-out'):(fifth?'fifth-year':'staying');
  (p.retentionReviews??={})[year]={date,outcome,chance,roll,loyalty,concernLoss:athlete?.mind?.lossSeason===year-1?athlete.mind.loss:0,...evidence};
  if(outcome==='transfer-out'){
   x.transferPortal??={};
   x.transferPortal[team+':'+p.id+':'+year]={from:team,personId:p.personId||p.id,athleteId:p.id,
    openedOn:date,name:p.name,entryYear:p.entryYear,priorAward:amount,priorFullCost:fullCost,priorBonus:protectedBonus(p),offers:{},...(baseline?{source:{...p,aid:amount}}:{})};
  }
  if(outcome==='fifth-year'){
   const portal=x.transferPortal?.[team+':'+p.id+':'+year];
   if(portal){
    for(const [bidder,offer] of Object.entries(portal.offers))if(offer.accepted===undefined)adjustRecruitLedger(x,bidder,y=>y===year,-(offer.reserved??offer.amount));
    portal.closed=true;portal.to=team;portal.arrivalOn=date;
   }
   p.fifthYear=true;
   if(athlete)athlete.fifthYear=true;
   adjustRecruitLedger(x,team,y=>y===year,amount);
  }
 }
 // Entered amounts must be whole cents. Preserve unrounded historical estimates.
 const cents=n=>Number.isFinite(n)&&Number.isSafeInteger(Math.round(n*100))&&Math.abs(n*100-Math.round(n*100))<1e-6;
 const addMoney=(a,b)=>cents(a)&&cents(b)?(Math.round(a*100)+Math.round(b*100))/100:a+b;
 const currency=Object.freeze({cents,add:addMoney,up:n=>Math.ceil(n*100-1e-7)/100,down:n=>Math.floor(n*100+1e-7)/100});
 const transferBonusLimit=10000;
 function protectedBonus(p){return Number(p?.annualBonus??((Number(p?.bonus)||0)/4))||0}
 function offerTransfer(key,team,date,amount,fullCost,room,annualBonus=0){
  const x=load(), portal=x.transferPortal?.[key], year=seasonOf(date);
  if(!portal||portal.to||portal.closed||portal.offers[team]||x.activeSchool!==team||
    x.date!==date||seasonOf(portal.openedOn)!==year||(date>=year+'-08-16'&&!(portal.playerReplacement?.date===date&&portal.playerReplacement.team===team))||year>=transferEnd(portal)||
    replacementStatus(x,team,key,year)==='waiting')
   throw Error('Transfer offer unavailable');
  if(!cents(amount)||!cents(annualBonus))throw Error('Invalid transfer precision');
  amount=Math.round(amount*100)/100;
  annualBonus=Math.round(annualBonus*100)/100;
  if(!Number.isFinite(amount)||amount<0||!Number.isFinite(fullCost)||fullCost<=0||
    amount>fullCost||!Number.isFinite(room)||!Number.isFinite(annualBonus)||annualBonus<0||annualBonus>transferBonusLimit||
    addMoney(amount,annualBonus)>Math.max(0,room))throw Error('Transfer offer exceeds budget');
  const source=transferSource(x,portal);
  const athlete=x.schools[portal.from]?.athletes?.[portal.athleteId];
  if(!source||!x.schools[team]||(team!==portal.from&&x.commitments?.[team]?.[portal.personId]))throw Error('Transfer roster unavailable');
  if(team===portal.from){
   const oldBonus=protectedBonus(source);
   if(annualBonus<oldBonus||addMoney(fullCost,-amount)>addMoney(portal.priorFullCost??fullCost,-addMoney(portal.priorAward,-oldBonus)))throw Error('Protected aid cannot be reduced');
  }
  amount=addMoney(amount,annualBonus);
  const target=x.schools[team];
  const fall=year+'-09-01';
  const roster=Object.values(target.athletes||{}).filter(a=>eligible(a,fall,null));
  for(const p of Object.values(x.commitments?.[team]||{})){
   if(recruitEligible(p,fall)&&!roster.some(a=>a.id===p.id))roster.push(p);
  }
  const reserved=team===portal.from&&!portal.fifthYear?Math.max(0,addMoney(amount,-portal.priorAward)):amount;
  const depth=transferDepth(roster,athlete||source,date);
  portal.offers[team]={date,amount,fullCost,annualBonus,depth,opportunity:transferOpportunity(roster,athlete||source,date,depth),reserved};
  adjustRecruitLedger(x,team,y=>y>=year&&y<transferEnd(portal),reserved);
  if(portal.playerReplacement?.date===date&&portal.playerReplacement.team===team){
   delete portal.playerReplacement;
   settleOneTransfer(x,key,portal,date);
  }
  save(x);
 }
 const transferEnd=p=>p.entryYear+(p.fifthYear?5:4);
 function transferSource(x,p){
  return p.source||Object.values(x.commitments?.[p.from]||{}).find(a=>a.id===p.athleteId);
 }
 function transferReplacements(x,team,date){
  const year=seasonOf(date),club=x.schools[team];
  const pending=new Map(Object.entries(club?.roleDiscussions||{})
   .filter(([,cycles])=>cycles[year]?.answer==='accepted').map(([id])=>[team+':'+id+':'+year,id]));
  for(const [key,portal] of Object.entries(x.transferPortal||{})){
   if(portal.from===team&&!portal.fifthYear&&seasonOf(portal.openedOn)===year&&(!portal.closed||club?.transferPlans?.[key]))
    pending.set(key,portal.athleteId);
  }
  return Array.from(pending,([outgoing,id])=>{
   const portal=x.transferPortal?.[outgoing];
   const status=portal?.to===team?'staying':portal?.to?'ready':'pending';
   return {outgoing,id,name:club?.athletes?.[id]?.name||portal?.name||id,status,
    choices:club?.transferPlans?.[outgoing]||{}};
  });
 }
 function replacementStatus(x,team,key,year){
  const plans=transferReplacements(x,team,year+'-07-13');
  const plan=plans.find(p=>Object.values(p.choices).includes(key));
  if(!plan)return null;
  if(plan.status!=='ready')return 'waiting';
  const other=Object.values(plan.choices).find(k=>k!==key);
  const portal=x.transferPortal?.[other], offer=portal?.offers?.[team];
  if(portal?.to===team||(offer&&offer.accepted===undefined&&!portal.closed))return 'waiting';
  return 'ready';
 }
 function replaceableTransfer(x,team,key){
  if(!key)return true;
  const portal=x.transferPortal?.[key];
  return !portal||portal.to!==team&&(portal.closed||portal.offers[team]?.accepted===false);
 }
 function prepareTransfer(team,outgoing,key,slot,date){
  const x=load(),year=seasonOf(date),p=x.transferPortal?.[key];
  const plans=transferReplacements(x,team,date);
  const plan=plans.find(p=>p.outgoing===outgoing);
  if(x.activeSchool!==team||x.date!==date||date>=year+'-08-16'||x.transferContacts?.[key]?.[team]?.date===date||!plan||plan.status==='staying'||
     !['primary','backup'].includes(slot)||!replaceableTransfer(x,team,plan.choices[slot])||!p||p.from===team||p.closed||p.to||p.offers[team]||
     x.commitments?.[team]?.[p.personId]||
     seasonOf(p.openedOn)!==year||year>=transferEnd(p)||plans.some(p=>Object.values(p.choices).includes(key)))
   throw Error('Preparation unavailable');
  const other=plan.choices[slot==='primary'?'backup':'primary'];
  if(other&&!replaceableTransfer(x,team,other)&&x.transferPortal[other].offers[team])
   throw Error('Replacement offer already active');
  const hoursKey='swim-dynasty-coach-hours-v3', before=gameStorage.getItem(hoursKey);
  try{
   if(!CoachEnergy.spend(date,2,{split:false,keep:rest(date)?0:CoachEnergy.trainingHours,kind:'transfer'}))
    throw Error('Insufficient coaching hours');
   const saved=(x.schools[team].transferPlans??={});
   (saved[outgoing]??={})[slot]=key;
   recordTransferCall(x,key,team,transferSource(x,p)||p,date);
   save(x);
  }catch(error){
   if(before===null)gameStorage.removeItem(hoursKey);else gameStorage.setItem(hoursKey,before);
   throw error;
  }
 }
 function openSummerPortal(x,date){
  const year=seasonOf(date);
  if(date<year+'-06-15'||date>=year+'-08-16')return;
  const portal=x.transferPortal??={};
  for(const [team,people] of Object.entries(x.commitments||{}))for(const p of Object.values(people)){
   if(p.departedOn||p.fifthYear||year!==p.entryYear+4)continue;
   const key=team+':'+p.id+':'+year;
   portal[key]??={from:team,personId:p.personId||p.id,athleteId:p.id,openedOn:date,name:p.name,
    entryYear:p.entryYear,priorAward:CoachFinance.annualRecruitAid(p,year-1),priorFullCost:p.annualFullCost??p.fullCost,priorBonus:protectedBonus(p),fifthYear:true,offers:{}};
  }
  if(x.externalTransferYear===year)return;
  const used=new Set(Object.values(portal).map(p=>p.personId));
  const eligibleExternal=(x.externalTransferPool||[]).filter(p=>!used.has(p.id)&&p.entryYear<year&&year<=p.entryYear+4&&
   (year!==2026||p.seenSeasons?.includes('29'))&&(p.marks||[]).some(m=>m.date<=date));
  eligibleExternal.sort((a,b)=>hash(a.id+'|'+year+'|'+(x.retentionSeed??1))-hash(b.id+'|'+year+'|'+(x.retentionSeed??1)));
  if(eligibleExternal.length>=6){
   x.externalTransferYear=year;
   for(const candidate of eligibleExternal.slice(0,6)){
    const source={...candidate,marks:candidate.marks.filter(m=>m.date<=date)};
    portal[candidate.id]={from:'outside',personId:candidate.id,athleteId:candidate.id,openedOn:date,name:candidate.name,
     entryYear:candidate.entryYear,priorAward:0,fifthYear:year===candidate.entryYear+4,source,offers:{},simulatedPortal:true};
   }
   return;
  }
  const templates=Object.values(x.schools||{}).flatMap(t=>Object.values(t.athletes||{})).filter(a=>a.marks?.length);
  if(!templates.length)return;
  x.externalTransferYear=year;
  for(let i=0;i<6;i++){
   const id='external-transfer-'+year+'-'+(i+1), entryYear=year-1-i%4;
   const template=templates[hash(id+'|'+(x.retentionSeed??1))%templates.length];
   const marks=template.marks.map(m=>({event:m.event,course:'SCY',date,kind:'simulated',seconds:m.seconds*(1.025+i*.006)}));
   const source={id,name:'Transfer NPC '+year+'-'+(i+1),entryYear,entryDate:entryYear+'-09-01',marks};
   portal[id]={from:'outside',personId:id,athleteId:id,openedOn:date,name:source.name,entryYear,
    priorAward:0,fifthYear:year===entryYear+4,source,offers:{}};
  }
 }
 function contactTransfer(from,athleteId,team,date,topic='training',portalKey){
  const x=load(), year=seasonOf(date)+1;
  if(!recruitTopics.includes(topic))throw Error('Choose a recruiting topic');
  const portal=x.transferPortal?.[portalKey];
  const p=portal?transferSource(x,portal):Object.values(x.commitments?.[from]||{}).find(p=>p.id===athleteId);
  if(x.activeSchool!==team||x.date!==date||!p||(portalKey?
    !portal||portal.from!==from||portal.athleteId!==athleteId||portal.closed||portal.to||seasonOf(portal.openedOn)!==year-1||date>=(year-1)+'-08-16':
    from===team||!recruitEligible(p,date)||year>=p.entryYear+4))throw Error('Contact unavailable');
  const key=portalKey||from+':'+athleteId+':'+year;
  if(x.transferContacts?.[key]?.[team]?.date===date||affinityRecord(x,p,team).lastCallWeek===(CoachEnergy.week?.(date)??date))throw Error('Contact limit');
  if(!CoachEnergy.spend(date,2,{split:false,keep:rest(date)?0:CoachEnergy.trainingHours,kind:'transfer'}))throw Error('Insufficient coaching hours');
  const result=recordTransferCall(x,key,team,p,date,topic);
  save(x);
  return result;
 }
 const transferEvents=new Set(['50 Free','100 Free','200 Free','500 Free','1650 Free','100 Back','200 Back','100 Breast','200 Breast','100 Fly','200 Fly','200 IM','400 IM']);
 function transferMark(m,date){
  return transferEvents.has(m.event)&&m.date&&m.date<=date&&!m.flag&&(!m.course||m.course==='SCY')&&
   (!m.relay||m.relayLeadOff)&&Number.isFinite(m.seconds)&&m.seconds>0;
 }
 function transferDepth(roster,swimmer,date){
  const marks=new Map();
  for(const m of Array.isArray(swimmer?.marks)?swimmer.marks:[]){
   if(transferMark(m,date)&&(!marks.has(m.event)||m.seconds<marks.get(m.event).seconds))marks.set(m.event,m);
  }
  return [...marks.values()].map(m=>({
   event:m.event,seconds:m.seconds,date:m.date,relayLeadOff:!!m.relayLeadOff,converted:!!m.sourceCourse&&m.sourceCourse!=='SCY',
   rank:1+roster.filter(a=>a.id!==swimmer.id&&Array.isArray(a.marks)&&a.marks.some(r=>r.event===m.event&&transferMark(r,date)&&r.seconds<m.seconds)).length
  })).sort((a,b)=>a.rank-b.rank||a.event.localeCompare(b.event));
 }
 function transferOpportunity(roster,swimmer,date,depth=transferDepth(roster,swimmer,date)){
  return depth.length?([1,.9,.8,.65,.45,.45][depth[0].rank-1]??.2):.5;
 }
 function transferAffinity(x,key,team,person=x.transferPortal?.[key]){
  const contact=x.transferContacts?.[key]?.[team];
  const id=person?.personId??person?.athleteId??person?.id??key;
  const value=recruitAffinity(x,{personId:id},team);
  // Older saves counted private calls without recording them in the relationship.
  return Math.min(100,value+4*(contact?.recorded?0:Math.min(3,contact?.count||0)));
 }
 function recordTransferCall(x,key,team,p,date,topic='training'){
  const contacts=(x.transferContacts??={})[key]??={};
  const count=contacts[team]?.count||0;
  const before=transferAffinity(x,key,team,p);
  const record=affinityRecord(x,{personId:p.personId??p.athleteId??p.id},team);
  record.score=before;
  const result=talkRecruitTopic(x,p,team,date,topic,1);
  contacts[team]={date,count:count+1,recorded:true};
  return result;
 }
 function rankTransferOffers(x,key,offers,date=x.date||start){
  const portal=x.transferPortal?.[key],seed=x.retentionSeed??1,person=portal?.personId||key;
  const weights=swimmerPreferences(person,x);
  const roll=label=>hash(seed+'|'+label)/4294967296;
  return offers.map(([team,offer])=>{
   const outOfPocket=offer.fullCost-offer.amount;
   const opportunity=offer.opportunity??.5;
   const preference=(roll('transfer-preference|'+person+'|'+team)-.5)*1200;
   const variation=(roll('transfer-variation|'+key+'|'+team)-.5)*800;
   const affinity=transferAffinity(x,key,team);
   const history=team===portal?.from?x.schools?.[team]?.athletes?.[portal.athleteId]?.history:null;
   const development=Math.max(0,expectedDevelopment(x,team,date,transferSource(x,portal||{})||x.schools?.[portal?.from]?.athletes?.[portal?.athleteId])-35*(developmentEvidence(history,date)??0));
   const swimming=weights.trainingShare*development+(1-weights.trainingShare)*opportunity;
   const academics=academicFit(person,team)+(team===portal?.from ? .15 : 0);
   const region=regionalFit(transferSource(x,portal||{}),team,x.recruitAI?.teams?.[team]?.cost?.state,weights.regionMode);
   const score=9000*weights.region/100*region+28000*weights.swimming/100*swimming+9000*weights.academics/100*academics
    -outOfPocket*(.55+1.35*weights.aid/100)+preference+variation+(affinity-50)*50;
   return {team,offer,score,affinity};
  }).sort((a,b)=>b.score-a.score||a.team.localeCompare(b.team));
 }
 function transferDue(portal,date){
  if(portal.closed||portal.to||seasonOf(portal.openedOn)!==seasonOf(date))return false;
  return date>=seasonOf(date)+'-08-16';
 }
 function settleTransfers(x,date,finishPlayer=false){
  const year=seasonOf(date),entries=Object.entries(x.transferPortal||{});
  if(finishPlayer){
   for(const [key,portal] of entries)if(!portal.closed&&portal.playerReplacement?.date===date){
    delete portal.playerReplacement;
    settleOneTransfer(x,key,portal,date);
   }
   return;
  }
  const due=new Map(entries.filter(([,p])=>transferDue(p,date)));
  // Resolve linked departures before the prepared targets in this comparison batch.
  const dependencies=new Map();
  if(date<year+'-09-01')for(const team of Object.keys(x.schools))for(const plan of transferReplacements(x,team,date)){
   if(plan.status!=='pending'||!due.has(plan.outgoing))continue;
   for(const key of Object.values(plan.choices)){
    if(key===plan.outgoing||!due.has(key))continue;
    const plans=dependencies.get(key)||[];
    plans.push({team,...plan});
    dependencies.set(key,plans);
   }
  }
  const processed=new Set();
  function resolve(key){
   if(processed.has(key))return;
   processed.add(key);
   const portal=due.get(key),plans=dependencies.get(key)||[];
   for(const plan of plans)resolve(plan.outgoing);
   const targeted=new Map();
   for(const plan of plans){
    const original=x.transferPortal[plan.outgoing];
    if(!original.closed||!original.to||original.to===plan.team)continue;
    const keys=targeted.get(plan.team)||new Set();
    for(const target of Object.values(plan.choices))keys.add(target);
    targeted.set(plan.team,keys);
   }
   if(targeted.size){
    bidTransfers(x,date,targeted);
    const player=x.recruitAI?.player??x.activeSchool;
    if(player&&targeted.has(player)&&!portal.offers[player]&&replacementStatus(x,player,key,year)==='ready'){
     portal.playerReplacement={date,team:player};
     return;
    }
   }
   settleOneTransfer(x,key,portal,date);
  }
  for(const key of due.keys())resolve(key);
 }
 function settleOneTransfer(x,key,portal,date){
  const year=seasonOf(date),final=date>=year+'-08-16';
  const source=transferSource(x,portal);
  const offers=Object.entries(portal.offers).filter(([,o])=>o.fullCost>0&&o.accepted===undefined);
  const ranked=rankTransferOffers(x,key,offers,date);
  const seed=x.retentionSeed??1;
  const outsideValue=-28000+20000*hash(seed+'|transfer-outside|'+key)/4294967296;
  const choice=source&&ranked[0]?.score>=outsideValue?ranked[0]:null;
  if(!final)return;
  portal.decidedOn=year+'-08-16';
  portal.closed=true;
  portal.to=choice?.team||'outside';
  if(choice&&source)addContractAffinity(x,source,choice.team,'transfer',year);
  const sourceStays=choice?.team===portal.from;
  if(source&&portal.from!=='outside'&&!portal.fifthYear&&!sourceStays){
   source.departedOn=year+'-09-01';
   const original=x.schools[portal.from]?.athletes?.[source.id];
   if(original)original.departedOn=source.departedOn;
   adjustRecruitLedger(x,portal.from,y=>y>=year&&y<transferEnd(portal),-portal.priorAward,portal.decidedOn,portal.name);
  }
  for(const [team,o] of offers){
   o.accepted=team===choice?.team;
   const reserved=o.reserved??o.amount;
   const debit=o.accepted?(sourceStays&&!portal.fifthYear?o.amount-portal.priorAward:o.amount):0;
   adjustRecruitLedger(x,team,y=>y>=year&&y<transferEnd(portal),debit-reserved,portal.decidedOn,portal.name);
  }
  if(!choice)return;
  const {team,offer:{amount,fullCost,annualBonus=0}}=choice;
  const arrivalOn=year+'-09-01';
  portal.to=team;portal.arrivalOn=arrivalOn;
  if(sourceStays){
   (source.annualAid??={})[year]=amount;
   source.annualBonus=Math.max(protectedBonus(source),annualBonus);
   const athlete=x.schools[team]?.athletes?.[source.id];
   if(portal.source&&portal.from!=='outside'){
    portal.baselineAidChange=amount-portal.priorAward;
    if(athlete)athlete.annualBonus=source.annualBonus;
   }
   if(portal.fifthYear){
    source.fifthYear=true;
    if(athlete)athlete.fifthYear=true;
   }
   return;
  }
  const commitments=(x.commitments??={})[team]??={};
  commitments[portal.personId]={id:source.id,personId:portal.personId,name:source.name,entryYear:source.entryYear,
   entryDate:source.entryDate??source.entryYear+'-09-01',arrivalOn,committedOn:arrivalOn,fullCost,aid:amount,annualBonus,marks:source.marks,
   locationState:source.locationState,fifthYear:!!portal.fifthYear,transferFrom:portal.from};

 }
 function bidTransfers(x,date,preparedPlans){
  const ai=x.recruitAI, year=seasonOf(date);
  if(!ai||date<year+'-07-13'||(!preparedPlans&&date>=year+'-08-16'))return;
  const open=Object.entries(x.transferPortal||{}).filter(([,p])=>!p.to&&!p.closed&&seasonOf(p.openedOn)===year);
  for(const t of Object.values(ai.teams)){
   if(t.id===ai.player||(preparedPlans&&!preparedPlans.has(t.id)))continue;
   const management=x.autoCoachStrategies?.[t.id]?.management;
   const style=coachingStyle(t.id,date,x.schools[t.id]);
   const offerLimit=style==='title'?4:style==='growth'||style==='cautious'?2:management==='reinforce'?4:management==='economize'?2:3;
   let slots=offerLimit-open.filter(([,p])=>p.offers[t.id]?.accepted===undefined&&p.offers[t.id]).length;
   if(slots<=0)continue;
   const roster=Object.values(x.schools[t.id]?.athletes||{}).filter(a=>eligible(a,year+'-09-01',null));
   for(const p of Object.values(x.commitments?.[t.id]||{})){
    if(p.arrivalOn===year+'-09-01'&&!roster.some(a=>a.id===p.id))roster.push(p);
   }
   const targets=open.flatMap(([key,p])=>{
    if(preparedPlans&&!preparedPlans.get(t.id).has(key))return [];
    if(p.offers[t.id]||(t.id!==p.from&&x.commitments?.[t.id]?.[p.personId]))return [];
    const prepared=replacementStatus(x,t.id,key,year);
    if(prepared==='waiting')return [];
    const swimmer=x.schools[p.from]?.athletes?.[p.athleteId]||p.source;
    let score=0;
    for(const m of Array.isArray(swimmer?.marks)?swimmer.marks:[]){
     if(!transferMark(m,date))continue;
     const faster=roster.filter(a=>a.id!==p.athleteId&&Array.isArray(a.marks)&&a.marks.some(r=>r.event===m.event&&transferMark(r,date)&&r.seconds<=m.seconds)).length;
     const impact=roster.length>0&&faster<4;
     const gap=t.gaps[m.event]?.some(time=>m.seconds<=time);
     score=Math.max(score,(impact?8-faster:0)+(gap?2:0));
    }
    const draw=hash((x.retentionSeed??1)+'|bid|'+key+'|'+t.id)%100;
    const priority=prepared==='ready'?(transferReplacements(x,t.id,date).some(plan=>plan.choices.primary===key)?2:1):0;
    const chance=style==='title'&&score>=7?95:style==='cautious'&&score<7?20:style==='growth'&&p.fifthYear?25:score>=5?75:45;
    return (priority||score&&draw<chance)?[{key,p,score,draw,priority}]:[];
   }).sort((a,b)=>b.priority-a.priority||b.score-a.score||a.draw-b.draw||a.key.localeCompare(b.key));
   for(const {key,p,draw,score,priority} of targets){
    if(!slots)break;
    if(priority&&replacementStatus(x,t.id,key,year)!=='ready')continue;
    const source=transferSource(x,p),same=t.id===p.from;
    const swimmer=x.schools[p.from]?.athletes?.[p.athleteId]||source;
    const fullCost=(swimmer.locationState&&swimmer.locationState===t.cost?.state?t.cost.resident:t.cost?.nonresident)||70000;
    const years=Array.from({length:transferEnd(p)-year},(_,i)=>year+i);
    const existing=t.id===p.from&&!p.fifthYear?p.priorAward:0;
    const room=existing+Math.max(0,Math.min(t.remaining26-visitReserve(t,date),...years.map(y=>y===year?t.remaining26:y===year+1?t.remaining27:t.years[y]??0)));
    const floor=same?Math.max(0,p.priorAward+fullCost-(p.priorFullCost??fullCost)):0;
    const oldBonus=same?protectedBonus(source):0;
    const competitive=[fullCost,fullCost*.75,fullCost*.5,fullCost*.25];
    const options=same?[...(score>=7?competitive.filter(aid=>aid>floor-oldBonus):[]),floor-oldBonus]:competitive;
    const base=options.find(n=>n+oldBonus<=room);
    if(!(base>0))continue;
    const contested=Object.entries(p.offers).some(([id,o])=>id!==t.id&&o.amount>=o.fullCost);
    const extra=contested&&base===fullCost&&score>=7&&draw<25?
     Math.max(0,Math.min(transferBonusLimit-oldBonus,500+250*(draw%7),Math.floor(room-base-oldBonus))):0;
    const annualBonus=oldBonus+extra;
    const amount=base+annualBonus;
    const reserved=Math.max(0,amount-existing);
    const depth=transferDepth(roster,swimmer,date);
    p.offers[t.id]={date,amount,fullCost,annualBonus,depth,opportunity:transferOpportunity(roster,swimmer,date,depth),reserved,room,impactScore:score};
    adjustRecruitLedger(x,t.id,y=>years.includes(y),reserved);
    slots--;
   }
  }
 }
 function* retentionRoster(x,team){
  const people=Object.values(x.commitments?.[team]||{}),modeled=new Set(people.map(p=>p.id));
  for(const p of people)yield {p};
  for(const a of Object.values(x.schools[team]?.athletes||{})){
   if(modeled.has(a.id)||a.departedOn)continue;
   const p=baselineRecruit(a);
   if(p)yield {p,athlete:a};
  }
 }
 function considerMidseasonTransfers(x,previous,date){
  const checkpoint=date.slice(0,4)+'-01-15';
  if(previous>=checkpoint||date<checkpoint)return;
  const nextSeason=seasonOf(date)+1;
  for(const team of Object.keys(x.schools))for(const {p,athlete} of retentionRoster(x,team)){
   if(!recruitEligible(p,date)||nextSeason>=p.entryYear+4)continue;
   const roll=hash((x.retentionSeed??x.recruitAI?.outsideSeed??1)+'|intent|'+team+'|'+p.id+'|'+nextSeason)/4294967296;
   if(roll<.02+Math.max(0,100-transferLoyalty(p,athlete??x.schools[team]?.athletes?.[p.id],date))*.002)
    (athlete||p).transferIntentFor=nextSeason;
  }
 }
 function settleRetention(x,date,members){
  const year=seasonOf(date);
  if(date<year+'-07-13')return;
  for(const [team,club] of Object.entries(x.schools))for(const [id,years] of Object.entries(club.roleDiscussions||{})){
   const source=years[year]?.source;
   if(!source||club.athletes?.[id]?.departedOn)continue;
   const portal=x.transferPortal??={};
   portal[team+':'+id+':'+year]??={from:team,personId:id,athleteId:id,openedOn:date,
    name:source.name,entryYear:source.entryYear,priorAward:source.aid,priorFullCost:source.fullCost??club.baselineAwards?.[id]?.fullCost,priorBonus:protectedBonus(source),source,offers:{}};
  }
  for(const team of Object.keys(x.schools))for(const {p,athlete} of retentionRoster(x,team)){
   if(p.departedOn||year<=firstTeamSeason(p)||year>=p.entryYear+4||p.retentionReviews?.[year]||
      x.transferPortal?.[team+':'+p.id+':'+year])continue;
   const amount=athlete?baselineAward(x,team,athlete,year,members?.[team]):
    window.CoachFinance?.annualRecruitAid(p,year)??p.aid??0;
   decideRetention(x,team,p,date,false,amount,!!athlete);
   if(athlete)athlete.retentionReviews=p.retentionReviews;
  }
 }
 function enroll(x,date){for(const team of Object.values(x.schools||{})){for(const p of team.fixedRecruits||[]){if(p.entryDate>date)continue;team.athletes??={};team.athletes[p.id]??={...initialAttributes(x,p),id:p.id,name:p.name,locationState:p.locationState,entryDate:p.entryDate,marks:p.marks||[],skills:{...x.profileSkills?.[preferenceId(p)]},fatigue:10+hash(p.id)%11,history:[]}}}for(const [id,people] of Object.entries(x.commitments||{})){let t=x.schools[id]??={trained:[],rested:[]};t.athletes??={};for(const p of Object.values(people)){if(!recruitEligible(p,date)||p.committedOn>date||(t.athletes[p.id]&&(!p.arrivalOn||!t.athletes[p.id].departedOn||p.arrivalOn<t.athletes[p.id].departedOn)))continue;const previous=p.transferFrom&&x.schools[p.transferFrom]?.athletes?.[p.id];t.athletes[p.id]={...initialAttributes(x,p),...previous,departedOn:null,id:p.id,name:p.name,locationState:p.locationState??previous?.locationState,entryDate:p.entryDate,arrivalOn:p.arrivalOn,fifthYear:!!p.fifthYear,marks:p.marks||[],skills:{...(previous?.skills??x.profileSkills?.[preferenceId(p)])},fatigue:previous?.fatigue??(10+hash(p.id)%11),history:previous?.history?.slice()||[]}}}}
 // Recruiting only needs the shared date and school to reject stale actions.
 // Do not expand the full marks dictionary just to check a tab's context.
 function calendarStamp(){try{const x=JSON.parse(gameStorage.getItem(key));if(x?.version===1)return JSON.stringify([x.date||start,x.activeSchool||null])}catch{}return JSON.stringify([start,null])}
 function state(){return load()}
 function selectSchool(id){let x=load();x.activeSchool=String(id||'demo').replace(/-w-2026$/,'');save(x)}
 function syncDate(date){let x=load();if(date&&date>x.date){x.date=date;save(x)}return x.date}
 function configureRecruitAI(ai){let x=load();if(x.recruitAI)throw Error('Recruiting AI already active');if(x.date!==start)throw Error('Recruiting AI must start on opening day');if(!ai||ai.version!==1)throw Error('Invalid recruiting AI');x.recruitAI=ai;save(x)}
 function ensureSoloClass(entryYear,school){
  if(!Number.isInteger(entryYear)||entryYear<2029)throw Error('Invalid recruiting class');
  const world=load();if(world.recruitAI)return;
  let ai=world.recruitSolo;
  if(!ai){ai=world.recruitSolo={version:1,random:(Math.random()*4294967296)>>>0||1,outsideSeed:1,player:school,teams:{},people:[],contacts:{},decisions:{},log:[]}}
  if(ai.entryYear===entryYear&&ai.player===school)return;
  ai.modeledClasses??=[];if(!ai.modeledClasses.includes(entryYear))ai.modeledClasses.push(entryYear);ai.entryYear=entryYear;ai.player=school;save(world);
 }
 function requestRecruitDecision(person,school,schoolName,date,playerState){
  const x=load();if(!person?.id||!school||date!==x.date)throw Error('Invalid recruiting request');
  let ai=x.recruitAI;if(ai&&ai.player!==school)throw Error('Wrong recruiting school');
  if(!ai){ai=x.recruitSolo??={version:1,random:(Math.random()*4294967296)>>>0||1,outsideSeed:1,player:school,teams:{},people:[],contacts:{},decisions:{},log:[]};ai.player=school;ai.entryYear=person.entryYear||2028;}
  ai.teams[school]??={id:school,name:schoolName,offers:[],calls:{},capacity:0,remaining26:0,gaps:{},pool:0,years:{}};
  if(!ai.people.some(p=>p.id===person.id))ai.people.push({id:person.id,name:person.name,profile:person.profile,datahubProfile:person.datahubProfile,locationState:person.locationState,ranking2028:person.ranking2028,marks:(person.marks||[]).filter(m=>m.date&&m.date<=date&&(!m.relay||m.relayLeadOff)&&!m.flag&&(!m.course||m.course==='SCY'))});
  let result;
  const decide=()=>{result=window.RecruitSeasonAI.tryDecision(x,ai,person.id,date,playerState)};
  if(window.CoachEnergy?.runWeek)window.CoachEnergy.runWeek(ai,date,rest(date),decide,true);
  else decide();
  save(x);return result;
 }
 // Evaluate departing event depth against swimmers who remain or have already committed.
 function futureGaps(world,id,date,entryYear,members){
  const team=world.schools[id]||{},target=entryYear+'-09-01',athletes=Object.values(team.athletes||{}),known=new Set(athletes.map(a=>a.id));
  const incoming=[...(team.fixedRecruits||[]),...Object.values(world.commitments?.[id]||{})].filter(p=>p.entryDate<=target&&!known.has(p.id));
  const events={};let unknown=0;
  for(const a of [...athletes,...incoming]){
   const now=eligible(a,date,members?.[a.id]),future=eligible(a,target,members?.[a.id]);
   if(!now&&!future)continue;
   if((!a.entryDate&&!grades[a.openingYear])||!(a.marks||[]).some(m=>transferMark(m,date)))unknown++;
   const factor=Math.max(.97,1-(a.history||[]).filter(h=>h.date<date).reduce((n,h)=>n+(h.delta||0),0));
   const best={};for(const m of a.marks||[])if(transferMark(m,date)){const t=m.seconds*factor;best[m.event]=Math.min(best[m.event]??Infinity,t)}
   for(const [event,time] of Object.entries(best))(events[event]??=[]).push({id:a.id,time,now,future});
  }
  let loss=0,filled=0;const gaps={};for(const [event,rows] of Object.entries(events)){
   const current=rows.filter(r=>r.now).sort((a,b)=>a.time-b.time),departures=current.slice(0,4).filter(r=>!r.future).sort((a,b)=>b.time-a.time),bench=rows.filter(r=>r.future&&!current.slice(0,4).some(p=>p.id===r.id)).sort((a,b)=>a.time-b.time);
   gaps[event]=[];for(const d of departures){loss++;const i=bench.findIndex(r=>r.time<=d.time*1.03);if(i>=0){filled++;bench.splice(i,1)}else gaps[event].push(d.time)}
  }
  return {gaps,loss,filled,continuity:loss?Math.round(100*filled/loss):100,unknown};
 }
 function startNextRecruitClass(world,date,recruitState){
  const previous=world.recruitAI,season=Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0),entryYear=season+2;
  if(!previous||entryYear<2029||entryYear<=(previous.entryYear||2028))return;
  const engine=window.RecruitSeasonAI;if(!engine?.generateClass)throw Error('Simulated recruiting class unavailable');
  const schools=[],schoolCosts={},baseline={};
  for(const t of Object.values(previous.teams)){
   schools.push({id:t.id,name:t.name});schoolCosts[t.name]=t.cost;
   const balances={},basis={},lastYear=entryYear+2;
   const released=releaseUnacceptedOffers(t.offers);
   const adjusted=y=>{
    const available=y===season?t.remaining27:t.years[y]??t.years[lastYear]??0,old=t.basis?.[y]??t.basis?.[lastYear];
    const budget=window.SchoolOffice?.budget?.(t.id,y)??old?.budget??2000000;
    const payroll=window.AssistantTeam?.annualPayroll(t.id,y)??old?.payroll??null;
    basis[y]={budget,payroll};
    return (Number(available)||0)+(y>=entryYear-1?released:0)+(old?budget-old.budget:0)+(old?.payroll!=null&&payroll!=null?old.payroll-payroll:0);
   };
   const currentBalance=adjusted(season),previousBalance=adjusted(entryYear-1);
   for(let y=entryYear;y<entryYear+4;y++)balances[y]=adjusted(y);
   const entryBalance=balances[entryYear];
   baseline[t.id]={remaining26:currentBalance,remaining27:previousBalance,years:balances,basis,pool:entryBalance-previousBalance,gaps:futureGaps(world,t.id,date,entryYear,recruitState?.members?.[t.id]).gaps,capacity:t.capacity,coaches:t.coaches};
  }
  const people=previous.cohorts?.[String(entryYear)]?.length?previous.cohorts[String(entryYear)]:engine.generateClass(previous.people,entryYear,previous.random^entryYear),archive=previous.archive||[];
  archive.push({entryYear:previous.entryYear||2028,decisions:previous.decisions,log:previous.log,teams:Object.fromEntries(Object.values(previous.teams).map(t=>[t.id,{visits:t.visits,offers:t.offers,commits:t.commits}]))});
  const next=engine.init({schools,schoolCosts,people,cohorts:previous.cohorts},baseline,{seed:previous.random,player:previous.player,entryYear,strategies:Object.fromEntries(Object.values(previous.teams).map(t=>[t.id,t.strategy]) )});next.archive=archive;world.recruitAI=next;
 }
 function refreshRecruitBudgets(ai,date){
  const season=Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0);
  for(const team of Object.values(ai.teams)){
   // Recruiting aid is based on the room freed between the two roster years.
   let poolChange=0;
   const entryYear=ai.entryYear||2028;
   for(const [year,previous] of Object.entries(team.basis||{})){
    const budget=window.SchoolOffice?.budget?.(team.id,Number(year),Number(year)===season?date:undefined);
    if(!Number.isFinite(budget)||budget===previous.budget)continue;
    const difference=budget-previous.budget;
    if(Number(year)===season)team.remaining26+=difference;
    if(Number(year)===season+1)team.remaining27+=difference;
    if(Object.hasOwn(team.years,year))team.years[year]+=difference;
    if(Number(year)===entryYear)poolChange+=difference;
    if(Number(year)===entryYear-1)poolChange-=difference;
    previous.budget=budget;
   }
   team.pool+=poolChange;
  }
 }
 function refreshAIStaff(ai,date){
  if(!window.AssistantTeam?.get)return;
  for(const team of Object.values(ai.teams||{})){
   if(!window.AssistantTeam.get(team.id))continue;
   const head=team.coaches?.find(c=>c.role==='head')||{id:'head',role:'head',capacity:60};
   const successor=window.SchoolOffice?.headAt(team.id,date);
   const updatedHead=successor&&successor.id!=='player'?{...head,name:successor.name,ability:successor.ability,headIdentity:successor.id}:head;
   team.coaches=[updatedHead,...window.AssistantTeam.active(team.id,date).filter(c=>c.id!==successor?.sourceId)];
   team.capacity=team.coaches.reduce((sum,c)=>sum+(c.capacity||0),0);
  }
 }
 function gainOpponentTrainingExperience(ai,date){
  if(rest(date))return;
  const season=Number(date.slice(0,4))-(date.slice(5)<'06-15'?1:0);
  if(date>=season+'-06-15'&&date<=season+'-11-30')return;
  for(const team of Object.values(ai.teams||{})){if(team.id===ai.player)continue;for(const coach of team.coaches||[])if(coach.experience)coach.experience.training=(coach.experience.training||0)+CoachEnergy.trainingHours}
 }
 function advance(){CoachEnergy.refresh?.();const rollbackKeys=['swim-dynasty-coach-hours-v3','swim-dynasty-staff-team-v1',key,'swim-dynasty-school-office-v1','swim-dynasty-recruit-v2'],before=rollbackKeys.map(k=>gameStorage.getItem(k));try{let x=load(),date=x.date,off=rest(date),workload=[],recruitState=null;if(!inPlaytest&&window.SchoolOffice?.departure?.(x.activeSchool,date))return {ok:false,date,departure:true};enroll(x,date);if(!off&&!(inPlaytest&&x.recruitAI?.player==='demo')&&!(CoachEnergy.spendGroup?CoachEnergy.spendGroup(date,CoachEnergy.trainingHours):CoachEnergy.spend(date,16,{split:true})))return {ok:false,date};settleTransfers(x,date,true);try{recruitState=JSON.parse(gameStorage.getItem('swim-dynasty-recruit-v2')||'null')}catch{}if(x.recruitAI){if(!window.RecruitSeasonAI)throw Error('Recruiting AI unavailable');startNextRecruitClass(x,date,recruitState);refreshRecruitBudgets(x.recruitAI,date);refreshAIStaff(x.recruitAI,date);gainOpponentTrainingExperience(x.recruitAI,date);const run=()=>window.RecruitSeasonAI.step(x,date,recruitState);if(CoachEnergy.runWeek)workload=CoachEnergy.runWeek(x.recruitAI,date,off,run);else run()}for(const id of [...schoolIds,...(x.schools.demo?['demo']:[])]){let team=x.schools[id]??={trained:[],rested:[]};team.calendar??=[];if(!team.calendar.some(w=>w.date===date))team.calendar.push({date,rest:off});if(summer(date)){let list=off?team.rested:team.trained;if(!list.includes(date))list.push(date)}const prepared=team.preparation?.date===date?team.preparation.hours:0;
 const context={x,id,staff:skillStaff(id,date)},quality=(window.AssistantTeam?.trainingFactor?.(id,date)||1);for(const a of Object.values(team.athletes||{}))if(eligible(a,date,recruitState?.members?.[id]?.[a.id])){ageConcern(x,id,a,date);step(a,date,off,quality,prepared,team.tutors?.date===date&&team.tutors.ids.includes(a.id),team.trainingPlan==='adaptive',context)}if(!off)settleSkills(x,id,date,recruitState)}let d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+6);cancelVisits(x,d.toISOString().slice(0,10),(id,v)=>{
  const decision=x.recruitAI?.decisions?.[id];
  return Object.entries(x.commitments||{}).some(([team,people])=>team!==v.school&&people[id])
   ||(decision&&decision!=='committed'&&decision!==v.school);
 },recruitState);
 d.setUTCDate(d.getUTCDate()+1);x.date=d.toISOString().slice(0,10);closeCredit(x,x.date);considerMidseasonTransfers(x,date,x.date);settleSigning(x,x.date);window.SchoolOffice?.checkSignings?.(x,x.date);openSummerPortal(x,x.date);settleRetention(x,x.date,recruitState?.members);settleTransfers(x,x.date);bidTransfers(x,x.date);if(x.recruitAI)startNextRecruitClass(x,x.date,recruitState);save(x);window.SchoolOffice?.advanceMarket?.(x.date,x);if(x.activeSchool)window.SchoolOffice?.onWeek(x.activeSchool,x.date,x);if(x.recruitAI)window.AssistantTeam?.syncFromAI(x.recruitAI);if(recruitState)gameStorage.setItem('swim-dynasty-recruit-v2',JSON.stringify(recruitState));return {ok:true,previous:date,date:x.date,rest:off,workload}}catch(err){for(let i=0;i<rollbackKeys.length;i++){if(before[i]===null)gameStorage.removeItem?.(rollbackKeys[i]);else gameStorage.setItem(rollbackKeys[i],before[i])}throw err}}
 function summerWeeks(id,before){let team=load().schools[id];return (team?.trained||[]).filter(d=>!before||d<before).length}
 function factor(id,before){return Math.max(.97,1-.0002*summerWeeks(id,before))}
 function athleteFactor(id,athlete,before){let a=load().schools[id]?.athletes?.[athlete];if(!a)return 1;return Math.max(.97,1-a.history.filter(h=>!before||h.date<before).reduce((sum,h)=>sum+h.delta,0))}
 function skillStaff(id,date){
  const head=window.SchoolOffice?.headAt(id,date)||{id:'player'};
  return [{...head,worker:'head'},...(window.AssistantTeam?.active(id,date)||[]).filter(c=>c.id!==head.sourceId).map(c=>({...c,worker:c.id}))];
 }
 function planSkills(id,date,coach,domain,hours,athlete,supervised=false){
  const x=load(), S=window.DynastySkills;
  const staff=skillStaff(id,date),worker=staff.find(c=>c.worker===coach), swimmer=x.schools[id]?.athletes?.[athlete];
  if((x.activeSchool||'demo')!==id||x.date!==date||!S.domains.includes(domain)||!worker||
     !Number.isInteger(hours)||hours<0||hours>8||(athlete&&(!swimmer||!eligible(swimmer,date,null)))||(!hours&&!athlete))throw Error('Invalid skill plan');
  const hoursKey='swim-dynasty-coach-hours-v3', prior=gameStorage.getItem(hoursKey);
  const notes=x.schools[id]?.researchNotes;
  if(hours&&(notes?.[domain]||0)<hours)throw Error('Complete specialty practice before reviewing it');
  if(hours&&(rest(date)||!CoachEnergy.spend(date,hours,{worker:coach,keep:CoachEnergy.trainingHours,kind:'research',split:false})))throw Error('Insufficient research hours');
  if(hours&&supervised&&coach!=='head'&&!CoachEnergy.spend(date,1,{worker:'head',keep:CoachEnergy.trainingHours,kind:'research'})){
   if(prior===null)gameStorage.removeItem(hoursKey);else gameStorage.setItem(hoursKey,prior);
   throw Error('Insufficient supervision hours');
  }
  if(hours){
   notes[domain]-=hours;
   const limits={Free:50,Back:54,Breast:61,Fly:54};
   const specialists=Object.values(x.schools[id]?.athletes||{}).filter(a=>eligible(a,date,null)&&((a.skills?.[domain]||0)>=25||(a.marks||[]).some(m=>m.event==='100 '+domain&&m.seconds<limits[domain]))).length;
   S.research(x,S.identity(id,worker),S.identity(id,staff[0]),domain,hours,specialists,supervised,Math.min(1.6, .5+coachRatings(worker).research/150+(supervised&&coach!=='head'?coachRatings(staff[0]).management/600:0)));
  }
  if(swimmer)swimmer.skillFocus=domain;
  try{save(x)}catch(e){if(prior===null)gameStorage.removeItem(hoursKey);else gameStorage.setItem(hoursKey,prior);throw e}
 }
 function coachRatings(c){
  const a=c?.ability||{},training=a.training??75,management=a.management??75,recruiting=a.recruiting??75;
  return {research:a.research??training,communication:a.communication??(management+recruiting)/2,negotiation:a.negotiation??management,management};
 }
 function counsel(team,id,date,worker=null,supervise=false){
  const x=load(),a=x.schools[team]?.athletes?.[id],p=a?.mind;
  if((x.activeSchool||'demo')!==team||date!==x.date||!p?.issue||!eligible(a,date,null)||p.talk===date)return false;
  const staff=skillStaff(team,date),lead=staff[0];
  if(worker&&!staff.some(c=>c.worker===worker))return false;
  const prior=gameStorage.getItem('swim-dynasty-coach-hours-v3');
  if(!CoachEnergy.spend(date,2,{worker,split:false,kind:'psychology',context:{athlete:a,world:x},keep:rest(date)?0:CoachEnergy.trainingHours}))return false;
  const issue=p.issue;
  const coach=staff.find(c=>c.worker===CoachEnergy.lastWorker?.())||lead;
  const review=supervise&&coach!==lead;
  if(review&&!CoachEnergy.spend(date,1,{worker:'head',keep:rest(date)?0:CoachEnergy.trainingHours,kind:'supervision'})){
   if(prior===null)gameStorage.removeItem('swim-dynasty-coach-hours-v3');else gameStorage.setItem('swim-dynasty-coach-hours-v3',prior);
   return false;
  }
  const key=window.DynastySkills.identity(team,coach),bonds=a.coachBonds??={},bond=bonds[key]||0;
  const factor=Math.min(1.5,.85+(coachRatings(coach).communication-75)/150+bond/400+(review?coachRatings(lead).management/600:0)+(coach===lead&&issue==='trust'?.12:0));
  window.DynastySkills.affect(a,(issue==='fatigue'?8:6)*factor,(issue==='lineup'?7:3)*factor);
  bonds[key]=bond+(100-bond)*.12;
  p.lastCoach=key;p.supervised=review;
  p.talk=date;p.sessions=(p.sessions||0)+1;p.lastIssue=issue;delete p.issue;
  if(issue==='lineup')recordRelationshipEffect(x,team,id,1);
  save(x);return true;
 }
 function settleSkills(x,id,date,recruitState){
  const S=window.DynastySkills;if(!S)return;
  const group=Object.values(x.schools[id]?.athletes||{}).filter(a=>!a.history.at(-1)?.medical&&eligible(a,date,recruitState?.members?.[id]?.[a.id]));
  const athletes=group.filter(a=>a.skillFocus);
  if(!group.length)return;
  const staff=skillStaff(id,date).map(c=>S.identity(id,c));
  for(const a of group){
   const bonds=a.coachBonds??={};
   for(const [i,key] of staff.entries()){
    const old=bonds[key]||0;
    bonds[key]=old+(100-old)*(i===0?.006:.012);
   }
  }
  // Learn through supervised work with specialists. Group teaching follows the swimmer's stroke.
  const limits={Free:50,Back:54,Breast:61,Fly:54};
  const counts={},groups=new Map();
  for(const a of group){
   let best=Infinity,d;
   const strong=new Set();
   for(const m of a.marks||[]){
    if(!m.event?.startsWith('100 ')||m.date>date||m.flag||m.relay&&!m.relayLeadOff||m.course&&m.course!=='SCY'||!(m.seconds>0))continue;
    const stroke=m.event.slice(4),ratio=m.seconds/limits[stroke];
    if(ratio<1)strong.add(stroke);
    if(ratio<best){best=ratio;d=stroke}
   }
   for(const key of strong)counts[key]=(counts[key]||0)+1;
   if(d)groups.set(a,d);
  }
  for(const [d,n] of Object.entries(counts))for(const coach of staff){
   const pool=(x.research??={})[coach]??={};
   pool[d]=(pool[d]||0)+.16*(1-Math.exp(-n/3));
  }
  const levels=Object.fromEntries(Object.keys(limits).map(d=>[d,S.knowledge(x,staff,d)]));
  for(const [a,d] of groups)if(a.skillFocus!==d)S.teach?.(a,d,levels[d]);
  for(const [a,d] of groups)if(a.history.at(-1)?.tutor)S.teach(a,d,levels[d]);
  const practiced=new Set();
  for(const a of athletes){
   const week=a.history.at(-1);
   if(week?.date!==date||week.skillPractice)continue;
   S.practice(a,a.skillFocus,S.knowledge(x,staff,a.skillFocus));
   week.delta*=.95;
   week.fatigue=a.fatigue;
   week.skillPractice=true;
   practiced.add(a.skillFocus);
  }
  const notes=x.schools[id].researchNotes??={};
  for(const domain of practiced)notes[domain]=Math.min(16,(notes[domain]||0)+4);
 }
 function returningAthletes(x,team,date,members){
  const year=seasonOf(date),club=x.schools[team];
  if(!club||date<year+'-06-15'||date>year+'-07-12')return [];
  const roster=Object.values(club.athletes||{}).filter(a=>eligible(a,year+'-09-01',members?.[a.id]));
  return [...retentionRoster(x,team)].flatMap(({p,athlete})=>{
   const key=team+':'+p.id+':'+year;
   if(p.departedOn||year<=firstTeamSeason(p)||year>=p.entryYear+4||p.retentionReviews?.[year]||
      p.annualAid?.[year]!=null||x.transferPortal?.[key]||club.retentionTalks?.[year]?.[p.id]||
      club.roleDiscussions?.[p.id]?.[year]?.source)return [];
   const estimate=club.baselineAwards?.[p.id];
   const fullCost=p.annualFullCost??p.fullCost??estimate?.fullCost??(estimate?.fraction>0?estimate.amount/estimate.fraction:undefined);
   if(!(fullCost>0))return [];
   const award=athlete?baselineAward(x,team,athlete,year,members):CoachFinance.annualRecruitAid(p,year);
   const bonus=protectedBonus(p);
   const depth=transferDepth(roster,athlete||p,date).filter(mark=>mark.rank<=4);
   return [{p,athlete,id:p.id,name:p.name,fullCost,award,bonus,base:award-bonus,depth,years:p.entryYear+4-year,
    contribution:depth.reduce((sum,mark)=>sum+5-mark.rank,0)}];
  });
 }
 function retentionCandidates(team,date,members){
  return returningAthletes(load(),team,date,members).map(({p,athlete,...candidate})=>candidate);
 }
 function negotiateRetention(team,id,date,base,bonus,room,members){
  const x=load(),year=seasonOf(date);
  if(x.date!==date||(x.activeSchool||'demo')!==team)throw Error('Retention negotiation unavailable');
  const candidate=returningAthletes(x,team,date,members).find(row=>row.id===id);
  if(!candidate)throw Error('Retention negotiation unavailable');
  if(!cents(base)||!cents(bonus))throw Error('Invalid retention precision');
  base=Math.round(base*100)/100;
  bonus=Math.round(bonus*100)/100;
  if(!Number.isFinite(base)||base<candidate.base||base>Math.max(candidate.base,candidate.fullCost)||
     !Number.isFinite(bonus)||bonus<candidate.bonus||bonus>transferBonusLimit)throw Error('Protected aid cannot be reduced');
  const total=addMoney(base,bonus);
  // Preserve an old fractional estimate rather than rewriting historical aid.
  const increase=addMoney(total,-candidate.award);
  const years=Array.from({length:candidate.p.entryYear+4-year},(_,i)=>year+i);
  const ledger=x.recruitAI?.teams?.[team];
  const limits=ledger?years.map(y=>y===year?ledger.remaining26:y===year+1?ledger.remaining27:ledger.years[y]):[];
  if(!(increase>0)||!Number.isFinite(room)||increase>Math.min(room,...limits.filter(Number.isFinite)))
   throw Error('Insufficient scholarship room');
  const previousHours=gameStorage.getItem('swim-dynasty-coach-hours-v3');
  if(!CoachEnergy.spend(date,2,{keep:rest(date)?0:CoachEnergy.trainingHours,kind:'roster',split:false}))throw Error('Insufficient hours');
  try{
   const {p,athlete}=candidate,loyalty=transferLoyalty(p,athlete,date);
   const impact=Math.min(1,(base-candidate.base+.25*(bonus-candidate.bonus))/candidate.fullCost);
   const outsideIntent=(athlete||p).transferIntentFor===year;
   const probability=Math.max(.10,Math.min(.97,.42+loyalty*.003+impact*.45-(outsideIntent ? .30 : 0)));
   // Mix the hash so adjacent season numbers do not produce nearly identical draws.
   let draw=hash((x.retentionSeed??x.recruitAI?.outsideSeed??1)+'|retain-offer|'+team+'|'+id+'|'+year);
   draw=Math.imul(draw^draw>>>16,0x7feb352d);
   draw=Math.imul(draw^draw>>>15,0x846ca68b);
   const roll=((draw^draw>>>16)>>>0)/4294967296;
   const accepted=roll<probability;
   const result={id,name:candidate.name,date,fullCost:candidate.fullCost,previous:candidate.award,
    previousBonus:candidate.bonus,base,bonus,accepted,hours:2,increase:accepted?increase:0,probability,
    contribution:candidate.contribution};
   const talks=(x.schools[team].retentionTalks??={});
   (talks[year]??={})[id]=result;
   if(accepted){
    const record=athlete||p;
    (record.retentionReviews??={})[year]={date,outcome:'staying',chance:0};
    record.annualBonus=bonus;
    if(athlete)(athlete.retentionRaises??={})[year]={team,increase,endYear:p.entryYear+4};
    else (p.annualAid??={})[year]=total;
    adjustRecruitLedger(x,team,y=>years.includes(y),increase);
   }
   save(x);
   return result;
  }catch(error){
   if(previousHours===null)gameStorage.removeItem('swim-dynasty-coach-hours-v3');
   else gameStorage.setItem('swim-dynasty-coach-hours-v3',previousHours);
   throw error;
  }
 }
 function fifthYearCandidates(team,date,members){
  const x=load(),year=seasonOf(date),club=x.schools[team];
  if(!club)return [];
  return [...retentionRoster(x,team)].filter(({p,athlete})=>p.entryYear+4===year&&!p.departedOn&&!p.fifthYear&&grades[athlete?.openingYear]!==5&&
   !p.retentionReviews?.[year]&&!x.transferPortal?.[team+':'+p.id+':'+year]?.closed).map(({p,athlete})=>({
   id:p.id,name:p.name,loyalty:p.loyalty??100,opportunity:rosterEvidence(club,p,date).opportunity,
   aid:athlete?baselineAward(x,team,athlete,year-1,members):Math.max(0,CoachFinance.annualRecruitAid(p,year-1))
  }));
 }
 function inviteFifthYear(team,id,date,room,members){
  const x=load(),year=seasonOf(date);
  if(x.date!==date||x.activeSchool!==team||date>year+'-07-12')throw Error('Fifth-year invitation unavailable');
  const candidate=fifthYearCandidates(team,date,members).find(row=>row.id===id);
  if(!candidate||!Number.isFinite(room)||candidate.aid>Math.max(0,room))throw Error('Fifth-year budget unavailable');
  const {p,athlete}=[...retentionRoster(x,team)].find(row=>row.p.id===id);
  const prior=gameStorage.getItem('swim-dynasty-coach-hours-v3');
  if(!CoachEnergy.spend(date,2,{keep:rest(date)?0:CoachEnergy.trainingHours,kind:'roster',split:false}))throw Error('Insufficient hours');
  try{
   decideRetention(x,team,p,date,true,candidate.aid,!!athlete);
   const accepted=p.retentionReviews[year].outcome==='fifth-year';
   if(athlete){
    athlete.retentionReviews=p.retentionReviews;
    if(accepted)athlete.fifthYearAward={year,amount:candidate.aid};
   }else if(accepted)(p.annualAid??={})[year]=candidate.aid;
   save(x);
   return {accepted,hours:2,aid:candidate.aid,cost:accepted?candidate.aid:0};
  }catch(error){
   if(prior===null)gameStorage.removeItem('swim-dynasty-coach-hours-v3');else gameStorage.setItem('swim-dynasty-coach-hours-v3',prior);
   throw error;
  }
 }
 function renewRecruitAid(team,person,date,amount,room,fullCost,annualBonus){
  const x=load(), p=x.commitments?.[team]?.[person], year=CoachFinance.period(date);
  if(!p||p.departedOn||x.date!==date||(x.activeSchool||'demo')!==team||year<=firstTeamSeason(p)||year>p.entryYear+4||p.retentionReviews?.[year]||p.annualAid?.[year]!=null)throw Error('Annual review unavailable');
  const fifth=year===p.entryYear+4;
  const previous=CoachFinance.annualRecruitAid(p,year-1);
  const allowance=protectedBonus(p);
  annualBonus??=allowance;
  // Review amounts are currency, including the derived scholarship component.
  if(!cents(amount)||!cents(annualBonus))throw Object.assign(Error('Invalid annual award precision'),{code:'AWARD_PRECISION'});
  amount=Math.round(amount*100)/100;
  annualBonus=Math.round(annualBonus*100)/100;
  const priorCost=p.annualFullCost??p.fullCost??fullCost??0;
  const cost=fullCost??priorCost;
  const maximum=addMoney(Math.max(addMoney(previous,-allowance),cost),annualBonus);
  const increase=addMoney(amount,-previous);
  if(annualBonus<allowance||(Number.isFinite(amount)&&addMoney(cost,-addMoney(amount,-annualBonus))>addMoney(priorCost,-addMoney(previous,-allowance))))throw Object.assign(Error('Protected aid cannot be reduced'),{code:'PROTECTED_AID'});
  if(!Number.isFinite(annualBonus)||annualBonus>transferBonusLimit||!Number.isFinite(amount)||amount<annualBonus||amount>maximum||!Number.isFinite(room)||(fifth?amount:increase)>Math.max(0,room))throw Error('Invalid annual award');
  (p.annualAid??={})[year]=amount;
  p.annualBonus=annualBonus;
  p.annualFullCost=cost;
  if(!fifth)adjustRecruitLedger(x,team,y=>y>=year&&y<p.entryYear+4,increase);
  if(fifth||date>=year+'-07-13')decideRetention(x,team,p,date,fifth,amount);
  save(x);
 }
 return {swimmerPreferences,recruitingClosed,signingEvent,tutorEffect,defaultsKey,defaults,editAttributes,developmentTrait,baseFactor,creditLimit,phaseFor,coachingStyle,staffCare,recoveryProfile,planTraining,developmentPlan,chooseTraining,chooseTrainingLoad,coachRatings,creditQuote,financeTransfer,visitReserve,expenseQuote,financeExpense,strokePar,concernWeight,specialtyFit,counsel,editSwimmerPreferences,editAthleteSkills,editRecruitSkills,editSwimmerBase,editCoachResearch,editCoachTemplate,applyProfileTemplates,transferSource,transferAffinity,recruitAffinity,recruitProjection,recordRecruitAffinityCall,recordManualAffinityCall,recruitConversation,suggestedRecruitTopic,recordRecruitTopicCall:talkRecruitTopic,addCommitmentAffinity,serialize,protectedBonus,regionalFit,eligible,expectedDevelopment,academicFit,registerTransferFunding,replaceableTransfer,prepareTransfer,transferReplacements,replacementStatus,firstTeamSeason,discussRole,relationshipAction,recordMajorLineup,signingDate,flipLocked,preSignAction,contactTransfer,offerTransfer,raceMorale,recruitEligible,retentionOdds,retentionCandidates,negotiateRetention,fifthYearCandidates,inviteFifthYear,renewRecruitAid,skillStaff,planSkills,state,futureDepth:futureGaps,ensureSoloClass,calendarStamp,selectSchool,syncDate,advance,configureRecruitAI,requestRecruitDecision,recordRecruitVisit,clearUpcomingRecruitVisits,rest,summerWeeks,factor,athleteFactor,register,commit,revokeCommitment,recruitsAt,start,key,currency};
})();
