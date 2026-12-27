'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync('school-office-ui.js','utf8');
const start=src.indexOf(' function trustEventLabel('),end=src.indexOf(' function draw(',start);
assert(start>=0&&end>start);
for(const en of [true,false]){
 test('school trust labels and per-week meeting availability ('+(en?'en':'zh')+')',()=>{
  const ctx=vm.createContext({T:(z,e)=>en?e:z,date:'2026-06-22',escape:s=>String(s)});
  vm.runInContext(src.slice(start,end),ctx);
  const kinds=['risk-override','care-shortage','major-injury','signing-shortfall','revoked','fulfilled','transfer-pressure','broken-lineup-promise'];
  const labels=kinds.map(k=>ctx.trustEventLabel(k));
  assert.equal(new Set(labels).size,kinds.length);
  assert.equal(labels[4],en?'Commitment revoked':'撤销承诺');
  assert.equal(labels[5],en?'Commitment fulfilled':'履行承诺');
  assert.match(ctx.trustEventLabel('toString'),/Other trust event|其他信用事件/);
  assert.match(ctx.concernAction({kind:'trust',meetings:[{date:'2026-06-22'}]}),/disabled/);
  assert.doesNotMatch(ctx.concernAction({kind:'trust',meetings:[{date:'2026-06-15'}]}),/disabled/);
 });
}
