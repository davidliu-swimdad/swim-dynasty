'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{for(const lang of ['zh','en']){
 const html=fs.readFileSync(`training.${lang}.html`,'utf8');
 const start=html.indexOf("el('ncaaSaved').onclick=async e=>"),end=html.indexOf('function renderNcaa()',start);
 assert(start>=0&&end>start);let resolveSave,updates=0,message='',outcome={standings:[{id:'stanford',team:'Stanford',points:577}]};
 const feedback={textContent:''},box={querySelector:selector=>selector==='[data-ncaa-feedback]'?feedback:null},game={week:1,ncaa2029:{lineup:{}}};
 let loyaltyWrites=0;
 const ctx={Dynasty:{recordMajorLineup:()=>loyaltyWrites++},SchoolOffice:{recordChampionship:()=>{}},el:()=>box,game,snapshot:{id:'stanford'},savedNcaaTeams:()=>[{id:'stanford',swimmers:[]}],dateFor:()=> '2029-03-19',Ncaa2029:{qualifyingTimes:()=>({}),settle:()=>outcome,individual:[],relay:{}},remember:()=>new Promise(r=>{resolveSave=r}),update:()=>updates++,notify:s=>message=s,Error};
 vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);
 const event={target:{closest:()=>({hasAttribute:n=>n==='data-ncaa-settle'})}};
 const action=box.onclick(event);assert.equal(updates,0,'do not display success before save');resolveSave(true);await action;assert.equal(updates,1);assert.equal(game.ncaa2029.result,outcome);
 delete game.ncaa2029.result;const failed=box.onclick(event);resolveSave(false);await failed;assert.equal(updates,1);assert.equal(loyaltyWrites,1);assert.equal(game.ncaa2029.result,undefined,'failed write does not pretend result persisted');assert(feedback.textContent);assert.equal(message,'','show the error beside the championship controls');
 ctx.Ncaa2029.settle=()=>{throw Error('championship roster limit')};
 await box.onclick(event);
 assert.match(feedback.textContent,lang==='zh'?/18 人.*重新保存排阵/:/more than 18 swimmers.*save the lineup again/);
 assert(!feedback.textContent.includes('championship roster limit'));
 
 }console.log('PASS championship settlement waits for a successful save in both languages')})().catch(e=>{console.error(e);process.exitCode=1});
