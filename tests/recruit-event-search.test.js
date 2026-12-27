'use strict';
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const source=readFileSync('recruit-planning.js','utf8');
const start=source.indexOf('function best('),end=source.indexOf('function initialAid(',start);
const ctx=vm.createContext({state:{date:'2026-06-15'}});
vm.runInContext(source.slice(start,end)+'\nthis.check=(p,q)=>matchesCandidateSearch(p,normalizeSearch(q));',ctx);
const mark=(event,date='2026-06-01',other={})=>({event,date,seconds:49,...other});
const long={name:'Long Course Name',marks:[mark('1650 Free'),mark('500 Free'),mark('50 Free','2026-08-01')]};
const sprint={name:'Demo Sprinter',marks:[mark('50 Free')]};
for(const query of ['50自由泳','50 码 自','50free','50 yd freestyle','５０ FREE','50']){
 assert(ctx.check(sprint,query),query+' matches 50 Free');
 assert(!ctx.check(long,query),query+' cannot match 500, 1650 or a future 50');
}
assert(ctx.check(long,'自由泳'));
assert(ctx.check(long,'1650码自由泳'));
assert(ctx.check(sprint,'Demo Sprint'));
assert(!ctx.check({name:'No marks yet',marks:[mark('50 Free','2026-06-01',{relay:true})]},'50自由泳'));
assert(ctx.check({name:'Relay leader',marks:[mark('50 Free','2026-06-01',{relay:true,relayLeadOff:true})]},'50自由泳'));

// A matched fifth/sixth event must be visible in the four-mark preview; name and
// blank queries keep archive order, and future/non-leadoff relay marks stay out.
vm.runInContext('this.display=(p,q)=>candidateDisplayMarks(p,normalizeSearch(q)).map(m=>m.event);',ctx);
const multi={name:'Many Marks',marks:[mark('100 Free'),mark('200 Free'),mark('500 Free'),mark('100 Fly'),mark('200 Back'),mark('100 Back'),mark('50 Free','2026-07-01'),mark('100 Breast','2026-06-01',{relay:true})]};
for(const query of ['200 Back','200码仰泳','２００仰']){
 assert.deepEqual(Array.from(ctx.display(multi,query)),['200 Back','100 Free','200 Free','500 Free','100 Fly','100 Back']);
}
assert.deepEqual(Array.from(ctx.display(multi,'仰泳')).slice(0,2),['200 Back','100 Back']);
for(const query of ['','Many Marks'])assert.deepEqual(Array.from(ctx.display(multi,query)),['100 Free','200 Free','500 Free','100 Fly','200 Back','100 Back']);
