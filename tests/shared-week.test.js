const test=require('node:test'),assert=require('node:assert/strict');
test('pre-week transfer, decision bonus, training, calls and shared hosting consume one capacity',()=>{
 const db=new Map();
 global.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const h=require('../coach-energy.js'),date='2026-09-14';
 h.selectTeam('test',[]);
 const school={id:'test',coaches:h.roster()},ai={player:'demo',teams:{test:school}};
 assert.ok(h.spend(date,24,{keep:24,kind:'transfer'}));
 h.runWeek(ai,date,false,()=>{
  const row=school.workWeeks[date];
  assert.equal(row.work.head,48);
  row.work.head+=2;row.bonus.head=2;
 },true);
 assert.equal(h.remaining(date),34);
 const [report]=h.runWeek(ai,date,false,()=>{
  const row=school.workWeeks[date];
  assert.equal(row.work.head,50);
  row.visits=1;
  row.work=h.allocate(school.coaches,row.work,2,8);
  assert.equal(h.allocate(school.coaches,row.work,1,8),null);
 });
 const c=report.coaches[0];
 assert.deepEqual([c.training,c.recruitingCalls,c.visits,c.otherActions.transfer,c.otherActions.bonusResearch,c.total],[24,2,8,24,2,60]);
 assert.equal(h.remaining(date),0);
 assert.equal(h.spend(date,1),false);
 assert.equal(h.runWeek(ai,'2026-09-21',true,()=>{})[0].coaches[0].total,0);
});
