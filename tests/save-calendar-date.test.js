'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('save-manager.js','utf8'),ctx);
const S=ctx.window.SaveManager;
const archive=date=>({format:'swim-dynasty-save',version:1,local:{'swim-dynasty-unified-v1':JSON.stringify({version:1,date,schools:{}})},records:{}});
test('impossible calendar dates remain exportable but reject before any restore or branch write',async()=>{
 for(const date of ['2026-99-99','2026-02-30','2027-02-29','2026-00-01','2026-01-00']){
  const a=archive(date);assert.equal(S.validate(a),a);assert.throws(()=>S.validateRestore(a),e=>e.code==='invalid_calendar_date');
  await assert.rejects(S.restore(a),e=>e.code==='invalid_calendar_date');await assert.rejects(S.activateBranch(a),e=>e.code==='invalid_calendar_date');
 }
});
test('valid dates including leap day stay restore-compatible',()=>{
 for(const date of ['2026-06-22','2028-02-29','2029-03-19']){const a=archive(date);assert.equal(S.validateRestore(a),a);}
});
