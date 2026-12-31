'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('profile-editor.js','utf8');
test('profile editor checks each shared store before saving or removing defaults',()=>{
 const guard=source.slice(source.indexOf('const storageStamp='),source.indexOf('function option('));
 const stores=new Map([['game','g'],['defaults','d'],['staff','s'],['school','o']]);
 const status={textContent:''};let english=true;
 const ctx=vm.createContext({shownStorage:null,status,T:(zh,en)=>english?en:zh,Dynasty:{key:'game',defaultsKey:'defaults'},AssistantTeam:{key:'staff'},SchoolOffice:{key:'school'},localStorage:{getItem:key=>stores.get(key)??null}});
 vm.runInContext(guard,ctx);
 assert.equal(vm.runInContext('currentForm()',ctx),false);
 for(const key of stores.keys()){
  vm.runInContext('shownStorage=storageStamp()',ctx);
  assert.equal(vm.runInContext('currentForm()',ctx),true);
  const before=stores.get(key);stores.set(key,before+'changed');
  for(const lang of ['en','zh']){
   english=lang==='en';assert.equal(vm.runInContext('currentForm()',ctx),false);
   assert.match(status.textContent,english?/No changes were saved/:/未保存本次修改/);
  }
  stores.set(key,before);
 }
 assert.match(source,/clearPreset'\)\.onclick=\(\)=>\{\s*if\(!currentForm\(\)\)return;/);
 assert.match(source,/form'\)\.onsubmit=e=>\{\s*e\.preventDefault\(\);\s*if\(!currentForm\(\)\)return;/);
});
