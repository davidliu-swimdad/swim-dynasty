'use strict';
(function(root){
 const fallback={recruit:'baseline',training:'balanced',management:'retain',research:'rotate'};
 function opening(){return {...fallback}}
 function opponent(team,seed){
  const strategy=opening();
  let roll=seed>>>0;
  for(const letter of team)roll=Math.imul(roll^letter.charCodeAt(0),16777619)>>>0;
  if(roll%8===0)strategy.recruit='adaptive';
  return strategy;
 }
 function recommend(previous,contract,prior,context){
  const next={...previous};
  if(!contract)return next;
  if(context){
   const {room=0,gaps=0,committed=0}=context;
   next.management=room<50000?'economize':gaps>committed?'reinforce':'retain';
  }
  if(prior&&contract.budget<prior.budget){
   next.management='economize';next.research='pause';
  }else if(prior&&contract.budget>prior.budget&&previous.management==='economize'){
   next.management='retain';next.research=contract.rank<=3?'focus':'rotate';
  }
  if(contract.rank<=3)next.training='race';
  else if(prior?.rank<=3)next.training='balanced';
  if(contract.commitments>=(prior?.commitments??3)+1)next.recruit='broad';
  else if(contract.rank<=3)next.recruit='focus';
  return next;
 }
 function effectiveRecruitment(plan,style,playerLed){
  const preference=plan?.recruit||'adaptive';
  return playerLed?preference:(({title:'focus',growth:'broad',cautious:'baseline'})[style]||preference);
 }
 function staffPlan(strategy,assistants){
  const available=assistants.filter(coach=>!coach.end);
  if(strategy.management==='economize')return available.map(coach=>[coach.id,'balanced']);
  const metric=strategy.management==='reinforce'?'recruiting':'training';
  const lead=[...available].sort((a,b)=>b.ability[metric]-a.ability[metric]||a.id.localeCompare(b.id))[0];
  return available.map(coach=>[coach.id,coach.id===lead?.id?metric:'balanced']);
 }
 root.CoachStrategy={opening,opponent,recommend,effectiveRecruitment,staffPlan};
 if(typeof module!=='undefined')module.exports=root.CoachStrategy;
})(typeof window==='undefined'?globalThis:window);
