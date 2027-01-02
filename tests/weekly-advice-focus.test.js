'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
for(const lang of ['en','zh'])test(lang+' weekly advice retains keyboard focus and same-stroke dryland plan',()=>{
 const html=fs.readFileSync('training.'+lang+'.html','utf8');
 const start=html.indexOf("el('planList').onclick=e=>");
 const end=html.indexOf(" if(b.hasAttribute('data-taper'))",start);
 assert(start>=0&&end>start);
 let updates=0,focus=0,allow=true;
 const existing={groups:[{stroke:'Free',load:{speed:10},dryland:{weight:70}}]};
 const game={training:existing};
 const planList={querySelector(selector){assert.equal(selector,'[data-weekly-coach]');assert.ok(updates>focus);return {focus(options){assert.equal(options.preventScroll,true);focus++}}}};
 vm.runInNewContext(html.slice(start,end)+'};',{el:()=>planList,game,selectedGroup:1,training:()=>existing,groupTotal:g=>g.load.speed,dryTotal:g=>g.weight||0,confirm:()=>allow,weeklyTrainingAdvice:()=>({plan:{groups:[{stroke:'Free',load:{speed:100}},{stroke:'Back',load:{}}]}}),update(){updates++}});
 const click=detail=>planList.onclick({detail,target:{closest:()=>({hasAttribute:k=>k==='data-weekly-coach'})}});
 allow=false;click(0);assert.equal(game.training,existing);assert.equal(updates,0);assert.equal(focus,0);
 allow=true;click(0);assert.equal(updates,1);assert.equal(focus,1);assert.equal(game.training.groups[0].dryland.weight,70);assert.equal(game.training.groups[1].dryland,undefined);
 click(1);assert.equal(updates,2);assert.equal(focus,1);
});
