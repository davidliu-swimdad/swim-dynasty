'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
for(const lang of ['en','zh']){
 test('weekly event report includes every result and prior-week delta ('+lang+')',()=>{
  const html=fs.readFileSync('training.'+lang+'.html','utf8');
  const start=html.indexOf('function renderWeekly(){'),end=html.indexOf('function renderProfile(){',start);
  assert(start>=0&&end>start);
  const rows=Array.from({length:12},(_,i)=>({id:'s'+i,total:50+i,base:51+i,estimate:i===11}));
  const names=Object.fromEntries(rows.map(r=>[r.id,'Swimmer '+r.id]));
  const game={week:2,weekly:{1:{'100 Free':rows.map(r=>({...r,total:r.total+0.5}))},2:{'100 Free':rows}}};
  const nodes={eventTabs:{firstElementChild:true,querySelectorAll:()=>[]},result:{}};
  let rendered;
  const ctx=vm.createContext({game,names,events:['100 Free'],activeEvent:'100 Free',el:id=>nodes[id],time:String,esc:String,dateFor:()=> '2026-06-29',difference:n=>n,round:n=>n,table:(headers,rs)=>{rendered=rs;return 'TABLE'}});
  vm.runInContext(html.slice(start,end)+'\nrenderWeekly()',ctx);
  assert.equal(rendered.length,12);
  assert.equal(rendered[11][0],'12 · Swimmer s11');
  assert.match(rendered[11][2],/Converted|换算/);
  assert.equal(rendered[11][3],-1);
  assert.equal(rendered[11][4],-0.5);
  assert.match(nodes.result.innerHTML,/All 12 swimmers|全部 12 名队员/);
  game.weekly[2]['100 Free']=[];
  vm.runInContext('renderWeekly()',ctx);
  assert.doesNotMatch(nodes.result.innerHTML,/All 12 swimmers|全部 12 名队员|TABLE/);
 });
}
