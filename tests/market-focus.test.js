'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('school-office-ui.js','utf8');
const start=source.indexOf(' function marketDraw('),end=source.indexOf("\n el('content').onclick",start);
assert(start>=0&&end>start);
let focus=null,feedback='',draws=0,en=true;
const button=key=>({dataset:{marketReview:key},focus(){focus=key}});
const status={set textContent(value){feedback=value},focus(){focus='status'}};
const ctx={T:(z,e)=>en?e:z,draw(){draws++},el:id=>id==='market-status'?status:{querySelectorAll:()=>[button('first'),button('second')]}};
vm.runInNewContext(source.slice(start,end),ctx);
ctx.marketDraw('Offer submitted',true,'second');assert.equal(focus,'second');assert.equal(feedback,'Offer submitted');
ctx.marketDraw('Interview recorded',true,'first');assert.equal(focus,'first');
ctx.marketDraw('Selected',true);assert.equal(focus,'status');assert.equal(feedback,'Selected');
ctx.marketDraw('Withdrawn',true,'missing');assert.equal(focus,'status');
focus=null;ctx.marketDraw('Offer submitted',false,'second');assert.equal(focus,null);assert.equal(feedback,'Offer submitted');assert.equal(draws,5);

ctx.marketError('Appointment already scheduled',true,button('second'));assert.equal(focus,'second');assert.match(feedback,/An appointment is already scheduled/);assert.equal(draws,5);
en=false;ctx.marketError('Appointment already scheduled',true,button('first'));assert.equal(focus,'first');assert.match(feedback,/已有排定的聘任/);assert.equal(draws,5);
focus=null;ctx.marketError('Candidate unavailable',false,button('first'));assert.equal(focus,null);assert.equal(feedback,'候选人已不可聘。');
