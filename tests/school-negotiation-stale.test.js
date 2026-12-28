'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('school-office-ui.js','utf8');
const start=source.indexOf(" el('content').onclick"),end=source.indexOf(';draw();',start);
assert(start>=0&&end>start);
let live={status:'signed'},message='',focus='',spent=0,changed=0,en=true;
const content={},feedback={focus(){focus='status'}};
const ctx={team:'demo',year:2026,date:'2026-06-15',check(){},T:(z,e)=>en?e:z,
 el:id=>id==='content'?content:id==='status'?feedback:null,
 draw:m=>{message=m},SchoolOffice:{opening:()=>live,accept(){changed++},compromise(){changed++},propose(){changed++}},
 CoachEnergy:{spend(){spent++;return true}}};
const stampStart=source.indexOf(' const negotiationStamp='),stampEnd=source.indexOf(' function draw(',stampStart);
vm.createContext(ctx);vm.runInContext(source.slice(stampStart,stampEnd)+source.slice(start,end),ctx);
for(const lang of [true,false])for(const settled of ['signed','interim'])for(const id of ['propose','accept','compromise']){
 en=lang;live={status:settled};focus='';message='';
 content.onclick({target:{closest:()=>({id,dataset:{}})}});
 assert.equal(spent,0);assert.equal(changed,0);assert.equal(focus,'status');assert.match(message,lang?/no coaching hours charged/:/未扣工时/);
}
console.log('PASS stale settled agreement actions refresh with bilingual feedback before spending hours');

for(const lang of [true,false])for(const id of ['propose','accept','compromise']){
 en=lang;live={status:'negotiating',round:1,school:{budget:2000000},history:[]};ctx.live=live;
 vm.runInContext('shownNegotiation=negotiationStamp(live)',ctx);
 live={...live,school:{budget:1900000}};
 content.onclick({target:{closest:()=>({id,dataset:{}})}});
 assert.equal(spent,0);assert.equal(changed,0);assert.equal(focus,'status');assert.match(message,lang?/Review the current terms/:/核对新方案/);
 live={...ctx.live,round:2};
 content.onclick({target:{closest:()=>({id,dataset:{}})}});
 assert.equal(spent,0);assert.equal(changed,0);assert.equal(focus,'status');
}
