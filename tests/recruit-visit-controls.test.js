'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('recruit.js','utf8');
for(const english of [true,false]){
 const button={textContent:'',disabled:false},input={value:'',disabled:false};
 const run=vm.runInNewContext(source.slice(source.indexOf('function visitControls('),source.indexOf('function show(id)'))+';visitControls',{T:(zh,en)=>english?en:zh,el:id=>id==='detail'?{querySelector:()=>button}:input});
 run({},'2026-06-15');
 assert.match(button.textContent,/\$1,500/);assert.equal(button.disabled,false);
 for(const date of ['2026-06-15','2026-09-12']){
  run({visit:'2026-09-12'},date);
  assert.match(button.textContent,english?/no additional travel charge/:/不再收取差旅费/);
  assert.equal(button.disabled,false);assert.equal(input.disabled,false);
 }
 run({visit:'2026-09-12'},'2026-09-14');
 assert.match(button.textContent,english?/Visit completed/:/访校已完成/);
 assert.equal(input.value,'2026-09-12');assert.equal(input.disabled,true);assert.equal(button.disabled,true);
}
console.log('PASS bilingual visit scheduling, reschedule cost and completed-date controls');
