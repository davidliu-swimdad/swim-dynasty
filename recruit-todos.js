'use strict';
// Derived from the current save; opening the dashboard never creates or changes tasks.
window.RecruitTodos={build(people,entries,resolved,date,calledThisWeek=new Set()){
 const now=Date.parse(date+'T12:00:00Z'), tasks=[];
 for(const p of people){
  const x=entries?.[p.id];if(!x||x.committed||resolved.has(p.id))continue;
  let kind=null,deadline=null,priority=0;
  if(x.offered&&x.deadline){const days=Math.round((Date.parse(x.deadline+'T12:00:00Z')-now)/86400000);if(days>=0&&days<=7){kind='deadline';deadline=x.deadline;priority=0}}
  if(!kind&&!x.offered&&x.visit&&x.visit<=date){kind='offer';priority=1}
  if(!kind&&!x.offered&&!x.visit&&x.calls===1&&!calledThisWeek.has(p.id)){kind='second-call';priority=2}
  if(kind)tasks.push({id:p.id,name:p.name,kind,deadline,priority});
 }
 return tasks.sort((a,b)=>a.priority-b.priority||(a.deadline||'').localeCompare(b.deadline||'')||a.name.localeCompare(b.name)||String(a.id).localeCompare(String(b.id)));
}};
