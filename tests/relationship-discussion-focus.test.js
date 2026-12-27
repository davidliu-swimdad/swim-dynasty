'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('recruit.js','utf8');
const start=source.indexOf(' function button(label,action,id,choice,review){',source.indexOf('function renderRelationships('));
const end=source.indexOf(" box.dataset.relationships=",start);
assert(start>=0&&end>start);
let focused=0,rendered=0,opened=0,actionSeen='',message='',current=true,throws=false,en=true;
const note={focus(opts){assert.equal(opts.preventScroll,true);assert(rendered>0&&opened>0);focused++}};
const roster={querySelector(selector){
 if(selector==='[data-relationships]')return{setAttribute(name){assert.equal(name,'open');opened++}};
 assert.equal(selector,'[data-discussion-status="fictional-swimmer"]');
 return note;
}};
const document={activeElement:null,createElement(){return{}}};
const ctx={document,currentTab:()=>current,confirm:()=>true,club:{},cycle:2027,team:'demo',date:'2026-06-15',members:{},fixed:new Map(),estimates:{},memberAid:()=>5000,render(){rendered++},el:()=>roster,CSS:{escape:v=>v},T:(z,e)=>en?e:z,fail(z,e){message=en?e:z},
 Dynasty:{discussRole(team,id,date,action){assert.equal(id,'fictional-swimmer');actionSeen=action;if(throws)throw Error('unavailable');return action==='role'?'discussed':'declined'}}};
vm.runInNewContext(source.slice(start,end),ctx);
for(const [action,language,expected] of [['role',true,'Recorded.'],['departure',false,'队员拒绝离队。']]){
 en=language;const b=ctx.button('action',action,'fictional-swimmer');document.activeElement=b;b.onclick();assert.equal(actionSeen,action);assert.equal(message,expected);
}
assert.equal(rendered,2);assert.equal(focused,2);
const b=ctx.button('pointer','role','fictional-swimmer');document.activeElement=null;b.onclick();assert.equal(rendered,3);assert.equal(focused,2);
document.activeElement=b;throws=true;b.onclick();assert.equal(rendered,3);assert.equal(focused,2);assert.match(message,/行动不可用/);
current=false;b.onclick();assert.equal(rendered,3);assert.equal(focused,2);
assert.match(source,/note\.dataset\.discussionStatus=a\.id;\s*note\.tabIndex=-1;/);
