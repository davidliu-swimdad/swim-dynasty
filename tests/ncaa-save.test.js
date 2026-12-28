'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{for(const lang of ['zh','en']){
 const html=fs.readFileSync(`training.${lang}.html`,'utf8');
 const start=html.indexOf("el('ncaaSaved').onclick=async e=>"),end=html.indexOf('function renderNcaa()',start);
 assert(start>=0&&end>start);let resolveSave,updates=0,message='',outcome={standings:[{id:'stanford',team:'Stanford',points:577}]};
 let draft=['a','b','c','d'],individual=['b','a'];const feedback={textContent:''},box={querySelector:selector=>selector==='[data-ncaa-feedback]'?feedback:null,querySelectorAll:selector=>selector==='[data-ncaa-event]'?draft.map(value=>({value,dataset:{ncaaEvent:'400 Free Relay'}})):[{dataset:{ncaaIndividual:'50 Free'},selectedOptions:individual.map(value=>({value}))}]},game={week:1,ncaa2029:{lineup:{'50 Free':['a','b'],'400 Free Relay':['a','b','c','d']}}};
 let loyaltyWrites=0;
 const ctx={Dynasty:{recordMajorLineup:()=>loyaltyWrites++},SchoolOffice:{recordChampionship:()=>{}},el:()=>box,game,snapshot:{id:'stanford'},savedNcaaTeams:()=>[{id:'stanford',swimmers:[]}],dateFor:()=> '2029-03-19',Ncaa2029:{validate:()=>null,automatic:()=>({'400 Free Relay':draft}),qualifyingTimes:()=>({}),settle:()=>outcome,individual:['50 Free'],relay:{'400 Free Relay':[]}},remember:()=>new Promise(r=>{resolveSave=r}),update:()=>updates++,notify:s=>message=s,Error};
 vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);
 const event={target:{closest:()=>({hasAttribute:n=>n==='data-ncaa-settle'})}};
 draft=['b','a','c','d'];await box.onclick(event);assert.match(feedback.textContent,lang==='zh'?/未保存的修改/:/Save your edited lineup/);assert.equal(game.ncaa2029.result,undefined);assert.equal(resolveSave,undefined);assert.equal(loyaltyWrites,0);
 draft=['a','b','c','d'];individual=['a'];await box.onclick(event);assert.match(feedback.textContent,lang==='zh'?/未保存的修改/:/Save your edited lineup/);assert.equal(resolveSave,undefined);
 individual=['b','a'];
 const original=game.ncaa2029;
 draft=['b','a','c','d'];
 for(const button of ['data-ncaa-save','data-ncaa-auto']){
  const saving=box.onclick({target:{closest:()=>({hasAttribute:n=>n===button})}});
  assert.equal(updates,0);resolveSave(false);await saving;
  assert.equal(game.ncaa2029,original);assert.match(feedback.textContent,lang==='zh'?/无法保存排阵/:/Could not save the lineup/);
  resolveSave=undefined;
  await box.onclick(event);assert.equal(resolveSave,undefined,'a failed save must not authorize settlement');assert.equal(loyaltyWrites,0);
 }
 draft=['a','b','c','d'];
 const action=box.onclick(event);assert.equal(updates,0,'do not display success before save');resolveSave(true);await action;assert.equal(updates,1);assert.equal(game.ncaa2029.result,outcome);
 await box.onclick(event);assert.equal(loyaltyWrites,1,'ignore a second settlement click');
 delete game.ncaa2029.result;const failed=box.onclick(event);resolveSave(false);await failed;assert.equal(updates,1);assert.equal(loyaltyWrites,1);assert.equal(game.ncaa2029.result,undefined,'failed write does not pretend result persisted');assert(feedback.textContent);assert.equal(message,'','show the error beside the championship controls');
 ctx.Ncaa2029.settle=()=>{throw Error('championship roster limit')};
 await box.onclick(event);
 assert.match(feedback.textContent,lang==='zh'?/18 人.*重新保存排阵/:/more than 18 swimmers.*save the lineup again/);
 assert(!feedback.textContent.includes('championship roster limit'));
 
 }console.log('PASS championship settlement waits for a successful save in both languages')})().catch(e=>{console.error(e);process.exitCode=1});
