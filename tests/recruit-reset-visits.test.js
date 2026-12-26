'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('recruit-planning.js','utf8'),ctx);
test('clearing local recruiting retains completed visit evidence, not other progress',()=>{
 const fresh={date:'2026-06-15',visits:{},people:{}};
 const world={date:'2026-09-14',recruitVisits:{
  a:[{school:'georgia',date:'2026-09-05'},{school:'texas',date:'2026-09-12'},{school:'michigan',date:'2026-09-26'}],
  b:[{school:'georgia',date:'2026-09-26'}],
  c:[{school:'not-loaded',date:'2026-09-05'}]
 }};
 const before=JSON.stringify(world);
 const after=JSON.parse(JSON.stringify(ctx.retainCompletedVisitsAfterReset(fresh,world,[{id:'georgia'},{id:'texas'},{id:'michigan'}])));
 assert.equal(after.date,world.date);
 assert.deepEqual(after.visits,{a:world.recruitVisits.a.slice(0,2)});
 assert.deepEqual(after.people,{georgia:{a:{calls:0,interest:'new',offered:false,committed:false,visit:'2026-09-05'}},texas:{a:{calls:0,interest:'new',offered:false,committed:false,visit:'2026-09-12'}}});
 assert.equal(JSON.stringify(world),before);
});
