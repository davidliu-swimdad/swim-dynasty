'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('recruit.js','utf8');
const {nextVisitDate,setVisitWindow}=vm.runInNewContext(src.slice(src.indexOf('let visitStart='),src.indexOf('function show(id)'))+';({nextVisitDate,setVisitWindow})');
assert.equal(nextVisitDate('2026-06-15'),'2026-09-05');
assert.equal(nextVisitDate('2026-09-05'),'2026-09-05');
assert.equal(nextVisitDate('2026-09-07'),'2026-09-12');
assert.equal(nextVisitDate('2026-11-27'),'2026-11-28');
assert.equal(nextVisitDate('2026-11-29'),'');
console.log('PASS recruiting visit picker defaults to the next in-window Saturday');

setVisitWindow(2027);assert.equal(nextVisitDate('2027-06-15'),'2027-09-04');assert.equal(nextVisitDate('2027-11-28'),'');
