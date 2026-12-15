'use strict';
(function(root){
 const domains=['start','turn','dolphin','Free','Back','Breast','Fly','exchange'];
 const level=x=>100*(1-Math.exp(-(x||0)/160));
 const ability=record=>75+25*(1-Math.exp(-Object.values(record||{}).reduce((a,b)=>a+b,0)/400));
 function identity(team,coach){
  const id=coach.sourceId||coach.id.replace(/^promoted:/,'');
  return coach.researchIdentity||coach.marketKey||team+':'+id;
 }
 function knowledge(world,staff,domain){
  return Math.min(100,staff.map(id=>level(world.research?.[id]?.[domain])).sort((a,b)=>b-a)
   .reduce((sum,value,i)=>sum+value/(i===0?1:4*i),0));
 }
 function research(world,worker,head,domain,hours,specialists,supervised,quality=1){
  const pool=world.research??={};
  const record=pool[worker]??={};
  const startingExperience=record[domain]||0;
  const rosterFactor=1+.25*(1-Math.exp(-specialists/3));
  for(let hour=0;hour<hours;hour++){
   const experience=record[domain]||0;
   const efficiency=1/Math.sqrt(1+experience/80);
   record[domain]=experience+quality*ability(record)/75*rosterFactor*efficiency;
  }
  const gain=record[domain]-startingExperience;
  if(worker!==head&&supervised){
   const lead=pool[head]??={};
   lead[domain]=(lead[domain]||0)+gain*.15;
  }
 }
 // Stable simulated learning response, independent of best times and school.
 function fit(a,d){
  if(Number.isFinite(a.learning?.[d]))return a.learning[d];
  let n=2166136261;
  for(const ch of String(a.id)+'|learn|'+d)n=Math.imul(n^ch.charCodeAt(0),16777619);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return .55+((n^(n>>>16))>>>0)%901/1000;
 }
 const bound=x=>Math.min(100,Math.max(0,x));
 function mood(a){return a.mind??={morale:65,confidence:65}}
 function affect(a,m,c,issue,date){
  const p=mood(a);
  p.morale=bound(p.morale+m);p.confidence=bound(p.confidence+c);
  if(issue){p.issue=issue;p.since=date}
 }
 function readiness(a,race=false){
  const p=a?.mind,prep=a?.meetPrep;
  const adjustment=race&&prep?.peak?((74-prep.form)*.00012+(80-prep.ready)*.00015):0;
  if(!p)return 1+adjustment;
  return race?1+adjustment-((p.morale-65)*.000045+(p.confidence-65)*.000075):
   1+(p.morale-65)*.003+(p.confidence-65)*.0015;
 }
 function recover(a,date,rest){
  const p=mood(a);
  if(p.updated===date)return;
  p.updated=date;
  if(p.issue&&Date.parse(date)-Date.parse(p.since)>=56*86400000)delete p.issue;
  affect(a,(65-p.morale)*(rest?.3:.08),(65-p.confidence)*.05);
  if(!rest&&!p.issue&&a.fatigue>=65&&a.history.length%12===0&&fit(a,'load')<1)
   affect(a,-8,-3,'fatigue',date);
 }
 function teach(a,d,knowledge){
  if(!knowledge)return;
  const skills=a.skills??={},prior=skills[d]||0;
  const gain=(1-prior/100)*fit(a,d)*knowledge*.015*readiness(a);
  skills[d]=Math.min(100,prior+gain);
  a.taught=(a.taught||0)+skills[d]-prior;
 }
 function practice(athlete,domain,knowledge){
  const skills=athlete.skills??={};
  const prior=skills[domain]||0;
  skills[domain]=Math.min(100,prior+(1-prior/100)*(.45+knowledge*.045*fit(athlete,domain))*readiness(athlete)*(1-athlete.fatigue/160));
  athlete.fatigue=Math.min(80,athlete.fatigue+2);
 }
 function seconds(skills,event,leg=0){
  const [yards,stroke]=event.split(' ');
  const turns=Math.max(0,Number(yards)/25-1);
  const entry=leg?.18*(skills.exchange||0):.12*(skills.start||0);
  const turn=Math.min(12,turns)*.045*(skills.turn||0);
  const underwater=Math.min(8,turns+1)*.035*(skills.dolphin||0)*(stroke==='Breast'?.2:stroke==='IM'?.8:1);
  const technique=Math.max(turn,underwater)+.5*Math.min(turn,underwater);
  const strokeSkill=stroke==='IM'?['Free','Back','Breast','Fly'].reduce((sum,s)=>sum+(skills[s]||0),0)/4:skills[stroke]||0;
  return (entry+technique+Math.min(5,Number(yards)/100)*.15*strokeSkill)/100;
 }
 root.DynastySkills={fit,teach,affect,readiness,recover,domains,identity,knowledge,research,practice,seconds,level,ability};
})(typeof window==='undefined'?globalThis:window);
