'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('save-manager.js','utf8'),ctx);
const S=ctx.window.SaveManager;
const school=id=>({id,name:'Fictional school',roster:[],history:[]}),person=id=>({id,name:'Fictional candidate',marks:[]});
const archive=data=>({format:'swim-dynasty-save',version:1,local:{'swim-dynasty-unified-v1':JSON.stringify({version:1,date:'2026-06-22',schools:{}})},records:{'swim-dynasty-recruit-data-v2':data}});
test('legacy archives remain exportable but duplicate recruiting IDs reject before any restore write',async()=>{
 for(const [data,code] of [[{schools:[school('s')],people:[person(1),person('1')]},'duplicate_recruit_candidate'],[{schools:[school(1),school('1')],people:[]},'duplicate_recruit_school'],[{schools:[null],people:[]},'invalid_recruit_data']]){
  const a=archive(data);assert.equal(S.validate(a),a);assert.throws(()=>S.validateRestore(a),e=>e.code===code);
  await assert.rejects(S.restore(a),e=>e.code===code);
  await assert.rejects(S.activateBranch(a),e=>e.code===code);
 }
});
test('valid and absent recruiting data remain restore-compatible',()=>{
 for(const data of [null,{schools:[school('s')],people:[person('a'),person('b')]}]){
  const a=archive(data);assert.equal(S.validateRestore(a),a);
 }
});
