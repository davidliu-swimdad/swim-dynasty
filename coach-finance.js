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
 function summary(team,date,count,aid=0,reserved=0,extra=0){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(count)||count<0||[aid,reserved,extra].some(n=>!Number.isFinite(n)||n<0))throw Error('Invalid budget input');const y=period(date),recorded=load()[teamKey(team)]?.[y]||{},expenses={...recorded,equipment:(recorded.equipment||0)+annualEquipment,travel:(recorded.travel||0)+annualTeamTravel,visits:automaticVisits(team,y)},payroll=window.AssistantTeam?.annualPayroll(team,y)??count*salary,spent=Object.values(expenses).reduce((s,n)=>s+n,0),annualBudget=window.SchoolOffice?.budget(team,y,date)??budget,remaining=annualBudget+extra-payroll-aid-reserved-spent;return {year:y,budget:annualBudget,extra,assistants:count,payroll,expense:payroll,aid,reserved,expenses,spent,remaining}}
 function spend(team,date,category,amount,count=0,aid=0,reserved=0,extra=0){if(!['recruiting','travel','equipment'].includes(category)||!Number.isFinite(amount)||amount<=0)return false;const b=summary(team,date,count,aid,reserved,extra);if(b.remaining<amount)return false;let x=load(),id=teamKey(team),y=period(date);x[id]??={};x[id][y]??={};x[id][y][category]=(x[id][y][category]||0)+amount;gameStorage.setItem(key,JSON.stringify(x));return true}
 function settle(team,date,count){return summary(team,date,count)}
 return {summary,spend,settle,period,budget,salary,annualEquipment,annualTeamTravel,key};
})();
