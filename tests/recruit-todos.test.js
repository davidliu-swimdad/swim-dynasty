'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={window:{}};vm.runInNewContext(fs.readFileSync('recruit-todos.js','utf8'),context);
const build=context.window.RecruitTodos.build,people=['call','visit','deadline','later','committed','outside','future','expired','none'].map(id=>({id,name:id}));
const entries={call:{calls:1},visit:{calls:2,visit:'2026-09-05'},deadline:{calls:2,visit:'2026-09-05',offered:true,deadline:'2026-09-19'},later:{offered:true,deadline:'2026-09-22'},committed:{calls:1,committed:true},outside:{calls:1},future:{calls:2,visit:'2026-09-19'},expired:{offered:true,deadline:'2026-09-11'}};
const before=JSON.stringify(entries),resolved=new Map([['outside','outside']]);let tasks=build(people,entries,resolved,'2026-09-12');assert.deepEqual(Array.from(tasks,x=>x.id),['deadline','visit','call']);assert.equal(tasks[0].deadline,'2026-09-19');assert.equal(JSON.stringify(entries),before);assert.equal(build(people,entries,resolved,'2026-09-20').some(x=>x.id==='deadline'),false);assert.equal(build(people,entries,new Map([['call','stanford']]),'2026-09-12').some(x=>x.id==='call'),false);assert.equal(build(people,{},resolved,'2026-09-12').length,0);
console.log('PASS recruiting follow-up priority, dates, commitment filtering and read-only derivation');

const calledThisWeek=new Set(['call','visit','deadline']);
assert.deepEqual(Array.from(build(people,entries,resolved,'2026-09-12',calledThisWeek),x=>x.id),['deadline','visit']);
assert.deepEqual(Array.from(build(people,entries,resolved,'2026-09-12',new Set()),x=>x.id),['deadline','visit','call']);
assert.equal(JSON.stringify(entries),before);
