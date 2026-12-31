'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
for(const [lang,heading,title,home] of [['en','Game saves','Swim Dynasty · Game saves','en.html'],['zh','统一存档','Swim Dynasty · 统一存档','index.html']])test('save page title, heading and menu are localized ('+lang+')',()=>{
 const nodes=new Map();const document={documentElement:{},title:'',getElementById(id){if(!nodes.has(id))nodes.set(id,{prepend(){}});return nodes.get(id)},createTextNode(s){return s}};
 vm.runInNewContext(fs.readFileSync('saves.js','utf8'),{document,location:{search:'?lang='+lang},URLSearchParams,SaveManager:{previousBranches:async()=>[]}});
 assert.equal(document.title,title);assert.equal(document.documentElement.lang,lang==='zh'?'zh-CN':'en');assert.equal(nodes.get('title').textContent,heading);assert.equal(nodes.get('home').href,home);
});
