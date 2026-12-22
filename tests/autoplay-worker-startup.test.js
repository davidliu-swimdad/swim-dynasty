'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {test}=require('node:test');
const source=fs.readFileSync('auto-play.js','utf8');
const handler=source.slice(source.indexOf('runButton.onclick=async()=>{'));
function fixture(failure){
 const oldReport={status:'complete',weeks:169},oldInput={seed:37};
 const oldRows=[{kind:'prior'}];
 const control=()=>({disabled:false,replaceChildren(){this.cleared=true}});
 const runButton=control(),takeoverButton=control(),timeline=control(),weekPicker=control();
 const watchTabs=new Map([['stanford',{}]]);
 let worker;
 class FakeWorker{
  constructor(){if(failure==='constructor')throw Error('startup failed');worker=this}
  postMessage(){if(failure==='send')throw Error('send failed')}
  terminate(){this.terminated=true}
 }
 const c=vm.createContext({runButton,takeoverButton,timeline,weekPicker,watchTabs,watchRows:oldRows,
  runInput:oldInput,report:oldReport,copyButton:control(),copyStatus:control(),resumeLink:control(),
  watchPicker:{},watchControls:{},settledWeek:169,status:{},branchBusy:false,bundle:{},
  schoolPicker:{value:'stanford'},pickers:{},el:()=>null,crypto:{getRandomValues:x=>{x[0]=101;return x}},
  readCareer:()=>null,localStorage:{getItem:()=>null},tr:(_zh,en)=>en,Worker:FakeWorker,
  setRunControls:running=>{runButton.disabled=running},showWeeks:()=>{},appendEvent:()=>{}});
 vm.runInContext(handler,c);
 return {c,oldReport,oldInput,oldRows,get worker(){return worker}};
}
for(const kind of ['constructor','send','early-message','early-native']){
 test('keeps the prior autoplay run after '+kind+' failure',async()=>{
  const f=fixture(kind),{c}=f;
  await c.runButton.onclick();
  if(kind==='early-message'){
   f.worker.onmessage({data:{type:'events',date:'2026-06-15',count:0,watch:[{kind:'opening'}]}});
   f.worker.onmessage({data:{type:'error',message:'worker failed'}});
  }
  if(kind==='early-native')f.worker.onerror({message:''});
  assert.equal(c.report,f.oldReport);
  assert.equal(c.runInput,f.oldInput);
  assert.equal(c.watchRows,f.oldRows);
  assert.equal(c.watchTabs.size,1);
  assert.equal(c.timeline.cleared,undefined);
  assert.equal(c.weekPicker.cleared,undefined);
  assert.equal(c.runButton.disabled,false);
  assert.equal(c.takeoverButton.disabled,false);
  assert.match(c.status.textContent,/failed/);
  if(f.worker)assert.equal(f.worker.terminated,true);
 });
}
test('commits the new report and keeps partial records after a settled week',async()=>{
 const f=fixture(),{c}=f;
 await c.runButton.onclick();
 assert.equal(c.runButton.disabled,true);
 assert.equal(c.takeoverButton.disabled,true);
 const opening={kind:'opening'},later={kind:'frame'},hours={kind:'coach-week'};
 f.worker.onmessage({data:{type:'events',date:'2026-06-15',count:0,watch:[opening]}});
 assert.equal(c.report,f.oldReport);
 f.worker.onmessage({data:{type:'progress',date:'2026-06-22',count:1,watch:[later],diagnostics:[hours]}});
 f.worker.onerror({message:'later failure'});
 assert.equal(c.report.status,'failed');
 assert.equal(c.report.weeks,1);
 assert.equal(c.report.error,'later failure');
 assert.equal(c.report.workload[0],hours);
 assert.equal(c.watchRows[0],opening);
 assert.equal(c.watchRows[1],later);
 assert.equal(c.runButton.disabled,false);
 assert.equal(f.worker.terminated,true);
});
