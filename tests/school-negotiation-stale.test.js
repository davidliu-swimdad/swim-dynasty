'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('school-office-ui.js','utf8');
const start=source.indexOf(" el('content').onclick"),end=source.indexOf(';draw();',start);
assert(start>=0&&end>start);
let status='signed',message='',focus='',spent=0,changed=0,en=true;
const content={},feedback={focus(){focus='status'}};
const ctx={team:'demo',year:2026,date:'2026-06-15',check(){},T:(z,e)=>en?e:z,
 el:id=>id==='content'?content:id==='status'?feedback:null,
 draw:m=>{message=m},SchoolOffice:{opening:()=>({status}),accept(){changed++},compromise(){changed++},propose(){changed++}},
 CoachEnergy:{spend(){spent++;return true}}};
vm.runInNewContext(source.slice(start,end),ctx);
for(const lang of [true,false])for(const settled of ['signed','interim'])for(const id of ['propose','accept','compromise']){
 en=lang;status=settled;focus='';message='';
 content.onclick({target:{closest:()=>({id,dataset:{}})}});
 assert.equal(spent,0);assert.equal(changed,0);assert.equal(focus,'status');assert.match(message,lang?/no coaching hours charged/:/未扣工时/);
}
console.log('PASS stale settled agreement actions refresh with bilingual feedback before spending hours');
