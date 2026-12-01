'use strict';
// Dedicated annual salary envelope; amounts are game assumptions, not real contracts.
window.CoachFinance=(()=>{
 const key='swim-dynasty-coach-payroll-v1',budget=500000,salary=70000;
 function load(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
 function period(date){const y=Number(date.slice(0,4)),md=date.slice(5);return md<'06-15'?y-1:y}
 function settle(team,date,count){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(count)||count<0)throw Error('Invalid payroll input');let state=load(),id=String(team||'demo').replace(/-w-2026$/,''),year=period(date);state[id]??={};if(!state[id][year]||state[id][year].assistants!==count){const total=count*salary;state[id][year]={budget,assistants:count,expense:total,remaining:budget-total};localStorage.setItem(key,JSON.stringify(state))}return state[id][year]}
 return {settle,period,budget,salary};
})();
