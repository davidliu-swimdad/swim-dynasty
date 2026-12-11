'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const lang of ['en','zh']){
 const html=fs.readFileSync('training.'+lang+'.html','utf8');
 const start=html.indexOf("el('meetPicker').onclick=e=>");
 const end=html.indexOf('\nfunction conferenceMeet',start);
 assert(start>=0&&end>start);
 const meets=[{id:'one'},{id:'two'}],game={meet:null};
 let focused=null,selected=null,loads=0;
 const picker={querySelector(selector){
  assert.equal(selector,'[data-meet-choice][aria-pressed="true"]');
  const button=selected;
  return {focus(){focused=button}};
 }};
 vm.runInNewContext(html.slice(start,end),{el:()=>picker,availableMeets:()=>meets,game,meetKey:meet=>meet.id,
  loadMeet(bundle){game.meet={bundle};selected={id:bundle.id};loads++}});
 function choose(index,detail){picker.onclick({detail,target:{closest:()=>({dataset:{meetChoice:String(index)}})}})}
 choose(0,0);assert.equal(focused,selected);assert.equal(focused.id,'one');
 choose(1,0);assert.equal(focused,selected);assert.equal(focused.id,'two');
 choose(1,0);assert.equal(loads,2,'selected meet is not rebuilt');
 choose(0,1);assert.equal(selected.id,'one');assert.equal(focused.id,'two','pointer does not move focus programmatically');
}
