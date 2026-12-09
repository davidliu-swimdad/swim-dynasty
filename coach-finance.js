'use strict';
// Annual team envelope. Values are gameplay assumptions, not actual university budgets.
window.CoachFinance=(()=>{
 const gameStorage=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='1'?sessionStorage:localStorage;
 const key='swim-dynasty-team-budget-v1',budget=2000000,salary=70000,annualEquipment=30000,annualTeamTravel=75000;
 function load(){try{return JSON.parse(gameStorage.getItem(key))||{}}catch{return {}}}
 function period(date){const y=Number(date.slice(0,4)),md=date.slice(5);return md<'06-15'?y-1:y}
 function teamKey(team){return String(team||'demo').replace(/-w-2026$/,'')}
 let cachedWorld=null,cachedVisits={};
 function automaticVisits(team,year){
  if(!window.Dynasty?.state)return 0;
  const raw=gameStorage.getItem('swim-dynasty-unified-v1');
  if(raw===null||raw!==cachedWorld){
   const ai=window.Dynasty.state()?.recruitAI;cachedVisits={};
   for(const cohort of ai?[...(ai.archive||[]),ai]:[])for(const [id,t] of Object.entries(cohort.teams||{}))for(const v of t.visits||[]){
    if(!v.date)continue;const key=id+'|'+period(v.date);cachedVisits[key]=(cachedVisits[key]||0)+(Number(v.cost)||0);
   }
   cachedWorld=raw;
  }
  return cachedVisits[teamKey(team)+'|'+year]||0;
 }
 // Each class draws aid in its four enrollment years. Signed records supersede
 // tentative offers from the recruiting screen, including offers in older saves.
 function scholarshipReserve(team,year,state,world){
  const id=teamKey(team),signed=world?.commitments?.[id]||{};
  const withdrawn=new Set((world?.revokedCommitments?.[id]||[]).map(p=>String(p.personId)));
  const enrolled=p=>year>=(Number(p.entryYear)||2028)&&year<(Number(p.entryYear)||2028)+4;
  let total=0;
  for(const p of Object.values(signed))if(enrolled(p))total+=Number(p.aid)||0;
  for(const [person,p] of Object.entries(state?.people?.[id]||{})){
   if(signed[person]||withdrawn.has(person)||!(p.offered||p.committed)||!enrolled(p))continue;
   total+=(Number(p.cost)||0)*(Number(p.percent)||0)/100;
  }
  return total;
 }
 function classBuffer(team,year,state){
  const value=state?.buffers?.[teamKey(team)];
  return typeof value==='number'?(year===2028?value:0):(value?.[year]||0);
 }
 function salaryRoom(start,lastYear,balance){
  const first=period(start);
  let limit=Infinity;
  for(let y=first;y<=Math.max(first+1,lastYear);y++){
   const end=Date.parse((y+1)+'-06-15');
   const fraction=y===first?(end-Date.parse(start))/(end-Date.parse(y+'-06-15')):1;
   limit=Math.min(limit,balance(y)/fraction);
  }
  return Math.floor(limit);
 }
 function summary(team,date,count,aid=0,reserved=0,extra=0){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(count)||count<0||[aid,reserved,extra].some(n=>!Number.isFinite(n)||n<0))throw Error('Invalid budget input');const y=period(date),recorded=load()[teamKey(team)]?.[y]||{},expenses={...recorded,equipment:(recorded.equipment||0)+annualEquipment,travel:(recorded.travel||0)+annualTeamTravel,visits:(recorded.visits||0)+automaticVisits(team,y)},payroll=window.AssistantTeam?.annualPayroll(team,y)??count*salary,spent=Object.values(expenses).reduce((s,n)=>s+n,0),annualBudget=window.SchoolOffice?.budget(team,y,date)??budget,remaining=annualBudget+extra-payroll-aid-reserved-spent;return {year:y,budget:annualBudget,extra,assistants:count,payroll,expense:payroll,aid,reserved,expenses,spent,remaining}}
 function spend(team,date,category,amount,count=0,aid=0,reserved=0,extra=0){if(!['recruiting','travel','equipment','visits'].includes(category)||!Number.isFinite(amount)||amount<=0)return false;const b=summary(team,date,count,aid,reserved,extra);if(b.remaining<amount)return false;let x=load(),id=teamKey(team),y=period(date);x[id]??={};x[id][y]??={};x[id][y][category]=(x[id][y][category]||0)+amount;gameStorage.setItem(key,JSON.stringify(x));return true}
 function settle(team,date,count){return summary(team,date,count)}
 return {scholarshipReserve,classBuffer,salaryRoom,summary,spend,settle,period,budget,salary,annualEquipment,annualTeamTravel,key};
})();
