'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('auto-play.js','utf8');
const fragment=src.slice(src.indexOf('function demoDeparture()'),src.indexOf('const teamName=')).replace('loadBundle();','initialLoad=loadBundle();');
for(const en of [true,false])test('demo departure renders before loading bundle '+(en?'EN':'ZH'),async()=>{
 const els={'career-status':{textContent:''}},schoolPicker={replaceChildren(...options){this.options=options}},watchPicker={replaceChildren(){}};
 const context=vm.createContext({initialLoad:null,tr:(zh,english)=>en?english:zh,el:id=>els[id],status:{},schoolPicker,watchPicker,
 localStorage:{getItem:()=>JSON.stringify({activeSchool:'demo',date:'2026-06-15'})},
 SchoolOffice:{departure:()=>({date:'2026-06-15',reason:'performance',settlement:180000})},
 BundleImport:{loadComplete:async()=>({recruiting:{schools:[{id:'cal',name:'California'}]}})},
 Option:function(name,id){this.name=name;this.id=id},selectDefaults(){},setRunControls(){},runButton:{}});
 vm.runInContext(fragment,context);
 await context.initialLoad;
 assert.match(els['career-status'].textContent,en?/Original tenure ended.*Performance dismissal.*\$180,000.*Choose another school/:/原执教生涯结束.*绩效解雇.*\$180,000.*另选学校/);
 assert.equal(schoolPicker.options[0].id,'cal');assert.equal(context.status.textContent,'');
});
