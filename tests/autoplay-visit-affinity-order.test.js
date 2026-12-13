'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('auto-play.js','utf8'),context=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function visitsByAffinity('),source.indexOf('function eventRow(')),context);
const visits=[{name:'Lane',affinity:58.3},{name:'Fanni',affinity:60.7},{name:'Unknown',affinity:null},{name:'Hannah',affinity:57.9},{name:'Maëlle',affinity:57.9}];
assert.deepEqual(Array.from(context.visitsByAffinity(visits),v=>v.name),['Fanni','Lane','Hannah','Maëlle','Unknown']);
assert.equal(visits[0].name,'Lane','display ordering does not mutate the simulation data');
console.log('PASS visit display orders affinity descending with stable ties and missing values last');
