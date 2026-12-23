'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('failed catalog with no saved teams cannot create a phantom coach',async()=>{
 class Option{constructor(label,value){this.label=label;this.value=value}}
 const elements=new Map();
 const el=id=>{
  if(!elements.has(id))elements.set(id,{value:'',options:[],textContent:'',disabled:false,add(o){this.options.push(o);if(this.options.length===1)this.value=o.value},replaceChildren(){this.options=[];this.value=''}});
  return elements.get(id);
 };
 const actions=['school','kind','person','save','preset','clearPreset'];
 const ctx=vm.createContext({URLSearchParams,Option,location:{search:'?lang=en'},
  document:{documentElement:{},getElementById:el,querySelectorAll:()=>actions.map(el)},
  Dynasty:{state:()=>({schools:{}})},BundleImport:{loadComplete:()=>Promise.reject(Error('offline'))},
  AssistantTeam:{get:()=>{throw Error('no team should be queried')}},
  SchoolOffice:{headAt:()=>{throw Error('no coach should be created')}}
 });
 vm.runInContext(fs.readFileSync('profile-editor.js','utf8'),ctx);
 await new Promise(r=>setImmediate(r));
 assert.equal(el('status').textContent,'Could not load the team bundle.');
 for(const id of actions)assert.equal(el(id).disabled,true,id);
 el('kind').value='coach';el('kind').onchange();
 assert.equal(el('person').options.length,0);
 assert.equal(el('save').disabled,true);
 assert.equal(el('preset').disabled,true);
});
