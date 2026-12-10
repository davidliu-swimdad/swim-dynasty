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
 function research(world,worker,head,domain,hours,specialists,supervised){
  const pool=world.research??={};
  const record=pool[worker]??={};
  const startingExperience=record[domain]||0;
  const rosterFactor=1+.25*(1-Math.exp(-specialists/3));
  for(let hour=0;hour<hours;hour++){
   const experience=record[domain]||0;
   const efficiency=1/Math.sqrt(1+experience/80);
   record[domain]=experience+ability(record)/75*rosterFactor*efficiency;
  }
  const gain=record[domain]-startingExperience;
  if(worker!==head&&supervised){
   const lead=pool[head]??={};
   lead[domain]=(lead[domain]||0)+gain*.15;
  }
 }
 function practice(athlete,domain,knowledge){
  const skills=athlete.skills??={};
  const prior=skills[domain]||0;
  skills[domain]=Math.min(100,prior+(1-prior/100)*(.45+knowledge*.02)*(1-athlete.fatigue/160));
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
 root.DynastySkills={domains,identity,knowledge,research,practice,seconds,level,ability};
})(typeof window==='undefined'?globalThis:window);
