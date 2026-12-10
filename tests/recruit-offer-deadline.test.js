'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('recruit.js','utf8');
const offerDeadline=vm.runInNewContext(src.slice(src.indexOf('function offerDeadline('),src.indexOf('function show(id)'))+';offerDeadline');
assert.equal(offerDeadline('keep','2026-09-14','2026-09-21'),'2026-09-21');
assert.equal(offerDeadline('0','2026-09-14','2026-09-21'),null);
assert.equal(offerDeadline('14','2026-09-14','2026-09-21'),'2026-09-28');
assert.equal(offerDeadline('28','2026-12-14',null),'2027-01-11');
console.log('PASS unchanged or explicitly revised offer deadline');
