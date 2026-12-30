'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('recruit.js','utf8');
for(const lang of ['en','zh'])test('recruit import rejects duplicate stable IDs in '+lang,()=>{
 const start=src.indexOf('function validate(value)'),end=src.indexOf('\n',src.indexOf('return value;',start))+2;
 const ctx=vm.createContext({T:(zh,en)=>lang==='en'?en:zh});
 vm.runInContext(src.slice(start,end),ctx);
 const school={id:'s',name:'School',roster:[],history:[]},person={id:'p',name:'Candidate',marks:[]};
 const good={schools:[school],people:[person,{...person,id:'p2'}]};
 assert.equal(ctx.validate(good),good);
 assert.throws(()=>ctx.validate({...good,people:[person,{...person,name:'Other'}]}),lang==='en'?/duplicate candidate IDs/:/重复的候选人 ID/);
 assert.throws(()=>ctx.validate({...good,schools:[school,{...school,name:'Other'}]}),lang==='en'?/duplicate school IDs/:/重复的学校 ID/);
 assert.throws(()=>ctx.validate({...good,people:[{...person,id:1},{...person,id:'1'}]}),lang==='en'?/duplicate candidate IDs/:/重复的候选人 ID/);
 assert.throws(()=>ctx.validate({...good,people:[null]}),lang==='en'?/Unsupported data format/:/数据格式不受支持/);
});

test('complete bundles require distinct roster IDs matching the recruiting schools and distinct candidate IDs',async()=>{
 const source=fs.readFileSync('bundle-import.js','utf8');
 const check=vm.runInNewContext(source.slice(source.indexOf(' function checkIds('),source.indexOf(' const MAX='))+'\ncheckIds');
 const {schools,recruiting}=await require('../bundle-import.js').read(new Blob([fs.readFileSync('packs/complete-16.zip')]));
 check(schools,recruiting);
 assert.throws(()=>check([schools[1],...schools.slice(1)],recruiting),/duplicate/);
 assert.throws(()=>check(schools,{...recruiting,schools:[recruiting.schools[1],...recruiting.schools.slice(1)]}),/duplicate/);
 assert.throws(()=>check(schools,{...recruiting,people:[{id:1},{id:'1'}]}),/duplicate/);
 assert.throws(()=>check(schools,{...recruiting,schools:[{id:'unmatched'},...recruiting.schools.slice(1)]}),/Invalid/);
});
